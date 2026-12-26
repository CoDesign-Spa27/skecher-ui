"use client";

import {
  AnimatePresence,
  animate,
  type MotionValue,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type MergeCommit = {
  sha: string;
  message: string;
  additions?: number;
  deletions?: number;
};

export type MergeConflict = {
  file: string;
  hunks: number;
};

export type MergeBranch = {
  name: string;
  commits: MergeCommit[];
  conflicts?: MergeConflict[];
};

export type GitMergeFlowProps = {
  branches: MergeBranch[];
  target?: string;
  behind?: number;
  merging: boolean;
  resolved?: boolean;
  onConflict?: (branch: string) => void;
  onMerged?: () => void;
  className?: string;
};

type Phase = "ready" | "merging" | "conflict" | "merged";
type BranchState = "queued" | "merging" | "conflict" | "merged";

const LANE_TONES = ["#a78bfa", "#38bdf8", "#f472b6", "#fbbf24"];
const MERGED = "#10b981";
const CONFLICT = "#ef4444";

const PITCH = 3;
const CELL = 2;
const MAIN_Y = 40;
const LANE_GAP = 32;
const RAIL_GAP = 6;
const STOP_ON_CURVE = 0.46;
const BRANCH_PAUSE = 0.28;

const ease = [0.23, 1, 0.32, 1] as const;
const zipEase = [0.45, 0, 0.25, 1] as const;
const instant = { duration: 0 } as const;
const tangleIn = { type: "spring", stiffness: 160, damping: 8 } as const;
const tangleOut = { type: "spring", stiffness: 220, damping: 22 } as const;

const toneOf = (index: number) => LANE_TONES[index % LANE_TONES.length];
const sceneHeight = (lanes: number) => MAIN_Y + LANE_GAP * lanes + 30;

function hashSha(parts: string[]) {
  let h = 2166136261;
  for (const part of parts) {
    for (let i = 0; i < part.length; i++) {
      h ^= part.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
  }
  return (h >>> 0).toString(16).padStart(8, "0").slice(0, 7);
}

export function GitMergeFlow({
  branches,
  target = "main",
  behind = 2,
  merging,
  resolved = false,
  onConflict,
  onMerged,
  className,
}: GitMergeFlowProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const progress = useMotionValue(0);
  const tangle = useMotionValue(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [active, setActive] = useState(0);
  const callbacks = useRef({ onConflict, onMerged });
  callbacks.current = { onConflict, onMerged };
  const stops = useRef<number[]>([]);

  const count = branches.length;
  const conflictAt = resolved
    ? -1
    : branches.findIndex((branch) => (branch.conflicts?.length ?? 0) > 0);
  const conflictName = conflictAt >= 0 ? branches[conflictAt].name : "";
  const shas = branches.map((branch) =>
    hashSha([branch.name, target, ...branch.commits.map((commit) => commit.sha)]),
  );
  const sizes = branches.map((branch) => branch.commits.length).join(",");

  useMotionValueEvent(progress, "change", (value) => {
    setActive(Math.min(count, Math.floor(value + 1e-4)));
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: branch sizes stand in for the branch list.
  useEffect(() => {
    const controls: { stop: () => void }[] = [];
    let cancelled = false;

    if (!merging) {
      setPhase("ready");
      controls.push(animate(tangle, 0, reduceMotion ? instant : tangleOut));
      controls.push(animate(progress, 0, reduceMotion ? instant : { duration: 0.8, ease }));
      return () => {
        for (const control of controls) control.stop();
      };
    }

    const goal = conflictAt >= 0 ? conflictAt + (stops.current[conflictAt] ?? 0.8) : count;
    setPhase("merging");
    const wasTangled = tangle.get() > 0.05;
    controls.push(animate(tangle, 0, reduceMotion ? instant : tangleOut));

    const run = async () => {
      if (wasTangled && !reduceMotion) await new Promise((r) => setTimeout(r, 350));
      while (!cancelled && progress.get() < goal - 1e-4) {
        const from = progress.get();
        const lane = Math.floor(from + 1e-4);
        const to = Math.min(goal, lane + 1);
        const commits = branches[lane]?.commits.length ?? 1;
        const seconds = (0.9 + commits * 0.42) * (to - from);
        const zip = animate(progress, to, {
          duration: reduceMotion ? 0.05 : Math.max(seconds, 0.2),
          ease: zipEase,
        });
        controls.push(zip);
        await zip;
        if (cancelled) return;
        if (to < goal && !reduceMotion)
          await new Promise((r) => setTimeout(r, BRANCH_PAUSE * 1000));
      }
      if (cancelled) return;
      if (conflictAt >= 0) {
        setPhase("conflict");
        controls.push(animate(tangle, 1, reduceMotion ? instant : tangleIn));
        callbacks.current.onConflict?.(conflictName);
      } else {
        setPhase("merged");
        callbacks.current.onMerged?.();
      }
    };
    run();

    return () => {
      cancelled = true;
      for (const control of controls) control.stop();
    };
  }, [merging, conflictAt, conflictName, count, sizes, reduceMotion, progress, tangle]);

  const stateOf = (index: number): BranchState => {
    if (phase === "merged" || index < active) return "merged";
    if (phase === "conflict" && index === conflictAt) return "conflict";
    if (phase === "merging" && index === active) return "merging";
    return "queued";
  };

  const current = Math.min(active, count - 1);
  const currentBranch = branches[current];
  const conflicts = conflictAt >= 0 ? (branches[conflictAt].conflicts ?? []) : [];
  const summary =
    phase === "conflict"
      ? `${conflicts.length} ${conflicts.length === 1 ? "conflict" : "conflicts"}`
      : phase === "merged"
        ? `${count} merged`
        : phase === "merging"
          ? `Merging ${current + 1} of ${count}`
          : `${count} in queue`;
  const tone =
    phase === "conflict"
      ? CONFLICT
      : phase === "merged"
        ? MERGED
        : phase === "merging"
          ? toneOf(current)
          : undefined;

  return (
    <div
      className={cn(
        "w-full max-w-[460px] rounded-[22px] border border-border/80 bg-muted/50 p-1.5 text-foreground",
        "shadow-[0_1px_1px_rgb(0_0_0/4%),0_8px_16px_-8px_rgb(0_0_0/12%),0_28px_56px_-24px_rgb(0_0_0/28%)]",
        className,
      )}
    >
      <div className="overflow-hidden rounded-[16px] border border-border/70 bg-background shadow-[0_1px_2px_rgb(0_0_0/6%),0_6px_16px_-8px_rgb(0_0_0/16%),inset_0_1px_0_rgb(255_255_255/4%)]">
        <header className="px-4 pt-3.5 pb-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] text-muted-foreground">Merge queue</span>
            <PhaseGlyph phase={phase} reduceMotion={reduceMotion} tone={tone} />
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1.5 font-mono text-[12.5px]">
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  animate={{ filter: "blur(0px)", opacity: 1 }}
                  className="min-w-0"
                  exit={{ filter: "blur(2px)", opacity: 0 }}
                  initial={{ filter: "blur(2px)", opacity: 0 }}
                  key={currentBranch?.name}
                  transition={reduceMotion ? instant : { duration: 0.2 }}
                >
                  <BranchChip color={toneOf(current)} name={currentBranch?.name ?? ""} />
                </motion.span>
              </AnimatePresence>
              <svg
                aria-hidden="true"
                className="size-3.5 shrink-0 text-muted-foreground"
                fill="none"
                viewBox="0 0 14 14"
              >
                <path
                  d="M2.5 7h8.5M8 4l3 3-3 3"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.3"
                />
              </svg>
              <BranchChip name={target} />
            </div>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                animate={{ filter: "blur(0px)", opacity: 1 }}
                className="shrink-0 text-[12.5px] text-muted-foreground tabular-nums"
                exit={{ filter: "blur(2px)", opacity: 0 }}
                initial={{ filter: "blur(2px)", opacity: 0 }}
                key={summary}
                style={tone ? { color: tone } : undefined}
                transition={reduceMotion ? instant : { duration: 0.2 }}
              >
                {summary}
              </motion.span>
            </AnimatePresence>
          </div>
          <QueueBar count={count} progress={progress} tone={tone ?? toneOf(0)} />
          <p aria-live="polite" className="sr-only">
            {summary}
          </p>
        </header>

        <MergeScene
          behind={behind}
          branches={branches}
          conflictAt={conflictAt}
          phase={phase}
          progress={progress}
          reduceMotion={reduceMotion}
          shas={shas}
          stops={stops}
          tangle={tangle}
          target={target}
        />

        <AnimatePresence initial={false}>
          {phase === "conflict" ? (
            <motion.div
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden"
              exit={{ height: 0, opacity: 0 }}
              initial={{ height: 0, opacity: 0 }}
              transition={reduceMotion ? instant : { duration: 0.32, ease }}
            >
              <div className="mx-2 mt-1 mb-2 rounded-[10px] bg-muted/70 px-3 py-3 shadow-[0_1px_2px_rgb(0_0_0/8%),inset_0_1px_0_rgb(255_255_255/5%)]">
                <p className="text-[12px]" style={{ color: CONFLICT }}>
                  {conflictName} can't merge cleanly. Resolve to continue.
                </p>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {conflicts.map((conflict) => (
                    <li
                      className="flex items-center gap-2 font-mono text-[11.5px]"
                      key={conflict.file}
                    >
                      <DotMark pattern={CROSS} tone={CONFLICT} />
                      <span className="min-w-0 flex-1 truncate text-foreground/90">
                        {conflict.file}
                      </span>
                      <span className="shrink-0 text-muted-foreground">
                        {conflict.hunks} {conflict.hunks === 1 ? "hunk" : "hunks"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <ol className="border-border/60 border-t px-2 py-2">
          {branches.map((branch, index) => (
            <BranchRow
              branch={branch}
              key={branch.name}
              reduceMotion={reduceMotion}
              sha={shas[index]}
              state={stateOf(index)}
              tone={toneOf(index)}
            />
          ))}
        </ol>
      </div>
    </div>
  );
}

function BranchChip({ name, color }: { name: string; color?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5 rounded-md border border-border/70 bg-muted/60 px-1.5 py-0.5">
      <span
        className="size-1.5 shrink-0 rounded-full transition-colors duration-300"
        style={{ background: color ?? "currentColor", opacity: color ? 1 : 0.5 }}
      />
      <span className="truncate">{name}</span>
    </span>
  );
}

function QueueBar({
  progress,
  count,
  tone,
}: {
  progress: MotionValue<number>;
  count: number;
  tone: string;
}) {
  const width = useTransform(progress, (value) => `${(value / Math.max(count, 1)) * 100}%`);
  const dots =
    "radial-gradient(circle, currentColor 0.9px, transparent 1.1px) 0 50% / 5px 5px repeat-x";
  return (
    <div aria-hidden="true" className="relative mt-3 h-[5px] w-full">
      <div className="absolute inset-0 text-foreground/15" style={{ background: dots }} />
      <motion.div
        className="absolute inset-y-0 left-0 overflow-hidden transition-colors duration-300"
        style={{ color: tone, width }}
      >
        <div className="h-full w-[460px]" style={{ background: dots }} />
      </motion.div>
      {Array.from({ length: Math.max(count - 1, 0) }, (_, index) => (
        <span
          className="absolute top-1/2 h-2.5 w-px -translate-y-1/2 bg-border"
          // biome-ignore lint/suspicious/noArrayIndexKey: dividers are fixed positions.
          key={index}
          style={{ left: `${((index + 1) / count) * 100}%` }}
        />
      ))}
    </div>
  );
}

const RING = [0, 1, 2, 5, 8, 7, 6, 3];
const FULL = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const CROSS = [0, 2, 4, 6, 8];

function DotMark({ pattern, tone, dim }: { pattern: number[]; tone: string; dim?: boolean }) {
  return (
    <span aria-hidden="true" className="grid shrink-0 grid-cols-3 gap-px">
      {FULL.map((cell) => (
        <span
          className="size-[3px] rounded-[0.5px] transition-[background-color,opacity] duration-300"
          key={cell}
          style={{
            background: pattern.includes(cell) ? tone : "currentColor",
            opacity: pattern.includes(cell) ? (dim ? 0.55 : 1) : 0.12,
          }}
        />
      ))}
    </span>
  );
}

function Spinner({ tone, reduceMotion }: { tone: string; reduceMotion: boolean }) {
  return (
    <span aria-hidden="true" className="grid shrink-0 grid-cols-3 gap-px">
      {FULL.map((cell) => {
        const order = RING.indexOf(cell);
        return (
          <motion.span
            animate={
              order < 0 || reduceMotion
                ? { opacity: order < 0 ? 0.12 : 1 }
                : { opacity: [0.2, 1, 0.2] }
            }
            className="size-[3px] rounded-[0.5px]"
            key={cell}
            style={{ background: order < 0 ? "currentColor" : tone }}
            transition={
              order < 0 || reduceMotion
                ? instant
                : {
                    delay: order * 0.09,
                    duration: 0.72,
                    ease: "linear",
                    repeat: Number.POSITIVE_INFINITY,
                  }
            }
          />
        );
      })}
    </span>
  );
}

const STATE_LABEL: Record<BranchState, string> = {
  conflict: "Conflict",
  merged: "Merged",
  merging: "Merging",
  queued: "Queued",
};

function BranchRow({
  branch,
  state,
  tone,
  sha,
  reduceMotion,
}: {
  branch: MergeBranch;
  state: BranchState;
  tone: string;
  sha: string;
  reduceMotion: boolean;
}) {
  const additions = branch.commits.reduce((sum, commit) => sum + (commit.additions ?? 0), 0);
  const deletions = branch.commits.reduce((sum, commit) => sum + (commit.deletions ?? 0), 0);
  const stateTone = state === "merged" ? MERGED : state === "conflict" ? CONFLICT : tone;
  const commits = branch.commits.length;
  return (
    <li className="flex items-center gap-3 rounded-[10px] px-2 py-1.5">
      {state === "merging" ? (
        <Spinner reduceMotion={reduceMotion} tone={tone} />
      ) : (
        <DotMark
          dim={state === "queued"}
          pattern={state === "conflict" ? CROSS : state === "merged" ? FULL : RING}
          tone={stateTone}
        />
      )}
      <span
        className={cn(
          "min-w-0 flex-1 truncate font-mono text-[12.5px] transition-colors duration-300",
          state === "queued" ? "text-foreground/70" : "text-foreground",
        )}
      >
        {branch.name}
      </span>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ filter: "blur(0px)", opacity: 1 }}
          className="shrink-0 font-mono text-[11px] text-muted-foreground"
          exit={{ filter: "blur(2px)", opacity: 0 }}
          initial={{ filter: "blur(2px)", opacity: 0 }}
          key={state === "merged" ? "sha" : "commits"}
          transition={reduceMotion ? instant : { duration: 0.2 }}
        >
          {state === "merged" ? sha : `${commits} ${commits === 1 ? "commit" : "commits"}`}
        </motion.span>
      </AnimatePresence>
      {additions > 0 || deletions > 0 ? (
        <span className="flex w-[74px] shrink-0 justify-end gap-1.5 font-mono text-[11px] tabular-nums">
          <span style={{ color: MERGED }}>+{additions}</span>
          <span style={{ color: CONFLICT }}>−{deletions}</span>
        </span>
      ) : null}
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ filter: "blur(0px)", opacity: 1 }}
          className="w-[54px] shrink-0 text-right text-[11.5px]"
          exit={{ filter: "blur(2px)", opacity: 0 }}
          initial={{ filter: "blur(2px)", opacity: 0 }}
          key={state}
          style={{ color: state === "queued" ? undefined : stateTone }}
          transition={reduceMotion ? instant : { duration: 0.2 }}
        >
          <span className={state === "queued" ? "text-muted-foreground/70" : undefined}>
            {STATE_LABEL[state]}
          </span>
        </motion.span>
      </AnimatePresence>
    </li>
  );
}

const GLYPHS: Record<Phase, number[]> = {
  conflict: [0, 4, 6, 8, 12, 16, 18, 20, 24],
  merged: [9, 13, 15, 17, 21],
  merging: [0, 4, 6, 8, 12, 17, 22],
  ready: [11, 12, 13],
};
const GLYPH_CELLS = Array.from({ length: 25 }, (_, cell) => cell);
const GLYPH_LABEL: Record<Phase, string> = {
  conflict: "Merge conflict",
  merged: "Merged",
  merging: "Merging",
  ready: "Ready to merge",
};

function PhaseGlyph({
  phase,
  tone,
  reduceMotion,
}: {
  phase: Phase;
  tone?: string;
  reduceMotion: boolean;
}) {
  const lit = GLYPHS[phase];
  const pulsing = phase === "merging" && !reduceMotion;
  return (
    <span
      aria-label={GLYPH_LABEL[phase]}
      className="grid grid-cols-5 gap-[2px]"
      role="img"
      title={GLYPH_LABEL[phase]}
    >
      {GLYPH_CELLS.map((cell) => {
        const on = lit.includes(cell);
        const row = Math.floor(cell / 5);
        return (
          <motion.span
            animate={
              on && pulsing
                ? { opacity: [0.35, 1, 0.35] }
                : { opacity: on ? 1 : 0.1, scale: on ? 1 : 0.85 }
            }
            className="size-[3.5px] rounded-[1px] transition-colors duration-300"
            key={cell}
            style={{ background: on ? (tone ?? "currentColor") : "currentColor" }}
            transition={
              on && pulsing
                ? {
                    delay: (4 - row) * 0.1,
                    duration: 1,
                    ease: "easeInOut",
                    repeat: Number.POSITIVE_INFINITY,
                  }
                : reduceMotion
                  ? instant
                  : { duration: 0.25, ease }
            }
          />
        );
      })}
    </span>
  );
}

type Pt = { x: number; y: number; nx: number; ny: number; s: number };

type Lane = {
  y: number;
  forkX: number;
  tipX: number;
  mergeX: number;
  rail: Pt[];
  curve: Pt[];
  zip: Pt[];
  zipLength: number;
  startX: number;
  commitX: number[];
  commitS: number[];
  curveStart: number;
  stop: number;
};

type Geometry = {
  width: number;
  height: number;
  main: Pt[];
  baseX: number[];
  lanes: Lane[];
  texture: { x: number; y: number }[];
};

function cubic(a: number, b: number, c: number, d: number, t: number) {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
}

function bezier(
  from: [number, number],
  c1: [number, number],
  c2: [number, number],
  to: [number, number],
  steps = 120,
) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return { x: cubic(from[0], c1[0], c2[0], to[0], t), y: cubic(from[1], c1[1], c2[1], to[1], t) };
  });
}

function line(from: number, to: number, y: number) {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / 2));
  return Array.from({ length: steps + 1 }, (_, i) => ({ x: from + ((to - from) * i) / steps, y }));
}

function resample(dense: { x: number; y: number }[], spacing: number) {
  const out: Pt[] = [];
  let travelled = 0;
  let next = 0;
  for (let i = 0; i < dense.length; i++) {
    if (i > 0) travelled += Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y);
    if (travelled >= next || i === dense.length - 1) {
      const a = dense[Math.max(0, i - 1)];
      const b = dense[Math.min(dense.length - 1, i + 1)];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      out.push({
        nx: -(b.y - a.y) / len,
        ny: (b.x - a.x) / len,
        s: travelled,
        x: dense[i].x,
        y: dense[i].y,
      });
      next += spacing;
    }
  }
  const length = travelled || 1;
  for (const point of out) point.s /= length;
  return { length, points: out };
}

function sceneGeometry(width: number, sizes: number[], behind: number): Geometry {
  const count = sizes.length;
  const height = sceneHeight(count);
  const lanes = sizes.map((commits, index): Lane => {
    const y = MAIN_Y + LANE_GAP * (index + 1);
    const forkX = 26 + index * 30;
    const mergeX = Math.round(width * (0.5 + (0.42 * (index + 1)) / count));
    const tipX = Math.round(mergeX - Math.max(56, width * 0.17));
    const firstX = forkX + 40;
    const commitX = Array.from({ length: commits }, (_, k) =>
      commits <= 1 ? tipX : firstX + ((tipX - firstX) * k) / (commits - 1),
    );
    const startX = commitX[0] ?? tipX;
    const laneStart = forkX + 26 + (y - MAIN_Y) * 0.1;
    const fork = bezier([forkX, MAIN_Y], [forkX + 16, MAIN_Y], [forkX + 8, y], [laneStart, y], 60);
    const rail = resample([...fork, ...line(laneStart, tipX, y)], RAIL_GAP).points;
    const span = mergeX - tipX;
    const curveDense = bezier(
      [tipX, y],
      [tipX + span * 0.55, y],
      [mergeX - span * 0.55, MAIN_Y],
      [mergeX, MAIN_Y],
    );
    const curve = resample(curveDense, RAIL_GAP).points;
    const zip = resample([...line(startX, tipX, y), ...curveDense], 1);
    const curveStart = (tipX - startX) / zip.length;
    return {
      commitS: commitX.map((x) => (x - startX) / zip.length),
      commitX,
      curve,
      curveStart,
      forkX,
      mergeX,
      rail,
      startX,
      stop: curveStart + (1 - curveStart) * STOP_ON_CURVE,
      tipX,
      y,
      zip: zip.points,
      zipLength: zip.length,
    };
  });

  const firstMerge = lanes[0]?.mergeX ?? width - 40;
  const lastFork = lanes[count - 1]?.forkX ?? 26;
  const texture: { x: number; y: number }[] = [];
  for (let c = 0; c * PITCH < width; c++) {
    for (let r = 0; r * PITCH < height; r++) {
      const h = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453;
      if (h - Math.floor(h) > 0.988) texture.push({ x: c * PITCH, y: r * PITCH });
    }
  }

  return {
    baseX: Array.from(
      { length: behind },
      (_, i) => lastFork + 24 + ((firstMerge - 40 - lastFork - 24) * (i + 1)) / (behind + 1),
    ),
    height,
    lanes,
    main: resample(line(12, width - 12, MAIN_Y), RAIL_GAP).points,
    texture,
    width,
  };
}

function pointAt(points: Pt[], s: number): Pt {
  if (points.length === 0) return { nx: 0, ny: -1, s: 0, x: 0, y: 0 };
  let lo = 0;
  let hi = points.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid].s < s) lo = mid + 1;
    else hi = mid;
  }
  return points[lo];
}

const probe =
  typeof document === "undefined"
    ? null
    : document.createElement("canvas").getContext("2d", { willReadFrequently: true });

function parseColor(color: string) {
  if (!probe) return [128, 128, 128];
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

function hexToRgb(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function mix(a: number[], b: number[], t: number) {
  const k = Math.min(1, Math.max(0, t));
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)} ${Math.round(a[1] + (b[1] - a[1]) * k)} ${Math.round(a[2] + (b[2] - a[2]) * k)})`;
}

function solid(color: number[]) {
  return `rgb(${color[0]} ${color[1]} ${color[2]})`;
}

function MergeScene({
  branches,
  behind,
  target,
  shas,
  progress,
  tangle,
  phase,
  conflictAt,
  stops,
  reduceMotion,
}: {
  branches: MergeBranch[];
  behind: number;
  target: string;
  shas: string[];
  progress: MotionValue<number>;
  tangle: MotionValue<number>;
  phase: Phase;
  conflictAt: number;
  stops: { current: number[] };
  reduceMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const state = useRef({ conflictAt, phase });
  state.current = { conflictAt, phase };
  const [geometry, setGeometry] = useState<Geometry | null>(null);
  const [merged, setMerged] = useState(0);
  const sizes = branches.map((branch) => branch.commits.length);
  const sizeKey = sizes.join(",");
  const height = sceneHeight(branches.length);

  useMotionValueEvent(progress, "change", (value) => {
    setMerged(Math.floor(value + 1e-4));
  });

  // biome-ignore lint/correctness/useExhaustiveDependencies: the size key stands in for the branch sizes.
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let geo: Geometry | null = null;
    let frame = 0;
    let visible = true;
    let tick = 0;
    let neutral = parseColor(getComputedStyle(canvas).color);
    const tones = sizes.map((_, index) => hexToRgb(toneOf(index)));
    const green = hexToRgb(MERGED);
    const red = hexToRgb(CONFLICT);
    const passedAt = sizes.map((commits) =>
      Array.from({ length: commits }, () => null as number | null),
    );
    const mergedAt = sizes.map(() => null as number | null);

    const resize = () => {
      const width = canvas.parentElement?.clientWidth ?? 420;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const sceneH = sceneHeight(sizes.length);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(sceneH * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${sceneH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      geo = sceneGeometry(width, sizes, behind);
      stops.current = geo.lanes.map((lane) => lane.stop);
      setGeometry(geo);
    };

    const dot = (x: number, y: number, alpha: number) => {
      if (alpha <= 0.01) return;
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.fillRect(Math.round(x / PITCH) * PITCH, Math.round(y / PITCH) * PITCH, CELL, CELL);
    };

    const blob = (x: number, y: number, radius: number, alpha: number) => {
      const reach = Math.ceil(radius);
      for (let dx = -reach; dx <= reach; dx++) {
        for (let dy = -reach; dy <= reach; dy++) {
          const d = Math.hypot(dx, dy);
          if (d <= radius + 0.25)
            dot(x + dx * PITCH, y + dy * PITCH, alpha * (d > radius - 0.6 ? 0.7 : 1));
        }
      }
    };

    const ring = (x: number, y: number, radius: number, alpha: number) => {
      const count = Math.max(8, Math.round((Math.PI * 2 * radius) / (PITCH * 1.4)));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        dot(x + Math.cos(a) * radius, y + Math.sin(a) * radius, alpha);
      }
    };

    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (!visible || !geo) return;
      if (++tick % 30 === 0) neutral = parseColor(getComputedStyle(canvas).color);

      const g = geo;
      const time = now / 1000;
      const p = progress.get();
      const knot = tangle.get();
      const wobble = reduceMotion ? 0 : 1;
      const { conflictAt: stuck, phase: currentPhase } = state.current;
      ctx.clearRect(0, 0, g.width, g.height);

      ctx.fillStyle = solid(neutral);
      for (const point of g.texture) dot(point.x, point.y, 0.05);

      const lanes = g.lanes.map((_, index) => {
        const head = Math.min(1, Math.max(0, p - index));
        if (head >= 0.999) mergedAt[index] ??= now;
        else mergedAt[index] = null;
        const at = mergedAt[index];
        const since = at === null ? -1 : (now - at) / 1000;
        const tangled = index === stuck ? knot : 0;
        return { head, since, tangled };
      });

      for (const point of g.main) {
        let near = 0;
        let tint = 0;
        let tintTone = green;
        for (let index = 0; index < g.lanes.length; index++) {
          const lane = g.lanes[index];
          const { since, tangled } = lanes[index];
          if (tangled > 0.02) {
            near = Math.max(near, tangled * Math.max(0, 1 - Math.abs(point.x - lane.mergeX) / 80));
          }
          if (since >= 0 && point.x > lane.mergeX + 2) {
            const wave = Math.max(0, 1 - Math.abs(point.x - lane.mergeX - since * 260) / 40);
            const k = Math.min(1, since * 1.4) * 0.45 + wave * 0.5;
            if (k > tint) {
              tint = k;
              tintTone = wave > 0.2 ? tones[index] : green;
            }
          }
        }
        const shift = near * 3.2 * wobble * Math.sin(point.x * 0.32 + time * 9);
        ctx.fillStyle =
          near > 0.02
            ? mix(neutral, red, near * 1.4)
            : tint > 0
              ? mix(neutral, tintTone, tint * 1.4)
              : solid(neutral);
        dot(point.x, point.y + shift, 0.3 + near * 0.45 + tint * 0.55);
      }

      ctx.fillStyle = solid(neutral);
      for (const x of g.baseX) {
        blob(x, MAIN_Y, 1.2, 0.9);
        ring(x, MAIN_Y, 7, 0.1);
      }

      g.lanes.forEach((lane, index) => {
        const { head, since, tangled } = lanes[index];
        const tone = tones[index];
        const done = currentPhase === "merged" || since >= 0;
        const fade = since >= 0 ? Math.max(0.3, 1 - Math.max(0, since - 0.5) * 0.9) : 1;
        const queued = p < index - 0.001 && currentPhase !== "ready";

        ctx.fillStyle = solid(neutral);
        blob(lane.forkX, MAIN_Y, 1.2, 0.9);

        for (const point of lane.rail) {
          const s = (point.x - lane.startX) / lane.zipLength;
          const zipped = point.y > lane.y - 1 && s <= head && head > 0;
          const near = Math.max(0, 1 - Math.abs(point.x - lane.tipX) / 70) * tangled;
          const shift = near * 2.6 * wobble * Math.sin(point.x * 0.4 + time * 10);
          ctx.fillStyle =
            near > 0.02 ? mix(tone, red, near * 1.3) : zipped ? solid(green) : solid(tone);
          dot(point.x, point.y + shift, (zipped ? 0.8 : queued ? 0.32 : 0.5) * fade);
        }

        const onCurve =
          head <= lane.curveStart ? 0 : (head - lane.curveStart) / (1 - lane.curveStart);
        for (let i = 0; i < lane.curve.length; i++) {
          const point = lane.curve[i];
          const reached = point.s <= onCurve && head > lane.curveStart;
          const near = tangled * Math.max(0, 1 - Math.abs(point.s - onCurve) / 0.55);
          const shift =
            near * 5 * wobble * Math.sin(i * 1.15 + time * 11) * Math.sin(point.s * Math.PI);
          const x = point.x + point.nx * shift;
          const y = point.y + point.ny * shift;
          if (near > 0.02) {
            ctx.fillStyle = mix(reached ? green : neutral, red, near * 1.5);
            dot(x, y, reached ? 0.85 : 0.25 + near * 0.5);
          } else if (reached) {
            ctx.fillStyle = solid(green);
            dot(x, y, 0.85 * Math.max(0.5, fade));
          } else if (i % 2 === 0) {
            ctx.fillStyle = solid(tone);
            dot(x, y, queued ? 0.1 : 0.18);
          }
        }

        let carried = 0;
        for (let k = 0; k < lane.commitX.length; k++) {
          const passed = head >= lane.commitS[k] - 1e-4 && head > 0;
          if (passed) {
            carried++;
            passedAt[index][k] ??= now;
          } else passedAt[index][k] = null;
          const at = passedAt[index][k];
          const age = at === null ? -1 : (now - at) / 1000;
          const x = lane.commitX[k];
          const near = Math.max(0, 1 - Math.abs(x - lane.tipX) / 70) * tangled;
          ctx.fillStyle =
            near > 0.02
              ? mix(tone, red, near)
              : mix(tone, green, age < 0 ? 0 : Math.min(1, age / 0.3));
          blob(x, lane.y, 1.2, (queued ? 0.6 : 1) * (done ? Math.max(0.5, fade) : 1));
          ring(x, lane.y, 7, 0.1 * fade);
          if (age >= 0 && age < 0.7 && !reduceMotion) {
            ctx.fillStyle = solid(green);
            ring(x, lane.y, 5 + age * 18, (1 - age / 0.7) * 0.7);
          }
        }

        if (since >= 0) {
          ctx.fillStyle = solid(green);
          blob(lane.mergeX, MAIN_Y, 2, 1);
          if (since < 0.9 && !reduceMotion) {
            ring(lane.mergeX, MAIN_Y, 7 + since * 26, (1 - since / 0.9) * 0.8);
            ring(lane.mergeX, MAIN_Y, 4 + since * 14, (1 - since / 0.9) * 0.5);
          }
        } else {
          const approach = Math.max(0, 1 - Math.abs(1 - head) / 0.2);
          ctx.fillStyle = mix(tone, green, approach);
          ring(lane.mergeX, MAIN_Y, 6, (queued ? 0.18 : 0.3) + approach * 0.5);
        }

        if (head > 0.001 && head < 0.999) {
          const conflicted = tangled > 0.05;
          const pulse = conflicted ? 0.65 + 0.35 * Math.sin(time * 8) : 1;
          for (let j = 1; j <= carried; j++) {
            const point = pointAt(lane.zip, Math.max(0, head - (8 + j * 9) / lane.zipLength));
            const jitter = conflicted ? tangled * wobble * 1.6 * Math.sin(time * 14 + j * 2.1) : 0;
            const bob = wobble * 0.8 * Math.sin(time * 6 - j * 0.9);
            ctx.fillStyle = conflicted ? mix(green, red, tangled) : solid(green);
            blob(
              point.x + point.nx * (bob + jitter),
              point.y + point.ny * (bob + jitter),
              0.8,
              0.75,
            );
          }
          for (let t = 7; t >= 0; t--) {
            const point = pointAt(lane.zip, Math.max(0, head - (t * 4) / lane.zipLength));
            ctx.fillStyle = conflicted ? solid(red) : solid(green);
            if (t === 0) blob(point.x, point.y, 1.6, pulse);
            else dot(point.x, point.y, (1 - t / 8) * 0.6 * pulse);
          }
        }
      });

      ctx.globalAlpha = 1;
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    if (canvas.parentElement) resizeObserver.observe(canvas.parentElement);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
    });
    intersection.observe(canvas);
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
    };
  }, [sizeKey, behind, progress, tangle, reduceMotion, stops]);

  return (
    <div className="relative border-border/60 border-t" style={{ minHeight: height }}>
      <canvas className="block text-foreground" ref={canvasRef} />
      {geometry ? (
        <>
          <span
            className="pointer-events-none absolute font-mono text-[10.5px] text-muted-foreground"
            style={{ left: 12, top: MAIN_Y - 24 }}
          >
            {target}
          </span>
          {geometry.lanes.map((lane, index) => (
            <span
              className="pointer-events-none absolute max-w-[40%] truncate font-mono text-[10px] transition-opacity duration-500"
              key={branches[index].name}
              style={{
                color: toneOf(index),
                left: lane.forkX + 34,
                opacity: index < merged || phase === "merged" ? 0.45 : 0.9,
                top: lane.y + 7,
              }}
            >
              {branches[index].name}
            </span>
          ))}
          <AnimatePresence>
            {geometry.lanes.map((lane, index) =>
              index < merged || phase === "merged" ? (
                <motion.span
                  animate={{ filter: "blur(0px)", opacity: 1, y: 0 }}
                  className="pointer-events-none absolute -translate-x-1/2 font-mono text-[10px]"
                  exit={{ filter: "blur(2px)", opacity: 0 }}
                  initial={{ filter: "blur(2px)", opacity: 0, y: 4 }}
                  key={shas[index]}
                  style={{ color: MERGED, left: lane.mergeX, top: MAIN_Y - 24 }}
                  transition={reduceMotion ? instant : { delay: 0.15, duration: 0.3, ease }}
                >
                  {shas[index]}
                </motion.span>
              ) : null,
            )}
          </AnimatePresence>
        </>
      ) : null}
    </div>
  );
}
