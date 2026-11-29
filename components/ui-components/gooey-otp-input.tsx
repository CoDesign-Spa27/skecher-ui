"use client";

import {
  AnimatePresence,
  motion,
  type Transition,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import {
  type ChangeEvent,
  type ComponentPropsWithoutRef,
  type SyntheticEvent,
  useEffect,
  useId,
  useState,
} from "react";

import { cn } from "@/lib/utils";

export type GooeyOtpStatus = "idle" | "success" | "error";

export type GooeyOtpInputProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "value" | "defaultValue" | "onChange" | "type" | "size" | "pattern"
> & {
  /** Number of slots. */
  length?: number;
  /** Controlled value. */
  value?: string;
  /** Initial value when uncontrolled. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Fires once each time every slot becomes filled. */
  onComplete?: (value: string) => void;
  /** Tints the liquid. `error` also shakes the field. */
  status?: GooeyOtpStatus;
  /** Tests a single character. Characters that fail are dropped, including from pastes. */
  pattern?: RegExp;
  /** Show a dot instead of the character. */
  mask?: boolean;
  /** Liquid fill. */
  color?: string;
  /** Text color on top of the liquid. */
  foreground?: string;
  successColor?: string;
  errorColor?: string;
  slotWidth?: number;
  slotHeight?: number;
  gap?: number;
  /** Class for the outer wrapper. The rest of the props go to the native input. */
  className?: string;
};

const INSET = 2; // liquid sits this far inside each slot's border
const BEAD = 18; // the droplet that marks the active slot
const NECK = 14; // height of the strand joining neighbouring filled slots
const PAD = 28; // breathing room so the goo filter never clips the blobs or the wobble

const fill: Transition = { type: "spring", stiffness: 520, damping: 30, mass: 0.8 };
const drain: Transition = { type: "spring", stiffness: 700, damping: 46, mass: 0.7 };
const neck: Transition = { type: "spring", stiffness: 380, damping: 26, mass: 0.8 };
const travel = { stiffness: 420, damping: 32, mass: 0.7 };
const instant: Transition = { duration: 0 };

export function GooeyOtpInput({
  length = 6,
  value: valueProp,
  defaultValue = "",
  onChange,
  onComplete,
  status = "idle",
  pattern = /\d/,
  mask = false,
  color = "var(--foreground)",
  foreground = "var(--background)",
  successColor = "oklch(0.7 0.17 152)",
  errorColor = "var(--destructive)",
  slotWidth = 46,
  slotHeight = 56,
  gap = 8,
  className,
  disabled,
  inputMode = "numeric",
  autoComplete = "one-time-code",
  onFocus,
  onBlur,
  onSelect,
  ...props
}: GooeyOtpInputProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const filterId = `goo-otp-${id}`;
  const reduceMotion = useReducedMotion() ?? false;

  const [internal, setInternal] = useState(() => sanitize(defaultValue, pattern, length));
  const controlled = valueProp !== undefined;
  const value = controlled ? sanitize(valueProp, pattern, length) : internal;
  const chars = Array.from(value);
  const complete = chars.length === length;

  const [focused, setFocused] = useState(false);
  // Length before the last change, so a paste pours slot by slot instead of all at once.
  const [burstFrom, setBurstFrom] = useState<number | null>(null);

  const step = slotWidth + gap;
  const active = Math.min(chars.length, length - 1);
  const ink = status === "success" ? successColor : status === "error" ? errorColor : color;
  const width = length * slotWidth + (length - 1) * gap;
  const cy = PAD + slotHeight / 2;
  const slotCenter = (i: number) => PAD + i * step + slotWidth / 2;

  // The droplet springs between slots and stretches with its speed, so it tears
  // off the slot it just filled and pulls a strand across to the next one.
  const target = useMotionValue(active * step);
  const x = useSpring(target, travel);
  const velocity = useVelocity(x);
  const stretchX = useTransform(velocity, (v) => 1 + Math.min(Math.abs(v) / 1400, 1));
  const stretchY = useTransform(velocity, (v) => 1 - Math.min(Math.abs(v) / 4200, 0.35));

  useEffect(() => {
    target.set(active * step);
    if (reduceMotion) x.jump(active * step);
  }, [active, step, reduceMotion, target, x]);

  const commit = (next: string) => {
    if (next === value) return;
    setBurstFrom(value.length);
    if (!controlled) setInternal(next);
    onChange?.(next);
    if (next.length === length && value.length !== length) onComplete?.(next);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    commit(sanitize(event.target.value, pattern, length));
  };

  // Keep the native caret pinned to the end: typing always fills the next slot
  // and backspace always drains the last one.
  const pinCaret = (event: SyntheticEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const end = input.value.length;
    if (input.selectionStart !== end || input.selectionEnd !== end) {
      input.setSelectionRange(end, end);
    }
  };

  const burst = burstFrom !== null && chars.length - burstFrom > 1 ? burstFrom : null;
  const fillDelay = (i: number) =>
    burst === null || reduceMotion ? 0 : Math.max(0, i - burst) * 0.05;
  const showBead = focused && !complete && !disabled;

  return (
    <motion.div
      animate={status === "error" && !reduceMotion ? { x: [0, -10, 9, -6, 4, -2, 0] } : { x: 0 }}
      className={cn("relative inline-block", disabled && "opacity-50", className)}
      style={{ width, height: slotHeight }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <GooFilter id={filterId} />

      {/* Empty wells. */}
      <div aria-hidden="true" className="absolute inset-0 flex" style={{ gap }}>
        {Array.from({ length }, (_, i) => {
          const filled = i < chars.length;
          return (
            <div
              className={cn(
                "rounded-[14px] border bg-muted/40 transition-[border-color,background-color] duration-200",
                filled ? "border-transparent bg-transparent" : "border-border",
              )}
              // biome-ignore lint/suspicious/noArrayIndexKey: slots are positional
              key={i}
              style={{ width: slotWidth, height: slotHeight }}
            />
          );
        })}
      </div>

      {/* Liquid. */}
      <motion.div
        animate={
          complete && !reduceMotion
            ? { scaleX: [1, 1.035, 0.99, 1], scaleY: [1, 0.88, 1.05, 1] }
            : { scaleX: 1, scaleY: 1 }
        }
        aria-hidden="true"
        className="pointer-events-none absolute"
        style={{
          left: -PAD,
          top: -PAD,
          width: width + PAD * 2,
          height: slotHeight + PAD * 2,
          filter: `url(#${filterId})`,
        }}
        transition={{ duration: 0.55, delay: 0.12, ease: "easeOut" }}
      >
        {Array.from({ length: length - 1 }, (_, i) => {
          const joined = i + 1 < chars.length;
          return (
            <motion.span
              animate={{ height: joined ? (complete ? slotHeight - INSET * 2 : NECK) : 0 }}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              initial={false}
              // biome-ignore lint/suspicious/noArrayIndexKey: bridges are positional
              key={`neck-${i}`}
              style={{
                left: slotCenter(i) + step / 2,
                top: cy,
                width: gap + INSET * 2 + 16,
                backgroundColor: ink,
                transition: "background-color 240ms ease",
              }}
              transition={
                reduceMotion
                  ? instant
                  : joined
                    ? { ...neck, delay: fillDelay(i + 1) + 0.04 }
                    : drain
              }
            />
          );
        })}

        {Array.from({ length }, (_, i) => {
          const filled = i < chars.length;
          return (
            <motion.span
              animate={
                filled
                  ? {
                      width: slotWidth - INSET * 2,
                      height: slotHeight - INSET * 2,
                      borderRadius: 12,
                    }
                  : { width: 0, height: 0, borderRadius: BEAD / 2 }
              }
              className="absolute -translate-x-1/2 -translate-y-1/2"
              initial={false}
              // biome-ignore lint/suspicious/noArrayIndexKey: slots are positional
              key={`ink-${i}`}
              style={{
                left: slotCenter(i),
                top: cy,
                backgroundColor: ink,
                transition: "background-color 240ms ease",
              }}
              transition={
                reduceMotion ? instant : filled ? { ...fill, delay: fillDelay(i) } : drain
              }
            />
          );
        })}

        <motion.span className="absolute size-0" style={{ left: slotCenter(0), top: cy, x }}>
          <motion.span
            className="absolute top-0 left-0 size-0"
            style={{ scaleX: stretchX, scaleY: stretchY }}
          >
            <motion.span
              animate={
                showBead ? (reduceMotion ? { scale: 1 } : { scale: [1, 0.72, 1] }) : { scale: 0 }
              }
              className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
              initial={false}
              style={{
                width: BEAD,
                height: BEAD,
                backgroundColor: ink,
                transition: "background-color 240ms ease",
              }}
              transition={
                showBead && !reduceMotion
                  ? { duration: 1.1, ease: "easeInOut", repeat: Number.POSITIVE_INFINITY }
                  : reduceMotion
                    ? instant
                    : drain
              }
            />
          </motion.span>
        </motion.span>
      </motion.div>

      {/* Crisp characters on top of the liquid. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex" style={{ gap }}>
        {Array.from({ length }, (_, i) => {
          const char = chars[i];
          return (
            <div
              className="grid place-items-center font-semibold text-xl tabular-nums"
              // biome-ignore lint/suspicious/noArrayIndexKey: slots are positional
              key={i}
              style={{ width: slotWidth, height: slotHeight, color: foreground }}
            >
              <AnimatePresence initial={false} mode="popLayout">
                {char !== undefined ? (
                  <motion.span
                    animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
                    exit={{
                      opacity: 0,
                      scale: 0.5,
                      filter: "blur(4px)",
                      transition: { duration: 0.12 },
                    }}
                    initial={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.4, y: 8, filter: "blur(6px)" }
                    }
                    key={char}
                    transition={
                      reduceMotion
                        ? { duration: 0.1 }
                        : {
                            type: "spring",
                            stiffness: 520,
                            damping: 26,
                            delay: fillDelay(i) + 0.06,
                          }
                    }
                  >
                    {mask ? "•" : char}
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

      <input
        aria-invalid={status === "error" || undefined}
        aria-label="One-time code"
        autoComplete={autoComplete}
        className="absolute inset-0 size-full cursor-text appearance-none bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent disabled:cursor-not-allowed"
        disabled={disabled}
        inputMode={inputMode}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        onChange={handleChange}
        onFocus={(event) => {
          setFocused(true);
          pinCaret(event);
          onFocus?.(event);
        }}
        onSelect={(event) => {
          pinCaret(event);
          onSelect?.(event);
        }}
        spellCheck={false}
        type={mask ? "password" : "text"}
        value={value}
        {...props}
      />
    </motion.div>
  );
}

function sanitize(raw: string, pattern: RegExp, length: number) {
  return Array.from(raw)
    .filter((char) => {
      pattern.lastIndex = 0;
      return pattern.test(char);
    })
    .slice(0, length)
    .join("");
}

function GooFilter({ id }: { id: string }) {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute size-0">
      <defs>
        <filter colorInterpolationFilters="sRGB" id={id}>
          <feGaussianBlur in="SourceGraphic" result="blur" stdDeviation="5" />
          <feColorMatrix
            in="blur"
            result="goo"
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"
          />
          <feGaussianBlur in="goo" result="shadowBlur" stdDeviation="4" />
          <feOffset dy="3" in="shadowBlur" result="shadowOffset" />
          <feColorMatrix
            in="shadowOffset"
            result="shadow"
            type="matrix"
            values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.18 0"
          />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="goo" />
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}

export default GooeyOtpInput;
