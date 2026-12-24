"use client";

import { ArrowUpRight } from "lucide-react";
import { useId } from "react";

import { cn } from "@/lib/utils";

const TENON_URL = "https://tenonui.xyz/?ref=skecher-ui";

const LEFT =
  "M22.7143 7H29.8571C30.9617 7 31.8571 7.89543 31.8571 9V20.114C31.8571 21.5104 33.2519 22.477 34.5594 21.9867L38.2978 20.5848C39.6053 20.0945 41 21.061 41 22.4574V41.8283C41 43.2247 39.6053 44.1913 38.2978 43.7009L34.5594 42.2991C33.2519 41.8087 31.8571 42.7753 31.8571 44.1717V55.2857C31.8571 56.3903 30.9617 57.2857 29.8571 57.2857H22.7143C19.077 57.2857 15.5887 55.8408 13.0168 53.2689C10.4449 50.697 9 47.2087 9 43.5714V20.7143C9 17.077 10.4449 13.5887 13.0168 11.0168C15.5887 8.44489 19.077 7 22.7143 7Z";
const RIGHT =
  "M33.3711 8.85718C33.3711 7.75261 34.2665 6.85718 35.3711 6.85718H43.4282C47.0655 6.85718 50.5538 8.30207 53.1257 10.874C55.6976 13.4459 57.1425 16.9342 57.1425 20.5715V43.4286C57.1425 47.0659 55.6976 50.5541 53.1257 53.1261C50.5538 55.698 47.0655 57.1429 43.4282 57.1429H35.3711C34.2665 57.1429 33.3711 56.2475 33.3711 55.1429V46.5432C33.3711 45.1468 34.7658 44.1802 36.0733 44.6705L39.8117 46.0724C41.1192 46.5627 42.514 45.5962 42.514 44.1997V19.8003C42.514 18.4039 41.1192 17.4374 39.8117 17.9277L36.0733 19.3295C34.7658 19.8199 33.3711 18.8533 33.3711 17.4569V8.85718Z";

function TenonLogo() {
  const id = useId();
  const ink = `${id}-ink`;
  const brand = `${id}-brand`;
  const soft = `${id}-soft`;
  const lit = `${id}-lit`;

  return (
    <svg
      aria-hidden="true"
      className="size-5 overflow-visible transition-[scale] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:scale-90 group-active:duration-150"
      fill="none"
      viewBox="8.5 6.5 49 51"
    >
      <defs>
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id={ink}
          x1="99.5"
          x2="14.5"
          y1="39.5"
          y2="10"
        >
          <stop stopColor="white" />
          <stop offset="1" stopColor="#151515" />
        </linearGradient>
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id={brand}
          x1="50.4"
          x2="27.81"
          y1="-45.36"
          y2="-42.69"
        >
          <stop stopColor="#4A9DFF" />
          <stop offset="1" stopColor="#0062DB" />
        </linearGradient>
        <filter filterUnits="userSpaceOnUse" height="50.3" id={soft} width="32" x="9" y="7">
          <feColorMatrix
            in="SourceAlpha"
            result="a"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
          />
          <feGaussianBlur stdDeviation="0.5" />
          <feComposite in2="a" k2="-1" k3="1" operator="arithmetic" />
          <feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.37 0" />
          <feBlend in2="SourceGraphic" />
        </filter>
        <filter filterUnits="userSpaceOnUse" height="51.3" id={lit} width="23.8" x="33.4" y="6.4">
          <feColorMatrix
            in="SourceAlpha"
            result="a"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
          />
          <feOffset dy="1.5" />
          <feGaussianBlur stdDeviation="0.25" />
          <feComposite in2="a" k2="-1" k3="1" operator="arithmetic" />
          <feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.55 0" />
          <feBlend in2="SourceGraphic" result="top" />
          <feOffset dy="-1" in="a" />
          <feGaussianBlur stdDeviation="0.25" />
          <feComposite in2="a" k2="-1" k3="1" operator="arithmetic" result="lip" />
          <feFlood floodColor="#003d8a" />
          <feComposite in2="lip" operator="in" />
          <feBlend in2="top" />
        </filter>
      </defs>
      <path className="dark:hidden" d={LEFT} fill={`url(#${ink})`} filter={`url(#${soft})`} />
      <path className="hidden dark:inline" d={LEFT} fill="white" filter={`url(#${soft})`} />
      <path d={RIGHT} fill={`url(#${brand})`} filter={`url(#${lit})`} />
    </svg>
  );
}

const BLOCKS = ["Tool call", "Thinking"];

export function TenonPromo({ className }: { className?: string }) {
  return (
    <a
      className={cn(
        "group block rounded-xl bg-white p-2.5 shadow-[0_1px_2px_rgb(0_0_0/6%),0_2px_8px_rgb(0_0_0/4%),0_0_0_1px_rgb(0_0_0/4%)] outline-none transition-colors hover:bg-neutral-50 dark:bg-muted/60 dark:shadow-[0_1px_2px_rgb(0_0_0/8%),inset_0_1px_0_rgb(255_255_255/5%)] dark:hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      href={TENON_URL}
      rel="noopener"
      target="_blank"
    >
      <span className="flex items-center gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted/70 shadow-[inset_0_0_0_1px_rgb(0_0_0/4%)] dark:bg-background dark:shadow-[0_1px_2px_rgb(0_0_0/10%)]">
          <TenonLogo />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1 font-medium text-[13px] text-foreground">
            tenonUI
            <ArrowUpRight className="size-3 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-px group-hover:translate-x-px" />
          </span>
          <span className="block truncate text-[11.5px] text-muted-foreground leading-snug">
            The agentic UI system
          </span>
        </span>
      </span>
      <span className="mt-2 block text-[11.5px] text-muted-foreground leading-snug">
        Design references for AI agent interfaces, built on Base UI.
      </span>
      <span className="mt-2 flex flex-wrap items-center gap-1">
        {BLOCKS.map((block) => (
          <span
            className="rounded-md bg-muted/70 dark:bg-background/80 px-1.5 py-0.5 text-[10.5px] text-foreground/80 shadow-[0_1px_1px_rgb(0_0_0/6%)]"
            key={block}
          >
            {block}
          </span>
        ))}
        <span className="px-1 text-[10.5px] text-muted-foreground tabular-nums">+50 more</span>
      </span>
    </a>
  );
}
