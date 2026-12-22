"use client";

import {
  AnimatePresence,
  type AnimationPlaybackControls,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  createContext,
  type FormEvent,
  type FormHTMLAttributes,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { cn } from "@/lib/utils";

type Control = HTMLElement & {
  name: string;
  type: string;
  minLength?: number;
  validity: ValidityState;
  validationMessage: string;
  willValidate: boolean;
  checkValidity: () => boolean;
};

type Phase = "idle" | "lift" | "fly" | "merge";

type Rect = { x: number; y: number; w: number; h: number };

type ValidationCursorContextValue = {
  errors: Record<string, string>;
};

const ValidationCursorContext = createContext<ValidationCursorContextValue>({ errors: {} });

export function useValidationCursor() {
  return useContext(ValidationCursorContext);
}

const LEAD = 240;
const TRAIL = 120;
const EVEN = 170;

const spring = (stiffness: number) => ({
  type: "spring" as const,
  stiffness,
  damping: 2 * Math.sqrt(stiffness),
  mass: 1,
});

type Edges = { left: number; top: number; right: number; bottom: number };

const edgesOf = (rect: Rect): Edges => ({
  left: rect.x,
  top: rect.y,
  right: rect.x + rect.w,
  bottom: rect.y + rect.h,
});

function stiffnessFor(from: Edges, to: Edges): Edges {
  const dx = to.left + to.right - (from.left + from.right);
  const dy = to.top + to.bottom - (from.top + from.bottom);
  const horizontal = Math.abs(dx) < 4 ? [EVEN, EVEN] : dx < 0 ? [LEAD, TRAIL] : [TRAIL, LEAD];
  const vertical = Math.abs(dy) < 4 ? [EVEN, EVEN] : dy < 0 ? [LEAD, TRAIL] : [TRAIL, LEAD];
  return { left: horizontal[0], right: horizontal[1], top: vertical[0], bottom: vertical[1] };
}
const LIFT = { duration: 0.18, ease: [0.22, 1, 0.36, 1] } as const;

const CONTROL_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

function asControl(element: Element): Control | null {
  return CONTROL_TAGS.has(element.tagName) ? (element as unknown as Control) : null;
}

function targetFor(control: Control): HTMLElement {
  const marked = control.closest<HTMLElement>("[data-validation-target]");
  if (marked) return marked;
  const box = control.getBoundingClientRect();
  if (box.width < 4 || box.height < 4) return control.parentElement ?? control;
  return control;
}

function messageFor(control: Control) {
  if (control.validity.valueMissing) return "Required";
  if (control.validity.typeMismatch)
    return control.type === "email" ? "Enter a valid email" : "Check the format";
  if (control.validity.tooShort) return `At least ${control.minLength} characters`;
  if (control.validity.patternMismatch) return "Check the format";
  return control.validationMessage || "Check this field";
}

function rectWithin(element: Element, frame: Element): Rect {
  const a = element.getBoundingClientRect();
  const b = frame.getBoundingClientRect();
  return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
}

export type ValidationCursorFormProps = Omit<FormHTMLAttributes<HTMLFormElement>, "onSubmit"> & {
  onValidSubmit?: (data: FormData, event: FormEvent<HTMLFormElement>) => void;
  accent?: string;
  danger?: string;
  showDimensions?: boolean;
  children?: ReactNode;
};

export function ValidationCursorForm({
  onValidSubmit,
  accent = "#3b82f6",
  danger = "#ef4444",
  showDimensions = true,
  className,
  children,
  ...props
}: ValidationCursorFormProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const reduceMotion = useReducedMotion();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>("idle");
  const [label, setLabel] = useState("");
  const flagged = useRef(new Set<Control>());
  const run = useRef(0);
  const controls = useRef<AnimationPlaybackControls[]>([]);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const right = useMotionValue(0);
  const bottom = useMotionValue(0);
  const w = useTransform(() => right.get() - x.get());
  const h = useTransform(() => bottom.get() - y.get());
  const radius = useMotionValue(0);
  const pillRef = useRef<HTMLSpanElement>(null);
  const pillX = useTransform(() => (x.get() + right.get()) / 2);
  const edgeValues = { left: x, top: y, right, bottom };

  const place = (edges: Edges) => {
    x.set(edges.left);
    y.set(edges.top);
    right.set(edges.right);
    bottom.set(edges.bottom);
  };

  const glide = (edges: Edges, stiffness: Edges | null, transition?: object) =>
    (Object.keys(edges) as (keyof Edges)[]).map((key) =>
      animate(edgeValues[key], edges[key], transition ?? spring(stiffness ? stiffness[key] : EVEN)),
    );

  const writeSize = () => {
    if (pillRef.current)
      pillRef.current.textContent = `${Math.round(w.get())} × ${Math.round(h.get())}`;
  };
  useMotionValueEvent(w, "change", writeSize);
  useMotionValueEvent(h, "change", writeSize);

  const stopAll = () => {
    for (const control of controls.current) control.stop();
    controls.current = [];
  };

  const flag = useCallback((control: Control, target: HTMLElement, message: string) => {
    control.setAttribute("aria-invalid", "true");
    target.setAttribute("data-invalid", "");
    flagged.current.add(control);
    if (control.name) setErrors((current) => ({ ...current, [control.name]: message }));
  }, []);

  const unflag = useCallback((control: Control) => {
    control.removeAttribute("aria-invalid");
    targetFor(control).removeAttribute("data-invalid");
    flagged.current.delete(control);
    if (control.name) {
      setErrors((current) => {
        const { [control.name]: _removed, ...rest } = current;
        return rest;
      });
    }
  }, []);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const recheck = () => {
      for (const control of flagged.current) {
        if (control.checkValidity()) unflag(control);
        else if (control.name) {
          const message = messageFor(control);
          setErrors((current) =>
            current[control.name] === message ? current : { ...current, [control.name]: message },
          );
        }
      }
    };
    form.addEventListener("input", recheck);
    form.addEventListener("change", recheck);
    return () => {
      form.removeEventListener("input", recheck);
      form.removeEventListener("change", recheck);
    };
  }, [unflag]);

  useEffect(
    () => () => {
      for (const control of controls.current) control.stop();
    },
    [],
  );

  const travel = async (
    from: HTMLElement,
    target: HTMLElement,
    control: Control,
    message: string,
  ) => {
    const frame = frameRef.current;
    if (!frame) return;
    const token = ++run.current;
    stopAll();

    const start = edgesOf(rectWithin(from, frame));
    const fieldRadius = Number.parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0;
    const live = () => token === run.current;

    if (reduceMotion) {
      place(edgesOf(rectWithin(target, frame)));
      radius.set(fieldRadius);
      flag(control, target, message);
      control.focus({ preventScroll: true });
      target.scrollIntoView({ block: "nearest" });
      setPhase("idle");
      return;
    }

    place({
      left: start.left - 4,
      top: start.top - 4,
      right: start.right + 4,
      bottom: start.bottom + 4,
    });
    radius.set(0);
    setLabel(message);
    setPhase("lift");

    controls.current = glide(start, null, LIFT);
    await Promise.all(controls.current);
    if (!live()) return;

    target.scrollIntoView({ block: "nearest", behavior: "smooth" });
    setPhase("fly");

    const follow = () => edgesOf(rectWithin(target, frame));
    let end = follow();
    const stiffness = stiffnessFor(start, end);
    controls.current = glide(end, stiffness);

    const started = performance.now();
    await new Promise<void>((resolve) => {
      const aim = () => {
        if (!live()) return resolve();
        const next = follow();
        if (Math.abs(next.left - end.left) > 0.5 || Math.abs(next.top - end.top) > 0.5) {
          end = next;
          for (const control of controls.current) control.stop();
          controls.current = glide(end, stiffness);
        }
        const close =
          Math.abs(x.get() - end.left) < 1 &&
          Math.abs(y.get() - end.top) < 1 &&
          Math.abs(right.get() - end.right) < 1 &&
          Math.abs(bottom.get() - end.bottom) < 1;
        if (close || performance.now() - started > 1600) return resolve();
        requestAnimationFrame(aim);
      };
      requestAnimationFrame(aim);
    });
    if (!live()) return;

    place(end);
    setPhase("merge");
    controls.current = [animate(radius, fieldRadius, { duration: 0.22, ease: [0.22, 1, 0.36, 1] })];
    flag(control, target, message);
    control.focus({ preventScroll: true });
    target.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-4px)" },
        { transform: "translateX(3px)" },
        { transform: "translateX(-1.5px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 320, easing: "ease-out" },
    );

    await new Promise((resolve) => window.setTimeout(resolve, 520));
    if (live()) setPhase("idle");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const invalid = Array.from(form.elements)
      .map(asControl)
      .find((control) => control?.willValidate && !control.checkValidity());

    if (!invalid) {
      onValidSubmit?.(new FormData(form), event);
      return;
    }

    const submitter =
      (event.nativeEvent as SubmitEvent).submitter ??
      form.querySelector<HTMLElement>('[type="submit"], button:not([type])') ??
      form;
    void travel(submitter, targetFor(invalid), invalid, messageFor(invalid));
  };

  const merging = phase === "merge";
  const color = merging ? danger : accent;

  return (
    <ValidationCursorContext.Provider value={{ errors }}>
      <div className="relative" ref={frameRef}>
        <form className={className} noValidate onSubmit={handleSubmit} ref={formRef} {...props}>
          {children}
        </form>

        <AnimatePresence>
          {phase !== "idle" ? (
            <motion.div
              animate={{ opacity: 1 }}
              aria-hidden
              className="pointer-events-none absolute inset-0 z-50 overflow-x-clip"
              exit={{ opacity: 0, transition: { duration: 0.28, ease: "easeOut" } }}
              initial={{ opacity: 0 }}
              key="cursor"
              transition={{ duration: 0.14 }}
            >
              <motion.div
                className="absolute top-0 left-0"
                style={{
                  x,
                  y,
                  width: w,
                  height: h,
                  borderRadius: radius,
                  border: `${merging ? 1.5 : 1}px solid ${color}`,
                  backgroundColor: `color-mix(in oklab, ${color} ${merging ? 6 : 10}%, transparent)`,
                  transition: "border-color 180ms, background-color 180ms",
                }}
              >
                {(
                  [
                    "-top-[4px] -left-[4px]",
                    "-top-[4px] -right-[4px]",
                    "-bottom-[4px] -left-[4px]",
                    "-bottom-[4px] -right-[4px]",
                  ] as const
                ).map((corner) => (
                  <motion.span
                    animate={{ scale: merging ? 0 : 1, opacity: merging ? 0 : 1 }}
                    className={cn("absolute size-[7px] bg-background", corner)}
                    key={corner}
                    style={{ border: `1px solid ${color}` }}
                    transition={{ duration: 0.18 }}
                  />
                ))}
              </motion.div>

              {merging ? (
                <motion.div
                  animate={{
                    opacity: 0,
                    boxShadow: `0 0 0 10px color-mix(in oklab, ${danger} 0%, transparent)`,
                  }}
                  className="absolute top-0 left-0"
                  initial={{
                    opacity: 1,
                    boxShadow: `0 0 0 0px color-mix(in oklab, ${danger} 45%, transparent)`,
                  }}
                  style={{
                    x,
                    y,
                    width: w,
                    height: h,
                    borderRadius: radius,
                  }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                />
              ) : null}

              {showDimensions ? (
                <motion.div
                  className="absolute top-0 left-0 flex flex-col items-center"
                  style={{ x: pillX, y, translateX: "-50%", translateY: "-100%" }}
                >
                  <div className="rounded-full border border-black/5 bg-white/70 p-[3px] shadow-black/20 shadow-lg backdrop-blur">
                    <div className="relative rounded-full border border-black/10 bg-white px-2.5 py-1 font-mono text-[11px] text-neutral-700 tabular-nums leading-none">
                      <AnimatePresence initial={false} mode="popLayout">
                        {merging ? (
                          <motion.span
                            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                            className="block"
                            initial={{ opacity: 0, y: 6, filter: "blur(2px)" }}
                            key="message"
                            style={{ color: danger }}
                            transition={{ duration: 0.2 }}
                          >
                            {label}
                          </motion.span>
                        ) : (
                          <motion.span
                            className="block"
                            exit={{ opacity: 0, y: -6, filter: "blur(2px)" }}
                            key="size"
                            ref={pillRef}
                            transition={{ duration: 0.16 }}
                          />
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  <span
                    className="h-2.5 w-px"
                    style={{
                      backgroundImage: `linear-gradient(to bottom, ${merging ? danger : "rgb(229 229 229)"} 50%, transparent 50%)`,
                      backgroundSize: "1px 3px",
                    }}
                  />
                  <motion.span
                    animate={{ scale: merging ? 0 : 1 }}
                    className="mb-1.5 size-2 rounded-full border-[1.5px] border-neutral-200 bg-transparent"
                    transition={{ duration: 0.18 }}
                  />
                </motion.div>
              ) : null}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </ValidationCursorContext.Provider>
  );
}

export type ValidationCursorFieldProps = {
  name: string;
  label?: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  children: ReactNode;
};

export function ValidationCursorField({
  name,
  label,
  hint,
  required,
  className,
  children,
}: ValidationCursorFieldProps) {
  const { errors } = useValidationCursor();
  const error = errors[name];

  return (
    <div
      className={cn("group/field flex flex-col gap-1.5", className)}
      data-invalid={error ? "" : undefined}
    >
      {label ? (
        <label
          className="flex items-center gap-1 font-medium text-foreground text-sm"
          htmlFor={name}
        >
          {label}
          {required ? <span className="text-red-500">*</span> : null}
        </label>
      ) : null}
      {children}
      <AnimatePresence initial={false} mode="popLayout">
        {error ? (
          <motion.p
            animate={{ opacity: 1, y: 0, height: "auto" }}
            className="text-red-500 text-xs"
            exit={{ opacity: 0, y: -4, height: 0 }}
            initial={{ opacity: 0, y: -4, height: 0 }}
            key="error"
            role="alert"
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {error}
          </motion.p>
        ) : hint ? (
          <motion.p
            animate={{ opacity: 1 }}
            className="text-muted-foreground text-xs"
            initial={{ opacity: 0 }}
            key="hint"
          >
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
