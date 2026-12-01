"use client";

import { AnimatePresence, motion, useAnimate, useReducedMotion } from "motion/react";
import { IconBoltFillDuo18, IconXmarkFillDuo18 } from "nucleo-ui-essential-fill-duo-18";
import { type ComponentType, type SVGProps, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type DeploymentStage = {
  id: string;
  label: string;
  logs?: string[];
  estimate?: number;
  color?: string;
  icon?: StageIconComponent;
};

export type StageIconComponent = ComponentType<
  SVGProps<SVGSVGElement> & { size?: number | string }
>;

export type DeploymentStatus = "running" | "error" | "ready";

export type DeploymentProcessProps = {
  stages: DeploymentStage[];
  activeIndex: number;
  status?: DeploymentStatus;
  log?: string;
  className?: string;
};

type Timing = { start?: number; end?: number };
type StageState = "done" | "active" | "failed" | "pending";
type StageView = {
  stage: DeploymentStage;
  index: number;
  accent: string;
  timing: Timing;
  state: StageState;
};
type Caption = { clock: string; text: string; tone: "muted" | "error" | "ready"; key: string };
type LayoutProps = {
  items: StageView[];
  current: StageView;
  ready: boolean;
  now: number;
  totalMs?: number;
  reduceMotion: boolean;
  caption: Caption;
};

const DEFAULT_COLORS = ["#38bdf8", "#a78bfa", "#f472b6", "#fbbf24", "#34d399", "#fb7185"];

const deckSpring = { type: "spring", stiffness: 280, damping: 30, mass: 0.9 } as const;
const instant = { duration: 0 } as const;

export function DeploymentProcess({
  stages,
  activeIndex,
  status = "running",
  log,
  className,
}: DeploymentProcessProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const [timings, setTimings] = useState<Timing[]>([]);
  const ready = status === "ready";
  const active = Math.min(Math.max(activeIndex, 0), stages.length - 1);

  useEffect(() => {
    const now = Date.now();
    setTimings((prev) =>
      stages.map((_, i) => {
        const timing = { ...prev[i] };
        const done = ready || i < active;
        const stopped = done || (i === active && status === "error");
        if (done || i === active) timing.start ??= now;
        if (stopped) timing.end ??= now;
        return timing;
      }),
    );
  }, [stages, active, status, ready]);

  const now = useNow(status === "running");

  const items: StageView[] = stages.map((stage, index) => ({
    stage,
    index,
    accent: stage.color ?? DEFAULT_COLORS[index % DEFAULT_COLORS.length],
    timing: timings[index] ?? {},
    state:
      ready || index < active
        ? "done"
        : index === active
          ? status === "error"
            ? "failed"
            : "active"
          : "pending",
  }));
  const current = items[active];
  const first = timings[0]?.start;
  const last = timings[stages.length - 1]?.end;
  const totalMs = first !== undefined && last !== undefined ? last - first : undefined;

  const caption: Caption = ready
    ? {
        clock: formatClock(first),
        text: `Ready${totalMs !== undefined ? ` in ${formatDuration(totalMs)}` : ""}`,
        tone: "ready",
        key: "ready",
      }
    : status === "error"
      ? {
          clock: formatClock(current.timing.start),
          text: `${current.stage.label} failed${
            current.timing.start !== undefined && current.timing.end !== undefined
              ? ` after ${formatDuration(current.timing.end - current.timing.start)}`
              : ""
          }`,
          tone: "error",
          key: "error",
        }
      : (() => {
          const text = log ?? cycledLog(current.stage, current.timing.start, now);
          return {
            clock: formatClock(current.timing.start),
            text,
            tone: "muted",
            key: `${active}:${text}`,
          };
        })();

  const layout: LayoutProps = { items, current, ready, now, totalMs, reduceMotion, caption };

  return (
    <div className={cn("w-full", className)}>
      <DeckLayout {...layout} />
      <p aria-live="polite" className="sr-only">
        {ready
          ? "Deployment ready"
          : status === "error"
            ? `${current.stage.label} failed`
            : `${current.stage.label} in progress`}
      </p>
    </div>
  );
}

const CARD_H = 134;
const PEEK_TOP = 30;
const PEEK_BOTTOM = 9;
const MAX_DEPTH = 3;

const cardSpring = { type: "spring", stiffness: 240, damping: 24, mass: 1 } as const;
const settleSpring = { type: "spring", stiffness: 260, damping: 17, mass: 0.9 } as const;
const easeOut = [0.22, 1, 0.36, 1] as const;

function DeckLayout({ items, current, ready, now, totalMs, reduceMotion, caption }: LayoutProps) {
  const focus = ready ? items.length : current.index;
  const top = PEEK_TOP * Math.min(MAX_DEPTH, focus);
  const height = top + CARD_H + PEEK_BOTTOM * MAX_DEPTH;

  return (
    <motion.div
      animate={{ height }}
      className="relative w-full"
      initial={false}
      transition={reduceMotion ? instant : deckSpring}
    >
      <ol aria-label="Deployment progress">
        {items.map((item) => (
          <DeckCard
            caption={caption}
            depth={item.index - focus}
            item={item}
            key={item.stage.id}
            now={now}
            reduceMotion={reduceMotion}
            top={top}
          />
        ))}
      </ol>

      <AnimatePresence>
        {ready ? (
          <motion.div
            animate={{ y: top, opacity: 1, scale: 1, rotateX: 0 }}
            className="absolute inset-x-0 top-0 z-20 overflow-hidden rounded-xl border border-border bg-background shadow-black/10 shadow-lg"
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            initial={reduceMotion ? false : { y: top + 56, opacity: 0, scale: 0.94, rotateX: -16 }}
            style={{ height: CARD_H, originY: 1, transformPerspective: 900 }}
            transition={reduceMotion ? instant : { ...settleSpring, delay: 0.12 }}
          >
            <div className="flex items-center gap-2.5 px-3.5" style={{ height: PEEK_TOP }}>
              <DeployedBadge
                colors={items.map((item) => item.accent)}
                reduceMotion={reduceMotion}
              />
              <motion.span
                animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                className="font-medium text-foreground text-sm"
                initial={reduceMotion ? false : { opacity: 0, x: -6, filter: "blur(4px)" }}
                transition={{ duration: 0.4, delay: BADGE_DELAY + 0.22, ease: easeOut }}
              >
                Deployed
              </motion.span>
              {totalMs !== undefined ? (
                <span className="ml-auto font-mono text-muted-foreground text-xs tabular-nums">
                  {formatDuration(totalMs)}
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-1.5 px-3.5 pt-2">
              {items.map((item, i) => (
                <motion.span
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  className="flex items-center gap-1.5 rounded-md border border-border/70 px-2 py-1 text-xs"
                  initial={reduceMotion ? false : { opacity: 0, y: 8, filter: "blur(4px)" }}
                  key={item.stage.id}
                  transition={{ duration: 0.35, delay: 0.3 + i * 0.05, ease: easeOut }}
                >
                  <span className="text-muted-foreground">{item.stage.label}</span>
                  <StageDuration item={item} />
                </motion.span>
              ))}
            </div>
            <CaptionLine
              caption={caption}
              className="absolute inset-x-3.5 bottom-3.5"
              reduceMotion={reduceMotion}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );
}

const BADGE_DELAY = 0.38;
const SPARKS = Array.from({ length: 10 }, (_, i) => {
  const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
  const distance = i % 2 === 0 ? 13 : 10;
  return {
    id: `spark-${i}`,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance,
    delay: 0.1 + (i % 3) * 0.02,
  };
});

function DeployedBadge({ colors, reduceMotion }: { colors: string[]; reduceMotion: boolean }) {
  return (
    <span aria-hidden="true" className="relative grid size-[18px] shrink-0 place-items-center">
      {reduceMotion
        ? null
        : SPARKS.map((spark, i) => (
            <motion.span
              animate={{ x: spark.x, y: spark.y, opacity: [0, 1, 0], scale: [0.4, 1, 0.5] }}
              className="absolute size-[3px] rounded-[0.5px]"
              initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
              key={spark.id}
              style={{ backgroundColor: colors[i % colors.length] }}
              transition={{ duration: 0.75, delay: BADGE_DELAY + spark.delay, ease: easeOut }}
            />
          ))}
      {reduceMotion ? null : (
        <motion.span
          animate={{ scale: [1, 1.7], opacity: [0.45, 0] }}
          className="absolute inset-0 rounded-full border border-foreground"
          initial={{ scale: 1, opacity: 0 }}
          transition={{ duration: 0.75, delay: BADGE_DELAY + 0.08, ease: "easeOut" }}
        />
      )}
      <motion.span
        animate={{ scale: 1 }}
        className="absolute inset-0 rounded-full bg-foreground"
        initial={reduceMotion ? false : { scale: 0 }}
        transition={{ type: "spring", stiffness: 520, damping: 14, delay: BADGE_DELAY }}
      />
      <svg className="relative size-[11px] text-background" fill="none" viewBox="0 0 16 16">
        <motion.path
          animate={{ pathLength: 1 }}
          d="M3.5 8.5l3 3 6-7"
          initial={reduceMotion ? false : { pathLength: 0 }}
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2.25"
          transition={{ duration: 0.35, delay: BADGE_DELAY + 0.16, ease: easeOut }}
        />
      </svg>
    </span>
  );
}

function DeckCard({
  item,
  depth,
  top,
  now,
  caption,
  reduceMotion,
}: {
  item: StageView;
  depth: number;
  top: number;
  now: number;
  caption: Caption;
  reduceMotion: boolean;
}) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const prevDepth = useRef(depth);
  const front = depth === 0;
  const failed = item.state === "failed";

  useEffect(() => {
    const prev = prevDepth.current;
    prevDepth.current = depth;
    if (reduceMotion || prev === depth || !scope.current) return;
    if (prev === 0 && depth < 0) {
      animate(
        scope.current,
        { y: [0, -14, 0], scale: [1, 1.03, 1], rotateX: [0, 14, 0] },
        { duration: 0.7, times: [0, 0.32, 1], ease: easeOut },
      );
    } else if (prev > 0 && depth === 0) {
      animate(scope.current, { rotateX: [-18, 0], scale: [0.95, 1] }, settleSpring);
    }
  }, [depth, reduceMotion, animate, scope]);

  const clamped = Math.max(-MAX_DEPTH, Math.min(MAX_DEPTH, depth));
  const slot =
    depth < 0
      ? {
          y: top + clamped * PEEK_TOP,
          scale: 1 + clamped * 0.035,
          opacity: depth < -MAX_DEPTH ? 0 : 1,
        }
      : {
          y: top + clamped * PEEK_BOTTOM,
          scale: 1 - clamped * 0.04,
          opacity: depth > MAX_DEPTH ? 0 : 1 - clamped * 0.12,
        };
  const delay = depth === 0 ? 0.06 : depth > 0 ? 0.06 + depth * 0.05 : (-depth - 1) * 0.04;

  return (
    <motion.li
      animate={slot}
      className="absolute inset-x-0 top-0"
      initial={false}
      style={{
        height: CARD_H,
        zIndex: 20 - Math.abs(clamped),
        originY: depth < 0 ? 0 : 1,
        perspective: 900,
      }}
      transition={reduceMotion ? instant : { ...cardSpring, delay }}
    >
      <div
        className={cn(
          "relative h-full overflow-hidden rounded-xl border bg-background transition-[box-shadow,border-color] duration-500",
          failed ? "border-destructive/40" : "border-border",
          front ? "shadow-black/10 shadow-lg" : "shadow-sm",
        )}
        ref={scope}
        style={{ transformOrigin: depth < 0 ? "50% 0%" : "50% 100%" }}
      >
        {item.state === "done" ? (
          <DoneSweep accent={item.accent} reduceMotion={reduceMotion} sweepKey="done" />
        ) : null}

        <div
          className={cn(
            "relative flex items-center gap-2.5 px-3.5 transition-opacity duration-300",
            !front && "opacity-70",
          )}
          style={{ height: PEEK_TOP }}
        >
          <StageIcon item={item} />
          <StageLabel item={item} />
          <span className="relative ml-auto">
            <AnimatePresence initial={false} mode="popLayout">
              {front ? (
                <motion.span
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  className="block"
                  exit={{ opacity: 0, filter: "blur(3px)", transition: { duration: 0.12 } }}
                  initial={{ opacity: 0, filter: "blur(3px)" }}
                  key="timer"
                  transition={{ duration: 0.25, delay: 0.15 }}
                >
                  <StageTimer item={item} now={now} />
                </motion.span>
              ) : item.state === "done" ? (
                <motion.span
                  animate={{ opacity: 1, filter: "blur(0px)" }}
                  className="block"
                  initial={{ opacity: 0, filter: "blur(3px)" }}
                  key="duration"
                  transition={{ duration: 0.3, delay: 0.2 }}
                >
                  <StageDuration item={item} />
                </motion.span>
              ) : null}
            </AnimatePresence>
          </span>
        </div>

        <AnimatePresence initial={false}>
          {front ? (
            <motion.div
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              className="px-3.5 pt-1"
              exit={{
                opacity: 0,
                y: -6,
                filter: "blur(4px)",
                transition: { duration: 0.16, ease: "easeIn" },
              }}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, filter: "blur(6px)" }}
              transition={{ duration: 0.4, delay: reduceMotion ? 0 : 0.2, ease: easeOut }}
            >
              <LiveTrack
                className="h-[56px] rounded-[10px] border border-border/60 bg-muted/30"
                item={item}
                reduceMotion={reduceMotion}
              />
              <CaptionLine caption={caption} className="mt-3" reduceMotion={reduceMotion} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.li>
  );
}

function StageLabel({ item }: { item: StageView }) {
  return (
    <span
      className={cn(
        "truncate text-sm transition-colors duration-300",
        item.state === "failed"
          ? "text-destructive"
          : item.state === "active"
            ? "font-medium text-foreground"
            : item.state === "done"
              ? "text-foreground/80"
              : "text-muted-foreground",
      )}
    >
      {item.stage.label}
      <span className="sr-only"> ({item.state === "active" ? "in progress" : item.state})</span>
    </span>
  );
}

function StageIcon({ item }: { item: StageView }) {
  const Icon = item.stage.icon ?? IconBoltFillDuo18;
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-4 shrink-0 place-items-center transition-colors duration-300",
        item.state === "failed"
          ? "text-destructive"
          : item.state === "pending"
            ? "text-muted-foreground/60"
            : "text-foreground",
      )}
    >
      <Icon size={15} />
    </span>
  );
}

function StageTimer({ item, now }: { item: StageView; now: number }) {
  const start = item.timing.start;
  if (start === undefined) return null;
  const failed = item.state === "failed";
  return (
    <span className="flex items-center gap-2 font-mono text-sm tabular-nums">
      <span className={failed ? "text-destructive" : "text-foreground"}>
        {formatDuration((item.timing.end ?? Math.max(now, start)) - start, true)}
      </span>
      {failed ? (
        <IconXmarkFillDuo18 aria-hidden="true" className="text-destructive" size={14} />
      ) : (
        <svg
          aria-hidden="true"
          className="size-3.5 animate-spin"
          fill="none"
          style={{ color: item.accent }}
          viewBox="0 0 16 16"
        >
          <circle cx="8" cy="8" opacity="0.2" r="6" stroke="currentColor" strokeWidth="1.75" />
          <path
            d="M14 8a6 6 0 0 0-6-6"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.75"
          />
        </svg>
      )}
    </span>
  );
}

function StageDuration({ item }: { item: StageView }) {
  const { start, end } = item.timing;
  if (start === undefined || end === undefined) return null;
  return (
    <span className="font-mono text-muted-foreground text-xs tabular-nums">
      {formatDuration(end - start)}
    </span>
  );
}

function CaptionLine({
  caption,
  className,
  reduceMotion,
}: {
  caption: Caption;
  className?: string;
  reduceMotion: boolean;
}) {
  return (
    <div className={cn("flex min-w-0 items-center gap-3 font-mono text-xs", className)}>
      <span className="shrink-0 text-foreground tabular-nums">{caption.clock}</span>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            className={cn(
              "block truncate",
              caption.tone === "error"
                ? "text-destructive"
                : caption.tone === "ready"
                  ? "text-foreground"
                  : "text-muted-foreground",
            )}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10, filter: "blur(3px)" }}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, filter: "blur(3px)" }}
            key={caption.key}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          >
            {caption.text}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}

function LiveTrack({
  item,
  className,
  reduceMotion,
}: {
  item: StageView;
  className?: string;
  reduceMotion: boolean;
}) {
  return (
    <div className={cn("relative overflow-hidden", className)}>
      {item.timing.start !== undefined ? (
        <MatrixField
          accent={item.accent}
          estimate={item.stage.estimate ?? 8000}
          failed={item.state === "failed"}
          reduceMotion={reduceMotion}
          startedAt={item.timing.start}
          stoppedAt={item.timing.end}
        />
      ) : null}
    </div>
  );
}

function DoneSweep({
  accent,
  reduceMotion,
  sweepKey,
  delay = 0,
}: {
  accent: string;
  reduceMotion: boolean;
  sweepKey: string;
  delay?: number;
}) {
  if (reduceMotion) return null;
  return (
    <motion.span
      animate={{ x: "120%" }}
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 left-0 w-full"
      initial={{ x: "-120%" }}
      key={sweepKey}
      style={{
        background: `linear-gradient(90deg, transparent, color-mix(in oklab, ${accent} 30%, transparent), transparent)`,
      }}
      transition={{ duration: 0.8, delay, ease: [0.4, 0, 0.2, 1] }}
    />
  );
}

const PITCH = 3;
const CELL = 2;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const LEVELS = 10;

function MatrixField({
  accent,
  startedAt,
  stoppedAt,
  estimate,
  failed,
  reduceMotion,
}: {
  accent: string;
  startedAt: number;
  stoppedAt?: number;
  estimate: number;
  failed: boolean;
  reduceMotion: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let color = "";
    let accentColor = "";
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      canvas.style.color = accent;
      accentColor = getComputedStyle(canvas).color;
      color = wrapper ? getComputedStyle(wrapper).color : accentColor;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const lit: number[][] = Array.from({ length: LEVELS }, () => []);
    const dim: number[][] = Array.from({ length: LEVELS }, () => []);
    let frame = 0;
    let lastDraw = 0;

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (reduceMotion && time - lastDraw < 250) return;
      lastDraw = time;

      const now = stoppedAt ?? Date.now();
      const elapsed = Math.max(0, now - startedAt) / 1000;
      const t = reduceMotion ? 0 : elapsed;
      const glitchT = Date.now() / 1000;
      const cols = Math.floor(width / PITCH);
      const rows = Math.floor(height / PITCH);
      if (cols <= 0 || rows <= 0) return;

      const progress = 0.94 * (1 - Math.exp(-elapsed / (estimate / 1000 / 1.6)));
      const front = progress * cols;
      const ignite = reduceMotion ? -1 : (elapsed / 0.55) * cols;
      const offsetY = (height - rows * PITCH + (PITCH - CELL)) / 2;

      for (const bucket of lit) bucket.length = 0;
      for (const bucket of dim) bucket.length = 0;

      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const flow = Math.sin(c * 0.22 - t * 5 + Math.sin(r * 0.9 + t * 1.3) * 1.4) * 0.5 + 0.5;
          const threshold = BAYER[(r % 4) * 4 + (c % 4)];
          let a: number;
          let isLit = c < front;

          if (isLit) {
            a = flow > threshold ? 0.72 : 0.2;
            const head = front - c;
            if (head < 6) a = Math.max(a, 1 - head / 6);
          } else {
            a = 0.07;
            if (hash(c, r, Math.floor(t * 7)) > 0.985) a = 0.45;
          }

          if (ignite >= 0 && ignite < cols + 8) {
            const spark = 1 - Math.abs(c - ignite) / 5;
            if (spark > a) {
              a = spark;
              isLit = true;
            }
          }

          if (failed) {
            const band = hash(0, r, Math.floor(glitchT * 12)) > 0.8 ? 4 : 0;
            a = hash(c + band, r, Math.floor(glitchT * 10)) > 0.55 ? a * 1.4 : a * 0.35;
          }

          const level = Math.min(LEVELS - 1, Math.round(a * (LEVELS - 1)));
          if (level > 0) (isLit ? lit : dim)[level].push(c, r);
        }
      }

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "source-over";
      fillBuckets(ctx, lit, failed ? color : accentColor, offsetY);

      if (!failed && !reduceMotion && front > 4) {
        ctx.globalCompositeOperation = "source-atop";
        const span = front * PITCH;
        const x = ((t * 0.7) % 1.5) * (span + 160) - 80;
        const shimmer = ctx.createLinearGradient(x - 60, 0, x + 60, 0);
        shimmer.addColorStop(0, "rgba(255,255,255,0)");
        shimmer.addColorStop(0.5, "rgba(255,255,255,0.6)");
        shimmer.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = shimmer;
        ctx.fillRect(0, 0, span, height);
        ctx.globalCompositeOperation = "source-over";
      }

      fillBuckets(ctx, dim, color, offsetY);
      wrapper?.style.setProperty("--front", `${front * PITCH}px`);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [accent, startedAt, stoppedAt, estimate, failed, reduceMotion]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-[3px] overflow-hidden rounded-[6px]",
        "[mask-image:linear-gradient(to_right,black_calc(100%-24px),transparent)]",
        failed ? "text-destructive" : "text-foreground",
      )}
      ref={wrapperRef}
    >
      {failed ? null : (
        <span
          className="absolute top-1/2 h-16 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-xl"
          style={{
            left: "var(--front, 0px)",
            background: `radial-gradient(closest-side, ${accent}, transparent)`,
          }}
        />
      )}
      <canvas className="relative block size-full" ref={canvasRef} />
    </div>
  );
}

function fillBuckets(
  ctx: CanvasRenderingContext2D,
  buckets: number[][],
  color: string,
  offsetY: number,
) {
  ctx.fillStyle = color;
  for (let level = 1; level < buckets.length; level++) {
    const cells = buckets[level];
    if (cells.length === 0) continue;
    ctx.globalAlpha = level / (buckets.length - 1);
    ctx.beginPath();
    for (let k = 0; k < cells.length; k += 2) {
      ctx.rect(cells[k] * PITCH, offsetY + cells[k + 1] * PITCH, CELL, CELL);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function useNow(running: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, [running]);
  return now;
}

function cycledLog(stage: DeploymentStage, start: number | undefined, now: number) {
  const logs = stage.logs;
  if (!logs || logs.length === 0) return `${stage.label}…`;
  if (start === undefined) return logs[0];
  const index = Math.min(logs.length - 1, Math.floor(Math.max(0, now - start) / 1400));
  return logs[index];
}

function hash(a: number, b: number, c: number) {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function formatDuration(ms: number, live = false) {
  const seconds = Math.max(0, ms) / 1000;
  if (seconds < 60)
    return live || seconds >= 10 ? `${Math.floor(seconds)}s` : `${seconds.toFixed(1)}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${String(Math.floor(seconds % 60)).padStart(2, "0")}s`;
}

function formatClock(ms: number | undefined) {
  if (ms === undefined) return "--:--:--.---";
  const date = new Date(ms);
  const pad = (n: number, size = 2) => String(n).padStart(size, "0");
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
}

export default DeploymentProcess;
