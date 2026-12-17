"use client";

import { useReducedMotion } from "motion/react";
import * as React from "react";

import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

const FUR = [11, 18.5, 26, 33.5, 41, 48.5, 56, 63.5, 71];

export function FestiveLogoMark({ className }: { className?: string }) {
  const reduceMotion = useReducedMotion();
  const id = React.useId().replace(/:/g, "");

  return (
    <span className={cn("relative inline-block shrink-0", className)}>
      <LogoMark className="h-full w-full" />

      <svg
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute top-[-44%] left-[-14%] w-[78%] overflow-visible",
          "origin-[40%_85%] -rotate-[10deg]",
          "transition-[rotate,translate] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
          "[@media(hover:hover)_and_(pointer:fine)]:group-hover/logo:-translate-y-[8%] [@media(hover:hover)_and_(pointer:fine)]:group-hover/logo:-rotate-[18deg]",
          "motion-reduce:transition-none",
        )}
        viewBox="0 0 100 84"
      >
        <defs>
          <linearGradient id={`${id}-cloth`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#f0444a" />
            <stop offset="0.55" stopColor="#d02a33" />
            <stop offset="1" stopColor="#8f1820" />
          </linearGradient>
          <radialGradient cx="0.38" cy="0.32" id={`${id}-fluff`} r="0.75">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.7" stopColor="#f2f4f8" />
            <stop offset="1" stopColor="#cdd6e4" />
          </radialGradient>
        </defs>

        <path
          d="M14 62C16 40 30 20 52 13c14-5 28-2 36 7 5 6 7 14 6 24-4-8-10-13-18-14-6 10-8 22-6 32Z"
          fill={`url(#${id}-cloth)`}
        />
        <path d="M76 30c-6 10-8 22-6 32h-9c-.6-12 4.4-24 15-32Z" fill="#7a121a" opacity="0.45" />
        <path
          d="M22 54c2-14 11-27 25-34"
          fill="none"
          opacity="0.35"
          stroke="#ff9a8f"
          strokeLinecap="round"
          strokeWidth="2.2"
        />

        <g>
          {reduceMotion ? null : (
            <animateTransform
              attributeName="transform"
              dur="4.2s"
              keyTimes="0;0.3;0.55;0.8;1"
              repeatCount="indefinite"
              type="rotate"
              values="0 89 36;10 89 36;0 89 36;-6 89 36;0 89 36"
            />
          )}
          <circle cx="94.5" cy="47" fill={`url(#${id}-fluff)`} r="8.6" />
          <circle cx="91.5" cy="44" fill="#ffffff" opacity="0.8" r="2.4" />
        </g>

        <rect fill="#cdd6e4" height="17" rx="8.5" width="70" x="6" y="58" />
        <rect fill={`url(#${id}-fluff)`} height="16" rx="8" width="70" x="6" y="55.5" />
        {FUR.map((cx, index) => (
          <circle
            cx={cx}
            cy={index % 2 ? 57 : 56}
            fill="#fbfcff"
            key={cx}
            r={index % 2 ? 3.4 : 4.2}
          />
        ))}
      </svg>
    </span>
  );
}
