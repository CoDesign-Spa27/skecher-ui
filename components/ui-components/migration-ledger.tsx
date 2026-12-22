"use client";

import {
  AnimatePresence,
  animate,
  LayoutGroup,
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "motion/react";
import { useEffect, useId, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type Migration = {
  id: string;
  up: string;
  down: string;
  rows?: number;
  duration?: number;
};

export type MigrationLedgerProps = {
  migrations: Migration[];
  target: number;
  initialApplied?: number;
  failAt?: string;
  error?: string;
  onSettle?: (applied: number) => void;
  className?: string;
};

type Direction = "up" | "down";
type Job = { index: number; direction: Direction };
type Failure = { index: number; message: string };
type RowState = "applied" | "running" | "failed" | "pending";

const UP = "#10b981";
const DOWN = "#f59e0b";
const FAIL = "#ef4444";
const GAP_MS = 520;
const TYPE_SHARE = 0.42;
const FAIL_POINT = 0.64;
const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const KEYWORDS =
  /\b(CREATE|TABLE|ALTER|ADD|COLUMN|DROP|INDEX|CONCURRENTLY|ON|UPDATE|SET|WHERE|INSERT|INTO|VALUES|NOT|NULL|IS|DEFAULT|PRIMARY|KEY|REFERENCES|UNIQUE|IF|EXISTS|RENAME|TO|DELETE|FROM)\b/g;

const glide = { type: "spring", stiffness: 420, damping: 36 } as const;
const roll = { type: "spring", stiffness: 260, damping: 26 } as const;
const ease = [0.23, 1, 0.32, 1] as const;
const instant = { duration: 0 } as const;

const toneOf = (direction: Direction) => (direction === "up" ? UP : DOWN);
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const versionOf = (id?: string) => (id?.match(/^\d+/)?.[0] ?? "0").padStart(4, "0").slice(-4);
const shortName = (id?: string) =>
  (id ?? "")
    .replace(/^\d+_/, "")
    .replace(/\.\w+$/, "")
    .replaceAll("_", " ");
const formatCount = (value: number) => Math.round(value).toLocaleString("en-US");

export function MigrationLedger({
  migrations,
  target,
  initialApplied = 0,
  failAt,
  error,
  onSettle,
  className,
}: MigrationLedgerProps) {
  const total = migrations.length;
  const goal = Math.min(Math.max(Math.round(target), 0), total);
  const reduceMotion = useReducedMotion() ?? false;
  const group = useId();

  const [applied, setApplied] = useState(() => Math.min(Math.max(initialApplied, 0), total));
  const [job, setJob] = useState<Job | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [timings, setTimings] = useState<Record<string, number>>({});
  const progress = useMotionValue(0);
  const settleRef = useRef(onSettle);
  settleRef.current = onSettle;
  const latest = useRef({ error, failAt, migrations });
  latest.current = { error, failAt, migrations };

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new goal or failure point is what clears the failure.
  useEffect(() => {
    setFailure(null);
  }, [goal, failAt]);

  useEffect(() => {
    if (job || failure) return;
    if (applied === goal) {
      settleRef.current?.(applied);
      return;
    }
    const direction: Direction = goal > applied ? "up" : "down";
    const timer = window.setTimeout(
      () => setJob({ direction, index: direction === "up" ? applied : applied - 1 }),
      reduceMotion ? 0 : GAP_MS,
    );
    return () => window.clearTimeout(timer);
  }, [applied, goal, job, failure, reduceMotion]);

  useEffect(() => {
    if (!job) return;
    const { error, failAt, migrations } = latest.current;
    const migration = migrations[job.index];
    if (!migration) {
      setJob(null);
      return;
    }
    const fails = job.direction === "up" && failAt === migration.id;
    const seconds = ((migration.duration ?? 1600) / 1000) * (reduceMotion ? 0.2 : 1);
    const started = performance.now();
    let cancelled = false;

    progress.set(0);
    const controls = animate(progress, fails ? FAIL_POINT : 1, {
      duration: fails ? seconds * FAIL_POINT : seconds,
      ease: [0.45, 0, 0.25, 1],
    });

    controls.then(() => {
      if (cancelled) return;
      if (fails) {
        setFailure({
          index: job.index,
          message: error ?? `ERROR: migration ${migration.id} aborted`,
        });
        setJob(null);
        return;
      }
      setTimings((current) => ({ ...current, [migration.id]: performance.now() - started }));
      setApplied((count) => count + (job.direction === "up" ? 1 : -1));
      setJob(null);
    });

    return () => {
      cancelled = true;
      controls.stop();
    };
  }, [job, progress, reduceMotion]);

  const waiting: Direction | null =
    job || failure || applied === goal ? null : goal > applied ? "up" : "down";
  const queued = waiting ? (waiting === "up" ? applied : applied - 1) : null;
  const heading = job?.direction ?? waiting;
  const remaining = Math.abs(goal - applied);
  const left = heading ? remaining : total - applied;

  const headIndex = job?.index ?? failure?.index ?? applied - 1;
  const sceneIndex = job?.index ?? failure?.index ?? queued ?? Math.max(0, applied - 1);
  const version = versionOf(migrations[applied - 1]?.id);
  const versionLabel = (index: number) =>
    index < 0 ? "empty" : `v${versionOf(migrations[index]?.id)}`;

  const glyph: GlyphName = heading ?? (failure ? "failed" : applied === total ? "done" : "pending");
  const statusTone = heading
    ? toneOf(heading)
    : failure
      ? FAIL
      : applied === total
        ? UP
        : undefined;
  const status = heading
    ? `${heading === "up" ? "Migrating up" : "Rolling back"}, ${remaining} left`
    : failure
      ? "Migration failed, transaction rolled back"
      : applied === total
        ? "Schema up to date"
        : applied === 0
          ? "No migrations applied"
          : `${total - applied} pending`;
  const caption = heading
    ? capitalize(shortName(migrations[sceneIndex]?.id))
    : failure
      ? "Rolled back"
      : applied === 0
        ? "No migrations"
        : "In sync";

  const stateOf = (index: number): RowState => {
    if (job?.index === index) return "running";
    if (failure?.index === index) return "failed";
    return index < applied ? "applied" : "pending";
  };

  return (
    <LayoutGroup id={group}>
      <div
        className={cn(
          "w-full max-w-[420px] rounded-[22px] border border-border/80 bg-muted/50 p-1.5 text-foreground",
          "shadow-[0_1px_1px_rgb(0_0_0/4%),0_8px_16px_-8px_rgb(0_0_0/12%),0_28px_56px_-24px_rgb(0_0_0/28%)]",
          className,
        )}
      >
        <div className="overflow-hidden rounded-[16px] border border-border/70 bg-background shadow-[0_1px_2px_rgb(0_0_0/6%),0_6px_16px_-8px_rgb(0_0_0/16%),inset_0_1px_0_rgb(255_255_255/4%)]">
          <header className="px-4 pt-3.5 pb-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] text-muted-foreground">Schema migrations</span>
              <StatusGlyph
                label={GLYPH_LABELS[glyph]}
                name={glyph}
                reduceMotion={reduceMotion}
                tone={statusTone}
              />
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span
                aria-label={`Schema version ${version}`}
                className="flex font-mono text-[26px] leading-none tracking-[-0.02em] tabular-nums"
                role="img"
              >
                <span className="text-muted-foreground/70">v</span>
                {version.split("").map((digit, index) => (
                  <RollingDigit
                    // biome-ignore lint/suspicious/noArrayIndexKey: each slot is a fixed digit position.
                    key={index}
                    reduceMotion={reduceMotion}
                    value={Number(digit)}
                  />
                ))}
              </span>
              <span className="flex items-center gap-2 text-[13px] text-muted-foreground tabular-nums">
                {applied} of {total} applied
                {left > 0 ? (
                  <>
                    <span aria-hidden="true" className="h-3 w-px bg-border" />
                    <span style={{ color: statusTone }}>
                      {left} {heading === "down" ? "to roll back" : "left"}
                    </span>
                  </>
                ) : null}
              </span>
            </div>
            <p aria-live="polite" className="sr-only">
              {status}
            </p>
          </header>

          <MigrationScene
            caption={caption}
            direction={job?.direction ?? "up"}
            failed={failure !== null}
            from={versionLabel(sceneIndex - 1)}
            progress={progress}
            queued={waiting}
            reduceMotion={reduceMotion}
            rows={Boolean(migrations[sceneIndex]?.rows)}
            running={job !== null}
            settled={sceneIndex < applied}
            to={versionLabel(sceneIndex)}
          />

          <ol aria-label="Migrations" className="px-2 py-2">
            <BaseRow active={headIndex === -1} filled={applied > 0} reduceMotion={reduceMotion} />
            {migrations.map((migration, index) => (
              <LedgerRow
                direction={job?.index === index ? job.direction : "up"}
                failure={failure?.index === index ? failure.message : undefined}
                isHead={headIndex === index}
                isLast={index === total - 1}
                key={migration.id}
                migration={migration}
                nextApplied={index + 1 < applied}
                progress={progress}
                reduceMotion={reduceMotion}
                state={stateOf(index)}
                timing={timings[migration.id]}
              />
            ))}
          </ol>
        </div>
      </div>
    </LayoutGroup>
  );
}

function RollingDigit({ value, reduceMotion }: { value: number; reduceMotion: boolean }) {
  return (
    <span className="relative inline-block h-[1.2em] w-[0.62em] overflow-hidden">
      <motion.span
        animate={{ y: `${-value * 1.2}em` }}
        className="absolute inset-x-0 top-0 flex flex-col"
        initial={false}
        transition={reduceMotion ? { duration: 0 } : roll}
      >
        {DIGITS.map((digit) => (
          <span className="flex h-[1.2em] items-center justify-center" key={digit}>
            {digit}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

const dotted = (color: string) => ({
  backgroundImage: `radial-gradient(circle at center, ${color} 0.85px, transparent 1.1px)`,
  backgroundSize: "2px 4px",
});

function useProgress(progress: MotionValue<number>) {
  const [value, setValue] = useState(progress.get());
  useMotionValueEvent(progress, "change", setValue);
  return value;
}

function Rail({ tone, className }: { tone?: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute left-[10.5px] w-[2px] text-muted-foreground transition-opacity duration-300",
        className,
      )}
      style={{ ...dotted(tone ?? "currentColor"), opacity: tone ? 0.75 : 0.35 }}
    />
  );
}

const CORNERS = [
  { x: 0, y: 0 },
  { x: 3.5, y: 0 },
  { x: 0, y: 3.5 },
] as const;

function HeadRing({ tone, reduceMotion }: { tone: string; reduceMotion: boolean }) {
  return (
    <motion.span
      aria-hidden="true"
      className="absolute top-1/2 left-1/2 size-[21px] -translate-x-1/2 -translate-y-1/2"
      layoutId="migration-head"
      style={{ filter: `drop-shadow(0 0 3px ${tone})` }}
      transition={reduceMotion ? instant : glide}
    >
      {[0, 90, 180, 270].map((turn) => (
        <span className="absolute inset-0" key={turn} style={{ transform: `rotate(${turn}deg)` }}>
          {CORNERS.map((corner) => (
            <span
              className="absolute size-[2px] rounded-[0.5px]"
              key={`${corner.x}-${corner.y}`}
              style={{ background: tone, left: corner.x, top: corner.y }}
            />
          ))}
        </span>
      ))}
    </motion.span>
  );
}

const PLUS = [1, 3, 4, 5, 7];
const CROSS = [0, 2, 4, 6, 8];
const RING = [0, 1, 2, 5, 8, 7, 6, 3];

function DotNode({
  lit,
  tone,
  chase,
  reduceMotion,
}: {
  lit: number[];
  tone: string;
  chase?: boolean;
  reduceMotion?: boolean;
}) {
  return (
    <span aria-hidden="true" className="grid grid-cols-3 gap-[1.5px] text-muted-foreground">
      {Array.from({ length: 9 }, (_, index) => index).map((index) => {
        const on = lit.includes(index);
        const order = RING.indexOf(index);
        if (chase && order >= 0 && !reduceMotion) {
          return (
            <motion.span
              animate={{ opacity: [0.2, 1, 0.2] }}
              className="size-[2.5px] rounded-[0.5px]"
              key={index}
              style={{ background: tone }}
              transition={{
                delay: order * 0.09,
                duration: 0.72,
                ease: "easeInOut",
                repeat: Number.POSITIVE_INFINITY,
              }}
            />
          );
        }
        return (
          <span
            className="size-[2.5px] rounded-[0.5px] transition-[background-color,opacity] duration-300"
            key={index}
            style={{ background: on ? tone : "currentColor", opacity: on ? 1 : 0.14 }}
          />
        );
      })}
    </span>
  );
}

function BaseRow({
  active,
  filled,
  reduceMotion,
}: {
  active: boolean;
  filled: boolean;
  reduceMotion: boolean;
}) {
  return (
    <li className="relative flex items-center gap-2.5 py-1.5 pr-2">
      <Rail className="top-[calc(50%+8px)] bottom-0" tone={filled ? UP : undefined} />
      <span className="relative flex size-[23px] shrink-0 items-center justify-center">
        <DotNode lit={PLUS} tone="#a1a1aa" />
        {active ? <HeadRing reduceMotion={reduceMotion} tone="#a1a1aa" /> : null}
      </span>
      <span className="font-mono text-[12px] text-muted-foreground/70">Initial schema</span>
    </li>
  );
}

function LedgerRow({
  migration,
  state,
  direction,
  isHead,
  isLast,
  nextApplied,
  timing,
  failure,
  progress,
  reduceMotion,
}: {
  migration: Migration;
  state: RowState;
  direction: Direction;
  isHead: boolean;
  isLast: boolean;
  nextApplied: boolean;
  timing?: number;
  failure?: string;
  progress: MotionValue<number>;
  reduceMotion: boolean;
}) {
  const running = state === "running";
  const tone = state === "failed" ? FAIL : running ? toneOf(direction) : UP;
  const open = running || state === "failed";

  return (
    <motion.li
      className={cn(
        "relative rounded-lg py-1.5 pr-2 transition-colors duration-300",
        open && "bg-muted/45",
      )}
      layout={reduceMotion ? false : "position"}
      transition={glide}
    >
      <Rail className="top-0 h-[9.5px]" tone={state === "applied" ? UP : undefined} />
      {!isLast ? (
        <Rail className="top-[25.5px] bottom-0" tone={nextApplied ? UP : undefined} />
      ) : null}
      {running && !isLast ? (
        <RailFill direction={direction} progress={progress} tone={tone} />
      ) : null}

      <div className="flex items-center gap-2.5">
        <span className="relative flex size-[23px] shrink-0 items-center justify-center">
          <Node reduceMotion={reduceMotion} state={state} tone={tone} />
          {isHead ? <HeadRing reduceMotion={reduceMotion} tone={tone} /> : null}
        </span>
        <span
          className={cn(
            "min-w-0 flex-1 truncate font-mono text-[12.5px] transition-colors duration-300",
            state === "pending" ? "text-muted-foreground" : "text-foreground",
          )}
        >
          {migration.id}
        </span>
        <RowStatus direction={direction} state={state} timing={timing} />
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={reduceMotion ? instant : { duration: 0.26, ease }}
          >
            {running ? (
              <RunDetail
                direction={direction}
                key={direction}
                migration={migration}
                progress={progress}
                tone={tone}
              />
            ) : (
              <FailDetail message={failure ?? ""} migration={migration} />
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.li>
  );
}

function RailFill({
  direction,
  progress,
  tone,
}: {
  direction: Direction;
  progress: MotionValue<number>;
  tone: string;
}) {
  const value = useProgress(progress);
  const amount = direction === "up" ? value : 1 - value;
  return (
    <span
      aria-hidden="true"
      className="absolute top-[25.5px] left-[10.5px] w-[2px]"
      style={{
        ...dotted(tone),
        filter: `drop-shadow(0 0 2px ${tone})`,
        height: `calc(${amount} * (100% - 25.5px))`,
      }}
    />
  );
}

function Node({
  state,
  tone,
  reduceMotion,
}: {
  state: RowState;
  tone: string;
  reduceMotion: boolean;
}) {
  if (state === "applied") return <DotNode lit={RING.concat(4)} tone={tone} />;
  if (state === "failed") return <DotNode lit={CROSS} tone={FAIL} />;
  if (state === "running")
    return <DotNode chase lit={[4]} reduceMotion={reduceMotion} tone={tone} />;
  return <DotNode lit={[4]} tone="currentColor" />;
}

function Arrow({ direction, className }: { direction: Direction; className?: string }) {
  return (
    <svg aria-hidden="true" className={cn("size-3", className)} fill="none" viewBox="0 0 12 12">
      <path
        d={
          direction === "up" ? "M6 10V2.5M2.8 5.5 6 2.3l3.2 3.2" : "M6 2v7.5M2.8 6.5 6 9.7l3.2-3.2"
        }
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function RowStatus({
  state,
  direction,
  timing,
}: {
  state: RowState;
  direction: Direction;
  timing?: number;
}) {
  const content =
    state === "running" ? (
      <span className="flex items-center gap-1" style={{ color: toneOf(direction) }}>
        <Arrow direction={direction} />
        {direction === "up" ? "Migrating" : "Reverting"}
      </span>
    ) : state === "failed" ? (
      <span style={{ color: FAIL }}>Failed</span>
    ) : state === "applied" ? (
      <span className="text-muted-foreground">
        {timing ? `${(timing / 1000).toFixed(1)}s` : "Applied"}
      </span>
    ) : (
      <span className="text-muted-foreground/60">Pending</span>
    );

  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        animate={{ opacity: 1, scale: 1 }}
        className="shrink-0 text-[11.5px] tabular-nums"
        exit={{ opacity: 0, scale: 0.92 }}
        initial={{ opacity: 0, scale: 0.92 }}
        key={`${state}-${direction}`}
        transition={{ duration: 0.16 }}
      >
        {content}
      </motion.span>
    </AnimatePresence>
  );
}

function Sql({ text, dim }: { text: string; dim?: boolean }) {
  const parts = text.split(KEYWORDS);
  return (
    <>
      {parts.map((part, index) => (
        <span
          className={index % 2 === 1 && !dim ? "text-foreground" : "text-muted-foreground"}
          // biome-ignore lint/suspicious/noArrayIndexKey: tokens of a fixed string, in order.
          key={index}
        >
          {part}
        </span>
      ))}
    </>
  );
}

function RunDetail({
  migration,
  direction,
  progress,
  tone,
}: {
  migration: Migration;
  direction: Direction;
  progress: MotionValue<number>;
  tone: string;
}) {
  const value = useProgress(progress);
  const statement = direction === "up" ? migration.up : migration.down;
  const typed = statement.slice(0, Math.ceil(Math.min(1, value / TYPE_SHARE) * statement.length));
  const typing = typed.length < statement.length;
  const rows = migration.rows;
  const counted = rows ? (direction === "up" ? value * rows : (1 - value) * rows) : 0;

  return (
    <div className="mt-1.5 ml-[33px] space-y-2 pb-1 font-mono text-[11px] leading-[1.55]">
      <p className="break-words">
        <Sql text={typed} />
        <span
          aria-hidden="true"
          className={cn(
            "ml-px inline-block h-[1.05em] w-[5px] translate-y-[2px]",
            !typing && "animate-pulse",
          )}
          style={{ background: tone, opacity: typing ? 0.9 : 0.5 }}
        />
      </p>
      <div className="flex items-center gap-2" style={{ color: tone }}>
        <Arrow className="size-[11px] shrink-0" direction={direction} />
        {rows ? (
          <span className="shrink-0 tabular-nums">
            {formatCount(counted)}
            <span className="text-muted-foreground"> / {formatCount(rows)} rows</span>
          </span>
        ) : (
          <span className="shrink-0 text-muted-foreground">
            {direction === "up" ? "Schema change" : "Reverting change"}
          </span>
        )}
        <DitherBar tone={tone} value={value} />
      </div>
    </div>
  );
}

function FailDetail({ migration, message }: { migration: Migration; message: string }) {
  return (
    <motion.div
      animate={{ x: [0, -5, 4, -2, 0] }}
      className="mt-1.5 ml-[33px] space-y-1 pb-1 font-mono text-[11px] leading-[1.55]"
      transition={{ duration: 0.36 }}
    >
      <p className="break-words opacity-60">
        <Sql dim text={migration.up} />
      </p>
      <p className="break-words" style={{ color: FAIL }}>
        {message}
      </p>
      <p className="flex items-center gap-1 text-muted-foreground">
        <Arrow className="size-[11px]" direction="down" />
        transaction rolled back, nothing written
      </p>
    </motion.div>
  );
}

const PITCH = 3;
const CELL = 2;
const LEVELS = 12;
const SCENE_H = 156;
const BAR_CELLS = Array.from({ length: 34 }, (_, index) => index);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

type Geometry = ReturnType<typeof sceneGeometry>;
type Slot = "left" | "right";
type Body = {
  fill: number;
  slosh: number;
  sloshV: number;
  ripples: { x: number; age: number }[];
  bubbles: { u: number; y: number; speed: number; seed: number }[];
};
type Grid = { cols: number; rows: number; alpha: Float32Array; lit: Uint8Array; texture: number[] };

function hash(a: number, b: number, c: number) {
  const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

const smooth = (edge0: number, edge1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

function sceneGeometry(width: number) {
  const cw = 74;
  const ry = 8.5;
  const top = 62;
  const body = 56;
  const inset = 30;
  const left = inset + cw / 2;
  const right = width - inset - cw / 2;
  return {
    body,
    cw,
    left,
    right,
    ry,
    top,
    arch: {
      p0: { x: left + cw / 2 - 12, y: top - 5 },
      c: { x: width / 2, y: top - 80 },
      p1: { x: right - cw / 2 + 12, y: top - 5 },
    },
  };
}

function archPoint(g: Geometry, u: number) {
  const { p0, c, p1 } = g.arch;
  const k = 1 - u;
  return {
    x: k * k * p0.x + 2 * k * u * c.x + u * u * p1.x,
    y: k * k * p0.y + 2 * k * u * c.y + u * u * p1.y,
  };
}

function put(grid: Grid, c: number, r: number, a: number, lit: boolean) {
  if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows || a <= 0) return;
  const i = r * grid.cols + c;
  if (a > grid.alpha[i] || (lit && !grid.lit[i] && a > grid.alpha[i] * 0.6)) {
    grid.alpha[i] = Math.min(1, Math.max(a, grid.alpha[i]));
    grid.lit[i] = lit ? 1 : grid.lit[i];
  }
}

function splat(grid: Grid, x: number, y: number, a: number, lit: boolean) {
  const fx = x / PITCH;
  const fy = y / PITCH;
  const c = Math.floor(fx);
  const r = Math.floor(fy);
  const wx = fx - c;
  const wy = fy - r;
  put(grid, c, r, a * (1 - wx) * (1 - wy) * 1.6, lit);
  put(grid, c + 1, r, a * wx * (1 - wy) * 1.6, lit);
  put(grid, c, r + 1, a * (1 - wx) * wy * 1.6, lit);
  put(grid, c + 1, r + 1, a * wx * wy * 1.6, lit);
}

function drawGrid(ctx: CanvasRenderingContext2D, grid: Grid, lit: string, dim: string) {
  const buckets: number[][] = Array.from({ length: LEVELS * 2 }, () => []);
  for (let i = 0; i < grid.alpha.length; i++) {
    const level = Math.min(LEVELS - 1, Math.round(grid.alpha[i] * (LEVELS - 1)));
    if (level > 0) buckets[level + (grid.lit[i] ? LEVELS : 0)].push(i);
  }
  buckets.forEach((cells, key) => {
    if (cells.length === 0) return;
    const level = key % LEVELS;
    ctx.fillStyle = key >= LEVELS ? lit : dim;
    ctx.globalAlpha = level / (LEVELS - 1);
    ctx.beginPath();
    for (const i of cells)
      ctx.rect((i % grid.cols) * PITCH, Math.floor(i / grid.cols) * PITCH, CELL, CELL);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function MigrationScene({
  from,
  to,
  caption,
  direction,
  running,
  failed,
  settled,
  queued,
  rows,
  progress,
  reduceMotion,
}: {
  from: string;
  to: string;
  caption: string;
  direction: Direction;
  running: boolean;
  failed: boolean;
  settled: boolean;
  queued: Direction | null;
  rows: boolean;
  progress: MotionValue<number>;
  reduceMotion: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const percentRef = useRef<SVGTextElement>(null);
  const bodies = useRef<Record<Slot, Body> | null>(null);
  const [width, setWidth] = useState(0);
  const live = useRef({ direction, failed, queued, rows, running, settled });
  live.current = { direction, failed, queued, rows, running, settled };

  if (!bodies.current) {
    const body = (fill: number): Body => ({ bubbles: [], fill, ripples: [], slosh: 0, sloshV: 0 });
    bodies.current = { left: body(0.32), right: body(settled ? 1 : 0) };
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    const ctx = canvas?.getContext("2d");
    const slots = bodies.current;
    if (!canvas || !wrapper || !ctx || !slots) return;

    let w = 0;
    let dim = "";
    let grid: Grid = {
      alpha: new Float32Array(0),
      cols: 0,
      lit: new Uint8Array(0),
      rows: 0,
      texture: [],
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = wrapper.clientWidth;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(SCENE_H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = Math.ceil(w / PITCH) + 2;
      const rowCount = Math.ceil(SCENE_H / PITCH) + 2;
      const texture: number[] = [];
      for (let r = 0; r < rowCount; r++) {
        for (let c = 0; c < cols; c++) if (hash(c, r, 7) > 0.955) texture.push(r * cols + c);
      }
      grid = {
        alpha: new Float32Array(cols * rowCount),
        cols,
        lit: new Uint8Array(cols * rowCount),
        rows: rowCount,
        texture,
      };
      dim = getComputedStyle(wrapper).color;
      setWidth(w);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrapper);

    const phases: number[] = [];
    let frame = 0;
    let last = 0;
    let clock = 0;
    let failedAt = -1;

    const surfaceAt = (g: Geometry, body: Body) => {
      const floor = g.top + g.body;
      return floor + (g.top - floor) * Math.min(1, Math.max(0, body.fill));
    };

    const cylinder = (g: Geometry, cx: number, body: Body, lit: boolean, strength: number) => {
      const level = Math.min(1, Math.max(0, body.fill));
      if (level < 0.004) return;
      const radius = g.cw / 2;
      const half = radius - 1.5;
      const floor = g.top + g.body;
      const center = surfaceAt(g, body);
      const discRy = g.ry * 0.96;
      const c0 = Math.ceil((cx - half) / PITCH);
      const c1 = Math.floor((cx + half) / PITCH);

      for (let c = c0; c <= c1; c++) {
        const x = c * PITCH;
        const u = (x - cx) / radius;
        const arc = Math.sqrt(Math.max(0, 1 - u * u));
        const bottom = floor + g.ry * arc - 1.5;
        const wave =
          Math.sin(x * 0.21 + clock * 2.4) * 0.55 + Math.sin(x * 0.09 - clock * 1.5) * 0.45;
        const lift =
          center + body.slosh * u * 4 + wave * Math.min(1, level * 4) - (1 - arc) ** 2 * 1.8;
        const lidBack = g.top - g.ry * arc + 0.6;
        const back = Math.max(lidBack, lift - discRy * arc);
        const front = Math.min(bottom, lift + discRy * arc);
        const light = 0.82 - u * 0.2 - Math.max(0, Math.abs(u) - 0.7) * 0.5;
        const wall = Math.abs(u) > 0.88 ? 0.22 : 0;

        for (let r = Math.floor(back / PITCH); r * PITCH <= bottom; r++) {
          const y = r * PITCH;
          const cover = Math.min(1, Math.max(0, (y + PITCH - back) / PITCH));
          if (cover <= 0) continue;
          const threshold = BAYER[(r % 4) * 4 + (c % 4)];
          let a: number;

          if (y < front) {
            const across = (y - back) / Math.max(1, front - back);
            const rim = Math.max(1 - across / 0.3, (across - 0.7) / 0.3, 0) ** 0.8;
            let ring = 0;
            for (const ripple of body.ripples) {
              const k = ripple.age / 0.9;
              const dx = x - (cx + ripple.x);
              const dy = ((y - lift) * radius) / Math.max(1, discRy);
              const distance = Math.hypot(dx, dy);
              const reach = 3 + k * radius * 1.3;
              ring = Math.max(ring, (1 - k) * Math.max(0, 1 - Math.abs(distance - reach) / 3.2));
            }
            const shimmer = Math.sin(x * 0.3 - y * 0.6 + clock * 3) * 0.5 + 0.5;
            const sparse = (c + r) % 2 === 0 ? 0.34 + shimmer * 0.22 : 0.08;
            a = Math.max(rim, ring * 0.95, sparse) * light;
          } else {
            const depth = (y - front) / Math.max(1, bottom - front);
            const flow = Math.sin(c * 0.42 + r * 0.3 - clock * 1.4) * 0.5 + 0.5;
            const density = (0.32 + flow * 0.32) * light + depth * 0.22 + wall;
            const on = smooth(threshold - 0.12, threshold + 0.12, density);
            const meniscus = y - front < PITCH * 1.5 ? 0.3 : 0;
            const floorGlow = bottom - y < PITCH * 1.2 ? 0.25 : 0;
            a = Math.min(1, 0.12 + on * 0.62 + meniscus + floorGlow + wall * 0.6);
          }

          put(grid, c, r, a * cover * strength, lit);
        }
      }

      for (const bubble of body.bubbles) {
        const x = cx + bubble.u * (half - 4) + Math.sin(clock * 5 + bubble.seed * 9) * 1.2;
        splat(grid, x, bubble.y, 0.95 * strength, lit);
      }
    };

    const shadow = (g: Geometry, cx: number) => {
      const cy = g.top + g.body + g.ry + 5;
      const rx = g.cw * 0.62;
      for (let c = Math.floor((cx - rx) / PITCH); c <= Math.ceil((cx + rx) / PITCH); c++) {
        for (let r = Math.floor((cy - 4) / PITCH); r <= Math.ceil((cy + 4) / PITCH); r++) {
          const dx = (c * PITCH - cx) / rx;
          const dy = (r * PITCH - cy) / 4;
          const d = dx * dx + dy * dy;
          if (d > 1) continue;
          if (BAYER[(r % 4) * 4 + (c % 4)] > (1 - d) * 0.8) continue;
          put(grid, c, r, 0.22 * (1 - d), false);
        }
      }
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      clock += reduceMotion ? 0 : dt;
      if (w <= 0) return;

      const state = live.current;
      const busy = state.running;
      const up = state.direction === "up";
      const p = progress.get();
      const g = sceneGeometry(w);
      grid.alpha.fill(0);
      grid.lit.fill(0);
      for (const i of grid.texture) grid.alpha[i] = 0.05;

      if (state.failed && failedAt < 0) failedAt = clock;
      if (!state.failed) failedAt = -1;

      const receiving: Slot | null = busy ? (up ? "right" : "left") : null;
      const inlet = (up ? -1 : 1) * (g.cw / 2 - 16);

      for (const slot of ["left", "right"] as const) {
        const body = slots[slot];
        const isLeft = slot === "left";
        let target: number;
        if (busy) {
          target = isLeft ? (up ? 1 - 0.68 * p : 0.32 + 0.68 * p) : up ? p : 1 - p;
        } else if (state.failed) {
          target = isLeft ? 1 : 0;
        } else if (state.queued) {
          const next = state.queued === "up";
          target = isLeft ? (next ? 1 : 0.32) : next ? 0 : 1;
        } else {
          target = isLeft ? 0.32 : state.settled ? 1 : 0;
        }
        const rate = busy ? 16 : state.failed ? 2.2 : state.queued ? 7 : 5;
        body.fill = reduceMotion
          ? target
          : body.fill + (target - body.fill) * (1 - Math.exp(-dt * rate));

        const cx = isLeft ? g.left : g.right;
        const isReceiving = slot === receiving;

        if (!reduceMotion) {
          body.sloshV += (-38 * body.slosh - 1.6 * body.sloshV) * dt;
          body.slosh += body.sloshV * dt;
        }
        for (let i = body.ripples.length - 1; i >= 0; i--) {
          body.ripples[i].age += dt;
          if (body.ripples[i].age > 0.9) body.ripples.splice(i, 1);
        }
        const surface = surfaceAt(g, body);
        for (let i = body.bubbles.length - 1; i >= 0; i--) {
          const bubble = body.bubbles[i];
          bubble.y -= bubble.speed * dt;
          if (bubble.y < surface + 2) body.bubbles.splice(i, 1);
        }
        if (isReceiving && !reduceMotion && body.fill > 0.12 && Math.random() < dt * 7) {
          body.bubbles.push({
            seed: Math.random(),
            speed: rand(10, 22),
            u: rand(-0.85, 0.85),
            y: g.top + g.body + g.ry * 0.4,
          });
        }
        const resting = !busy && !state.failed && !state.queued && !isLeft && state.settled;
        shadow(g, cx);
        cylinder(g, cx, body, isReceiving || resting, isReceiving ? 1 : resting ? 0.7 : 0.6);
      }

      const sign = up ? 1 : -1;
      const samples = Math.ceil(w / 1.2);
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const point = archPoint(g, u);
        const ends = smooth(0, 0.06, u) * smooth(0, 0.06, 1 - u);
        let a = 0.16;
        let lit = false;
        if (busy) {
          const flow = Math.sin(u * 26 - clock * 7 * sign) * 0.5 + 0.5;
          a = 0.14 + flow * 0.5;
          lit = flow > 0.35;
        } else if (state.failed) {
          lit = hash(Math.round(point.x / PITCH), 0, Math.floor(clock * 12)) > 0.55;
          a = lit ? 0.6 : 0.1;
        }
        splat(grid, point.x, point.y, a * ends, lit);
        splat(grid, point.x, point.y + PITCH * 0.9, a * 0.45 * ends, lit);
      }

      if (receiving) {
        const target = slots[receiving];
        const count = state.rows ? 7 : 4;
        for (let j = 0; j < count; j++) {
          const phase = (clock / 1.25 + j / count) % 1;
          if (phases[j] !== undefined && phase < phases[j]) {
            target.ripples.push({ age: 0, x: inlet });
            target.sloshV += sign * rand(0.5, 0.9);
          }
          phases[j] = phase;
          const u = up ? phase : 1 - phase;
          const fade = smooth(0, 0.08, phase) * smooth(0, 0.08, 1 - phase);
          const size = state.rows ? 2 : 1;
          for (let t = 0; t < 6; t++) {
            const point = archPoint(g, Math.min(1, Math.max(0, u - sign * t * 0.012)));
            const a = fade * (1 - t / 6);
            for (let dx = -size; dx <= size; dx++) {
              splat(grid, point.x + dx * PITCH * 0.8, point.y - PITCH, a, true);
              if (t === 0)
                splat(grid, point.x + dx * PITCH * 0.8, point.y - PITCH * 2, a * 0.7, true);
            }
          }
        }
        const end = archPoint(g, up ? 1 : 0);
        const x = (up ? g.right : g.left) + inlet;
        const surface = surfaceAt(g, target);
        for (let y = end.y; y < surface; y += PITCH * 0.5) {
          const flow = Math.sin(y * 0.55 - clock * 16) * 0.5 + 0.5;
          const reach = smooth(end.y, end.y + 8, y);
          splat(grid, x, y, (0.25 + flow * 0.6) * reach, true);
        }
      } else {
        phases.length = 0;
      }

      if (failedAt >= 0) {
        const since = clock - failedAt;
        for (let j = 0; j < 9; j++) {
          const start = archPoint(g, 0.32 + j * 0.05);
          const delay = hash(j, 1, 2) * 0.25;
          const tt = Math.max(0, since - delay);
          const fall = 160 * tt * tt;
          const drift = (hash(j, 3, 1) - 0.5) * 36 * tt;
          const a = Math.max(0, 1 - tt * 0.9);
          splat(grid, start.x + drift, start.y + fall, a, true);
          splat(grid, start.x + drift + PITCH, start.y + fall - PITCH, a * 0.7, true);
        }
      }

      const tone = state.failed ? FAIL : busy ? toneOf(state.direction) : UP;
      ctx.clearRect(0, 0, w, SCENE_H);
      drawGrid(ctx, grid, tone, dim);

      const percent = percentRef.current;
      if (percent) {
        percent.textContent = busy ? `${Math.round(p * 100)}%` : "";
      }
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [progress, reduceMotion]);

  const g = sceneGeometry(width);
  const tone = failed ? FAIL : running ? toneOf(direction) : undefined;
  const highlighted: Slot | null = running
    ? direction === "up"
      ? "right"
      : "left"
    : failed
      ? "right"
      : null;

  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden border-border border-b text-foreground"
      ref={wrapperRef}
      style={{ height: SCENE_H }}
    >
      <div className="absolute inset-0 bg-[radial-gradient(70%_90%_at_50%_0%,color-mix(in_oklab,var(--foreground)_5%,transparent),transparent)]" />
      <canvas className="absolute inset-0 block h-full w-full" ref={canvasRef} />
      {width > 0 ? (
        <svg
          className="absolute inset-0 h-full w-full overflow-visible"
          viewBox={`0 0 ${width} ${SCENE_H}`}
        >
          {(["left", "right"] as const).map((slot) => {
            const label = slot === "left" ? from : to;
            const active = slot === highlighted;
            return (
              <g key={slot} transform={`translate(${slot === "left" ? g.left : g.right} 0)`}>
                <Cylinder g={g} tone={active ? tone : undefined} />
                <AnimatePresence initial={false}>
                  <motion.text
                    animate={{ opacity: active ? 0.95 : 0.5, y: 0 }}
                    className="font-mono"
                    exit={{ opacity: 0, y: -8 }}
                    fill={active && tone ? tone : "currentColor"}
                    fontSize="10"
                    initial={{ opacity: 0, y: 8 }}
                    key={label}
                    textAnchor="middle"
                    transition={reduceMotion ? instant : { duration: 0.32, ease }}
                    x={0}
                    y={g.top + g.body + g.ry + 22}
                  >
                    {label}
                  </motion.text>
                </AnimatePresence>
              </g>
            );
          })}

          <text
            className="font-mono"
            fill={tone ?? "currentColor"}
            fillOpacity={tone ? 0.95 : 0.45}
            fontSize="10"
            textAnchor="middle"
            x={width / 2}
            y={g.top + 18}
          >
            {caption}
          </text>
          <text
            className="font-mono tabular-nums"
            fill={tone ?? "currentColor"}
            fillOpacity="0.55"
            fontSize="10"
            ref={percentRef}
            textAnchor="middle"
            x={width / 2}
            y={g.top + 32}
          />
        </svg>
      ) : null}
    </div>
  );
}

function Cylinder({ g, tone }: { g: Geometry; tone?: string }) {
  const half = g.cw / 2;
  const floor = g.top + g.body;
  const stroke = tone ?? "currentColor";
  const band = (y: number) => `M${-half} ${y}a${half} ${g.ry} 0 0 0 ${half * 2} 0`;
  return (
    <g fill="none" stroke={stroke} strokeWidth="1.2" style={{ transition: "stroke 300ms" }}>
      <path
        d={`M${-half} ${g.top}V${floor}a${half} ${g.ry} 0 0 0 ${half * 2} 0V${g.top}`}
        strokeOpacity={tone ? 0.9 : 0.32}
      />
      <path
        d={band(g.top + g.body / 3)}
        strokeDasharray="1.5 3"
        strokeOpacity={tone ? 0.45 : 0.18}
      />
      <path
        d={band(g.top + (g.body * 2) / 3)}
        strokeDasharray="1.5 3"
        strokeOpacity={tone ? 0.45 : 0.18}
      />
      <ellipse
        cx={0}
        cy={g.top}
        fill={tone ?? "currentColor"}
        fillOpacity={tone ? 0.1 : 0.03}
        rx={half}
        ry={g.ry}
        strokeOpacity={tone ? 0.95 : 0.4}
      />
      <ellipse
        cx={0}
        cy={g.top}
        rx={half * 0.55}
        ry={g.ry * 0.42}
        strokeOpacity={tone ? 0.35 : 0.12}
      />
      <path
        d={`M${-half + 6} ${g.top + 8}V${floor - 2}`}
        stroke="currentColor"
        strokeLinecap="round"
        strokeOpacity="0.1"
        strokeWidth="2.5"
      />
      <path
        d={`M${half - 7} ${g.top + 10}V${floor - 6}`}
        stroke="currentColor"
        strokeLinecap="round"
        strokeOpacity="0.05"
        strokeWidth="1.5"
      />
      <circle
        cx={half - 10}
        cy={floor - 2}
        fill={tone ?? "currentColor"}
        fillOpacity={tone ? 0.9 : 0.25}
        r="1.6"
        stroke="none"
      />
    </g>
  );
}

function DitherBar({ value, tone }: { value: number; tone: string }) {
  const exact = value * BAR_CELLS.length;
  return (
    <span aria-hidden="true" className="flex flex-1 items-center gap-[1px]">
      {BAR_CELLS.map((index) => {
        const amount = Math.min(1, Math.max(0, exact - index));
        const head = amount > 0 && exact - index < 2.5;
        const pattern = BAYER[(index % 4) * 4 + ((index >> 2) % 4)];
        return (
          <span className="flex flex-col gap-[1px]" key={index}>
            {[0, 1].map((row) => {
              const texture = (row ? pattern : 1 - pattern) > 0.35 ? 0.85 : 0.4;
              return (
                <span className="relative size-[2px]" key={row}>
                  <span className="absolute inset-0 rounded-[0.5px] bg-current opacity-[0.12]" />
                  <span
                    className="absolute inset-0 rounded-[0.5px]"
                    style={{ background: tone, opacity: amount * (head ? 1 : texture) }}
                  />
                </span>
              );
            })}
          </span>
        );
      })}
    </span>
  );
}

const GLYPHS = {
  done: [".....", "....#", "...#.", "#.#..", ".#..."],
  down: ["..#..", "..#..", "#.#.#", ".###.", "..#.."],
  failed: ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  pending: [".....", ".....", "#.#.#", ".....", "....."],
  up: ["..#..", ".###.", "#.#.#", "..#..", "..#.."],
} as const;

type GlyphName = keyof typeof GLYPHS;

const GLYPH_LABELS: Record<GlyphName, string> = {
  done: "up to date",
  down: "rolling back",
  failed: "failed",
  pending: "pending",
  up: "migrating",
};

function StatusGlyph({
  name,
  label,
  tone,
  reduceMotion,
}: {
  name: GlyphName;
  label: string;
  tone?: string;
  reduceMotion: boolean;
}) {
  const moving = (name === "up" || name === "down") && !reduceMotion;
  return (
    <span
      aria-label={label}
      className="grid shrink-0 grid-cols-5 gap-[2px] text-muted-foreground"
      role="img"
      title={label}
    >
      {GLYPHS[name].flatMap((row, r) =>
        row.split("").map((cell, c) => {
          const key = r * 5 + c;
          if (cell !== "#") {
            return (
              <span className="size-[3.5px] rounded-[1px] bg-current opacity-[0.13]" key={key} />
            );
          }
          const wave = name === "up" ? 4 - r : r;
          return (
            <motion.span
              animate={moving ? { opacity: [0.35, 1, 0.35] } : { opacity: 1 }}
              className="size-[3.5px] rounded-[1px]"
              initial={false}
              key={`${name}-${key}`}
              style={{ background: tone ?? "currentColor" }}
              transition={
                moving
                  ? {
                      delay: wave * 0.11,
                      duration: 0.9,
                      ease: "easeInOut",
                      repeat: Number.POSITIVE_INFINITY,
                    }
                  : { duration: 0.2 }
              }
            />
          );
        }),
      )}
    </span>
  );
}
