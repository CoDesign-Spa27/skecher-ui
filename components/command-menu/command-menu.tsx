"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import type { CommandItem } from "@/components/command-menu/command-data";
import { CommandIllustration } from "@/components/command-menu/command-illustrations";
import { fuzzyMatch, wordPrefixScore } from "@/lib/fuzzy-search";
import { publicEnv } from "@/lib/public-env";
import { cn } from "@/lib/utils";

import { CategoryIcon, isCategory } from "./category-icons";

const OPEN_EVENT = "skecher:command-menu";
const COVER_URL = `${publicEnv.assetUrl}/skecher-components/covers`;
const VIDEO_URL = `${publicEnv.assetUrl}/skecher-components/edit-video-projects`;
const ease = [0.23, 1, 0.32, 1] as const;
const glide = { type: "spring", stiffness: 520, damping: 42, mass: 0.7 } as const;
const instant = { duration: 0 } as const;
const GROUP_ORDER = ["New", "Pages", "Actions", "Shaders", "Carousels", "Interfaces", "Arts"];

type Row = { item: CommandItem; indices: number[] };
type Section = { title: string; rows: Row[] };

export function openCommandMenu() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

function isTypingTarget(target: EventTarget | null) {
  const element = target as HTMLElement | null;
  return Boolean(
    element?.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']"),
  );
}

function search(items: CommandItem[], query: string): Section[] {
  const phrase = query.trim();
  if (!phrase) {
    const fresh = items.filter((item) => item.badge === "New");
    const groups = new Map<string, Row[]>([["New", fresh.map((item) => ({ indices: [], item }))]]);
    for (const item of items) {
      if (item.badge === "New") continue;
      const rows = groups.get(item.group) ?? [];
      rows.push({ indices: [], item });
      groups.set(item.group, rows);
    }
    return GROUP_ORDER.flatMap((title) => {
      const rows = groups.get(title);
      return rows?.length ? [{ rows, title }] : [];
    });
  }

  const scored = items.flatMap((item) => {
    const title = fuzzyMatch(phrase, item.title);
    const words = wordPrefixScore(phrase, item.keywords);
    const score = Math.max(title?.score ?? 0, words);
    if (score <= 0) return [];
    const indices = title && title.score >= words ? title.indices : [];
    return [{ indices, item, score }];
  });
  scored.sort((a, b) => b.score - a.score || (b.item.sketchId ?? 0) - (a.item.sketchId ?? 0));
  return scored.length ? [{ rows: scored.slice(0, 40), title: "Best matches" }] : [];
}

export function CommandMenu({ items }: { items: CommandItem[] }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const reduceMotion = useReducedMotion() ?? false;
  const restoreFocus = useRef<HTMLElement | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const show = () => {
      restoreFocus.current = document.activeElement as HTMLElement | null;
      setOpen(true);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) setOpen(false);
        else show();
      } else if (event.key === "/" && !open && !isTypingTarget(event.target)) {
        event.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, show);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
    };
  }, [open]);

  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => restoreFocus.current?.focus?.());
  }, []);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-[100]" key="command-menu">
          <motion.div
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-background/55 backdrop-blur-[3px]"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={close}
            transition={reduceMotion ? instant : { duration: 0.2, ease }}
          />
          <CommandPanel close={close} items={items} reduceMotion={reduceMotion} />
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

function CommandPanel({
  items,
  close,
  reduceMotion,
}: {
  items: CommandItem[];
  close: () => void;
  reduceMotion: boolean;
}) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pointerMoved = useRef(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1);
  const [copied, setCopied] = useState<string | null>(null);

  const sections = useMemo(() => search(items, query), [items, query]);
  const rows = useMemo(() => sections.flatMap((section) => section.rows), [sections]);
  const current = rows[Math.min(active, rows.length - 1)]?.item;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!current) return;
    document
      .getElementById(`${listId}-${current.id}`)
      ?.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  }, [current, listId, reduceMotion]);

  const move = (next: number) => {
    if (rows.length === 0) return;
    const wrapped = (next + rows.length) % rows.length;
    pointerMoved.current = false;
    setDirection(wrapped >= active ? 1 : -1);
    setActive(wrapped);
  };

  const copyInstall = async (item: CommandItem) => {
    if (!item.install) return;
    await navigator.clipboard?.writeText(item.install).catch(() => undefined);
    setCopied(item.id);
    window.setTimeout(() => setCopied((id) => (id === item.id ? null : id)), 1400);
  };

  const run = (item: CommandItem | undefined, modifier: boolean) => {
    if (!item) return;
    if (modifier && item.install) {
      void copyInstall(item);
      return;
    }
    if (item.action === "theme") {
      setTheme(resolvedTheme === "dark" ? "light" : "dark");
      return;
    }
    if (item.action === "random") {
      const pool = items.filter((entry) => entry.kind === "component");
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick?.href) router.push(pick.href);
      close();
      return;
    }
    if (!item.href) return;
    if (item.external || modifier) window.open(item.href, "_blank", "noopener,noreferrer");
    else router.push(item.href);
    close();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(active + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(active - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      run(current, event.metaKey || event.ctrlKey);
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (query) setQuery("");
      else close();
    } else if (event.key === "Tab") {
      event.preventDefault();
      move(active + (event.shiftKey ? -1 : 1));
    }
  };

  let rowIndex = -1;

  return (
    <motion.div
      animate={{ filter: "blur(0px)", opacity: 1, scale: 1, y: 0 }}
      aria-label="Command menu"
      aria-modal="true"
      className={cn(
        "-translate-x-1/2 absolute top-[12vh] left-1/2 flex h-[min(540px,calc(100svh-24vh))] w-[min(900px,calc(100vw-32px))] overflow-hidden",
        "rounded-[16px] bg-accent text-popover-foreground",
        "shadow-[inset_0_0.5px_0_rgb(255_255_255/18%),0_-0.5px_0.5px_0.5px_rgb(255_255_255/12%)]",
      )}
      exit={{ filter: "blur(6px)", opacity: 0, scale: 0.97, y: 6 }}
      initial={{ filter: "blur(8px)", opacity: 0, scale: 0.96, y: 10 }}
      role="dialog"
      style={{ "--command-accent": "#fb923c" } as React.CSSProperties}
      transition={
        reduceMotion ? instant : { type: "spring", stiffness: 420, damping: 34, mass: 0.8 }
      }
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <label className="flex h-14 shrink-0 items-center gap-3 bg-background px-4 m-2 rounded-2xl">
          <SearchGlyph busy={query.length > 0} reduceMotion={reduceMotion} />
          <input
            aria-activedescendant={current ? `${listId}-${current.id}` : undefined}
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded="true"
            autoComplete="off"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/70"
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
              setDirection(1);
            }}
            onKeyDown={onKeyDown}
            placeholder="Find a sketch, a page or an action"
            ref={inputRef}
            role="combobox"
            spellCheck={false}
            value={query}
          />
          <AnimatePresence initial={false}>
            {query ? (
              <motion.span
                animate={{ opacity: 1, scale: 1 }}
                className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums"
                exit={{ opacity: 0, scale: 0.9 }}
                initial={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.15 }}
              >
                {rows.length} {rows.length === 1 ? "match" : "matches"}
              </motion.span>
            ) : null}
          </AnimatePresence>
          <Key>esc</Key>
        </label>

        <div
          className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2 [scrollbar-width:thin]"
          id={listId}
          onPointerMove={() => {
            pointerMoved.current = true;
          }}
          ref={listRef}
          role="listbox"
        >
          {rows.length === 0 ? (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="flex h-full flex-col items-center justify-center gap-2 pb-6 text-center"
              initial={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.25, ease }}
            >
              <CommandIllustration className="w-36 text-foreground" key={query} name="empty" />
              <p className="text-[13px] text-foreground">Nothing sketched for “{query.trim()}”</p>
              <p className="text-[12px] text-muted-foreground">
                Try fewer letters, or a word from what it does.
              </p>
            </motion.div>
          ) : (
            <LayoutGroup id={listId}>
              {sections.map((section) => (
                <div className="mb-1.5" key={section.title} role="presentation">
                  <p className="flex items-center gap-2 px-3 pt-2 pb-1.5 text-xs font-bold capitalize tracking-[0.08em]">
                    {isCategory(section.title) ? (
                      <CategoryIcon category={section.title} className="size-4 text-foreground" />
                    ) : null}
                    {section.title}
                  </p>
                  {section.rows.map(({ item, indices }) => {
                    rowIndex += 1;
                    const index = rowIndex;
                    const selected = item.id === current?.id;
                    return (
                      <CommandRow
                        id={`${listId}-${item.id}`}
                        indices={indices}
                        item={item}
                        key={item.id}
                        onHover={() => {
                          if (!pointerMoved.current || selected) return;
                          setDirection(index >= active ? 1 : -1);
                          setActive(index);
                        }}
                        onPick={(modifier) => run(item, modifier)}
                        reduceMotion={reduceMotion}
                        selected={selected}
                      />
                    );
                  })}
                </div>
              ))}
            </LayoutGroup>
          )}
        </div>

        <div className="flex h-10 shrink-0 items-center gap-4 border-border/70 border-t px-4 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Key>↑</Key>
            <Key>↓</Key>
            move
          </span>
          <span className="flex items-center gap-1.5">
            <Key>↵</Key>
            open
          </span>
          {current?.install ? (
            <span className="flex items-center gap-1.5">
              <Key>⌘</Key>
              <Key>↵</Key>
              copy install
            </span>
          ) : null}
          <span className="ml-auto font-mono text-[10.5px] text-muted-foreground/70">
            skecher / command
          </span>
        </div>
      </div>

      <aside className="relative hidden w-[340px] shrink-0 border-border/70 border-l bg-muted/35 md:block">
        <AnimatePresence custom={direction} initial={false}>
          {current ? (
            <CommandPreview
              copied={copied === current.id}
              direction={direction}
              item={current}
              key="preview"
              onCopy={() => void copyInstall(current)}
              reduceMotion={reduceMotion}
            />
          ) : (
            <motion.div
              animate={{ opacity: 1 }}
              className="absolute inset-0 flex items-center justify-center p-8 text-muted-foreground"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key="none"
            >
              <CommandIllustration className="w-40 opacity-60" name="sketch" />
            </motion.div>
          )}
        </AnimatePresence>
      </aside>
    </motion.div>
  );
}

function CommandRow({
  id,
  item,
  indices,
  selected,
  reduceMotion,
  onHover,
  onPick,
}: {
  id: string;
  item: CommandItem;
  indices: number[];
  selected: boolean;
  reduceMotion: boolean;
  onHover: () => void;
  onPick: (modifier: boolean) => void;
}) {
  return (
    <motion.div
      animate={{ opacity: 1 }}
      aria-selected={selected}
      className="relative flex h-10 cursor-default items-center gap-3 rounded-[11px] px-3 text-[13.5px]"
      id={id}
      initial={{ opacity: 0 }}
      layout={reduceMotion ? false : "position"}
      onClick={(event) => onPick(event.metaKey || event.ctrlKey)}
      onPointerMove={onHover}
      role="option"
      transition={reduceMotion ? instant : { layout: glide, opacity: { duration: 0.16 } }}
    >
      {selected ? (
        <motion.span
          className="absolute inset-0 rounded-[11px] bg-background shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_7%,transparent)]"
          layoutId="command-active"
          transition={reduceMotion ? instant : glide}
        ></motion.span>
      ) : null}
      <span className="relative w-7 shrink-0 text-foreground">
        <KindMark group={item.group} kind={item.kind} />
      </span>
      <span
        className={cn(
          "relative min-w-0 flex-1 truncate transition-colors duration-150",
          selected ? "text-foreground" : "text-foreground/80",
        )}
      >
        <Highlighted indices={indices} text={item.title} />
      </span>
      {item.badge ? (
        <span
          className="relative shrink-0 font-medium text-[10.5px] tracking-[0.01em]"
          style={{ color: "var(--command-accent)" }}
        >
          {item.badge}
        </span>
      ) : null}

      <span className="relative flex w-6 shrink-0 justify-end">
        <AnimatePresence initial={false}>
          {selected ? (
            <motion.kbd
              animate={{ filter: "blur(0px)", opacity: 1, scale: 1 }}
              className="flex size-5 items-center justify-center rounded-[6px] border border-border/80 bg-muted/60 text-muted-foreground shadow-[0_1px_0_color-mix(in_oklab,var(--foreground)_8%,transparent)]"
              exit={{ filter: "blur(2px)", opacity: 0, scale: 0.8 }}
              initial={{ filter: "blur(2px)", opacity: 0, scale: 0.8 }}
              transition={reduceMotion ? instant : { damping: 26, stiffness: 520, type: "spring" }}
            >
              <svg aria-hidden="true" className="size-3" fill="none" viewBox="0 0 12 12">
                <path
                  d="M9.5 2.5v3.2a1 1 0 0 1-1 1H3M4.8 4.8 2.8 6.7l2 1.9"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.3"
                />
              </svg>
            </motion.kbd>
          ) : null}
        </AnimatePresence>
      </span>
    </motion.div>
  );
}

function Highlighted({ text, indices }: { text: string; indices: number[] }) {
  if (indices.length === 0) return <>{text}</>;
  const marked = new Set(indices);
  const parts: { text: string; hit: boolean }[] = [];
  for (let index = 0; index < text.length; index++) {
    const hit = marked.has(index);
    const last = parts[parts.length - 1];
    if (last && last.hit === hit) last.text += text[index];
    else parts.push({ hit, text: text[index] });
  }
  let offset = 0;
  return (
    <>
      {parts.map((part) => {
        const key = offset;
        offset += part.text.length;
        return part.hit ? (
          <mark
            className="rounded-[3px] bg-transparent text-foreground underline decoration-2 underline-offset-[3px]"
            key={key}
            style={{ textDecorationColor: "var(--command-accent)" }}
          >
            {part.text}
          </mark>
        ) : (
          <span className="opacity-75" key={key}>
            {part.text}
          </span>
        );
      })}
    </>
  );
}

const swapVariants = {
  slide: {
    enter: (direction: number) => ({ filter: "blur(4px)", opacity: 0, y: direction * 8 }),
    center: { filter: "blur(0px)", opacity: 1, scale: 1, y: 0 },
    exit: (direction: number) => ({ filter: "blur(4px)", opacity: 0, y: direction * -8 }),
  },
  pop: {
    enter: { filter: "blur(3px)", opacity: 0, scale: 0.92 },
    center: { filter: "blur(0px)", opacity: 1, scale: 1, y: 0 },
    exit: { filter: "blur(3px)", opacity: 0, scale: 1.06 },
  },
  blur: {
    enter: { filter: "blur(2px)", opacity: 0 },
    center: { filter: "blur(0px)", opacity: 1, scale: 1, y: 0 },
    exit: { filter: "blur(2px)", opacity: 0 },
  },
};

function Swap({
  id,
  direction,
  reduceMotion,
  className,
  motion: kind = "slide",
  children,
}: {
  id: string;
  direction: number;
  reduceMotion: boolean;
  className?: string;
  motion?: keyof typeof swapVariants;
  children: ReactNode;
}) {
  return (
    <AnimatePresence custom={direction} initial={false} mode="popLayout">
      <motion.div
        animate="center"
        className={className}
        custom={direction}
        exit="exit"
        initial="enter"
        key={id}
        transition={reduceMotion ? instant : { duration: 0.22, ease }}
        variants={swapVariants[kind]}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

function CommandPreview({
  item,
  direction,
  copied,
  reduceMotion,
  onCopy,
}: {
  item: CommandItem;
  direction: number;
  copied: boolean;
  reduceMotion: boolean;
  onCopy: () => void;
}) {
  const label = item.kind === "component" ? item.group : item.kind;
  const hint =
    item.action === "theme"
      ? "Press ↵ to flip it. The menu stays open."
      : item.external
        ? "Opens in a new tab."
        : "Press ↵ to go.";
  return (
    <motion.div
      animate={{ opacity: 1 }}
      className="absolute inset-0 flex flex-col p-4"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      transition={reduceMotion ? instant : { duration: 0.2 }}
    >
      <div className="relative aspect-[16/11] w-full overflow-hidden rounded-[14px] border border-border/70 bg-background shadow-[0_1px_2px_rgb(0_0_0/6%)]">
        <AnimatePresence initial={false}>
          <motion.div
            animate={{ filter: "blur(0px)", opacity: 1, scale: 1 }}
            className="absolute inset-0"
            exit={{ filter: "blur(8px)", opacity: 0, scale: 0.97 }}
            initial={{ filter: "blur(8px)", opacity: 0, scale: 1.04 }}
            key={item.id}
            transition={reduceMotion ? instant : { duration: 0.24, ease }}
          >
            {item.kind === "component" && item.sketchId ? (
              <SketchMedia sketchId={item.sketchId} title={item.title} />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-foreground">
                <CommandIllustration className="w-[78%]" name={item.illustration} />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <Swap
        className="mt-4 flex origin-left items-center gap-2 font-mono text-[10.5px] text-muted-foreground capitalize tracking-[0.08em]"
        direction={direction}
        id={label}
        motion="pop"
        reduceMotion={reduceMotion}
      >
        {item.kind === "component" && isCategory(item.group) ? (
          <CategoryIcon category={item.group} className="size-4 text-foreground" />
        ) : null}
        <span>{label}</span>
      </Swap>
      <Swap
        className="mt-1.5 font-medium text-[17px] text-foreground leading-snug"
        direction={direction}
        id={item.title}
        motion="blur"
        reduceMotion={reduceMotion}
      >
        {item.title}
      </Swap>
      <Swap
        className="mt-1.5 line-clamp-4 text-[12.5px] text-muted-foreground leading-relaxed"
        direction={direction}
        id={item.id}
        motion="blur"
        reduceMotion={reduceMotion}
      >
        {item.description}
      </Swap>

      <div className="mt-auto">
        {item.install ? (
          <button
            className="group flex w-full items-center gap-2 overflow-hidden rounded-[10px] border border-border/70 bg-background px-2.5 py-2 text-left font-mono text-[11px] outline-none transition-colors hover:border-border focus-visible:ring-2 focus-visible:ring-ring"
            onClick={onCopy}
            type="button"
          >
            <span className="text-muted-foreground/70">$</span>
            <span className="relative min-w-0 flex-1">
              <Swap
                className="origin-left truncate text-muted-foreground"
                direction={direction}
                id={item.install}
                motion="pop"
                reduceMotion={reduceMotion}
              >
                {item.install.replace("npx shadcn@latest add ", "shadcn add ")}
              </Swap>
            </span>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                animate={{ opacity: 1, y: 0 }}
                className="shrink-0"
                exit={{ opacity: 0, y: -6 }}
                initial={{ opacity: 0, y: 6 }}
                key={copied ? "copied" : "copy"}
                style={{ color: copied ? "var(--command-accent)" : undefined }}
                transition={{ duration: 0.16 }}
              >
                {copied ? "copied" : "copy"}
              </motion.span>
            </AnimatePresence>
          </button>
        ) : (
          <Swap
            className="text-[11.5px] text-muted-foreground"
            direction={direction}
            id={hint}
            motion="blur"
            reduceMotion={reduceMotion}
          >
            {hint}
          </Swap>
        )}
      </div>
    </motion.div>
  );
}

function SketchMedia({ sketchId, title }: { sketchId: number; title: string }) {
  const [settled, setSettled] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(true), 220);
    return () => window.clearTimeout(timer);
  }, []);

  if (failed) {
    return (
      <div className="absolute inset-0 flex items-center justify-center text-foreground">
        <CommandIllustration className="w-[70%]" name="sketch" />
      </div>
    );
  }

  return (
    <>
      {/* biome-ignore lint/performance/noImgElement: remote cover served as-is from the asset CDN. */}
      <img
        alt={`${title} preview`}
        className="absolute inset-0 h-full w-full object-cover"
        decoding="async"
        onError={() => setFailed(true)}
        src={`${COVER_URL}/skecher${sketchId}.png`}
      />
      {settled ? (
        <motion.video
          animate={{ opacity: playing ? 1 : 0 }}
          autoPlay
          className="absolute inset-0 h-full w-full object-cover"
          initial={{ opacity: 0 }}
          loop
          muted
          onPlaying={() => setPlaying(true)}
          playsInline
          src={`${VIDEO_URL}/skecher${sketchId}.webm`}
          transition={{ duration: 0.3, ease }}
        />
      ) : null}
    </>
  );
}

function SearchGlyph({ busy, reduceMotion }: { busy: boolean; reduceMotion: boolean }) {
  return (
    <motion.svg
      animate={busy && !reduceMotion ? { rotate: [0, -8, 6, 0] } : { rotate: 0 }}
      aria-hidden="true"
      className="size-[18px] shrink-0 text-muted-foreground"
      fill="none"
      transition={busy ? { duration: 0.5, ease } : { duration: 0.2 }}
      viewBox="0 0 20 20"
    >
      <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12.6 12.6 17 17" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
      <motion.path
        animate={{ opacity: busy ? 1 : 0, pathLength: busy ? 1 : 0 }}
        d="M6 9.2c1-1.6 2-1.6 3 0s2 1.6 3 0"
        stroke="var(--command-accent)"
        strokeLinecap="round"
        strokeWidth="1.4"
        transition={reduceMotion ? instant : { duration: 0.35, ease }}
      />
    </motion.svg>
  );
}

function KindMark({ kind, group }: { kind: CommandItem["kind"]; group: string }) {
  if (kind === "component" && isCategory(group))
    return <CategoryIcon category={group} className="size-[18px]" />;
  return (
    <svg aria-hidden="true" className="size-[18px]" fill="currentColor" viewBox="0 0 14 14">
      {kind === "component" ? (
        <>
          <rect height="4.2" rx="1.1" width="4.2" x="2" y="2" />
          <rect height="4.2" rx="1.1" width="4.2" x="7.8" y="2" />
          <rect height="4.2" rx="1.1" width="4.2" x="2" y="7.8" />
          <rect height="4.2" rx="2.1" width="4.2" x="7.8" y="7.8" />
        </>
      ) : kind === "page" ? (
        <>
          <path d="M3.6 1.5h3.9v2.6c0 .6.5 1.1 1.1 1.1h2.6v6.6c0 .6-.5 1.1-1.1 1.1H3.6c-.6 0-1.1-.5-1.1-1.1V2.6c0-.6.5-1.1 1.1-1.1Z" />
        </>
      ) : (
        <path d="M7.9 1.2a.4.4 0 0 1 .7.3l-.4 4h3a.4.4 0 0 1 .3.7l-5.4 6.6a.4.4 0 0 1-.7-.3l.4-4h-3a.4.4 0 0 1-.3-.7l5.4-6.6Z" />
      )}
    </svg>
  );
}

function Key({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-[6px] border border-border/80 bg-background px-1 font-sans text-[10.5px] text-muted-foreground shadow-[0_1px_0_color-mix(in_oklab,var(--foreground)_8%,transparent)]">
      {children}
    </kbd>
  );
}

export function CommandMenuTrigger({ className }: { className?: string }) {
  return (
    <button
      className={cn(
        "flex h-8 items-center gap-2 rounded-lg px-2 text-[12.5px] text-muted-foreground outline-none transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      onClick={openCommandMenu}
      type="button"
    >
      <svg aria-hidden="true" className="size-3.5" fill="none" viewBox="0 0 20 20">
        <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12.6 12.6 17 17" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      </svg>
      Search
      <span className="flex items-center gap-0.5">
        <Key>⌘</Key>
        <Key>K</Key>
      </span>
    </button>
  );
}

export function CommandMenuField({ className }: { className?: string }) {
  return (
    <button
      aria-label="Search sketches"
      className={cn(
        "group flex h-10 w-full items-center gap-2.5 rounded-xl border border-border/70 bg-background/80 pr-1.5 pl-3 text-left text-[13px] text-muted-foreground shadow-[0_1px_2px_rgb(0_0_0/5%)] outline-none transition-[border-color,color,background-color] hover:border-border hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      onClick={openCommandMenu}
      type="button"
    >
      <svg aria-hidden="true" className="size-4 shrink-0" fill="none" viewBox="0 0 20 20">
        <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12.6 12.6 17 17" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
      </svg>
      <span className="min-w-0 flex-1 truncate">Search sketches…</span>
      <span className="flex shrink-0 items-center gap-0.5">
        <Key>⌘</Key>
        <Key>K</Key>
      </span>
    </button>
  );
}
