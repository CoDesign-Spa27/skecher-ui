import * as React from "react";

import { cn } from "@/lib/utils";

export function FrostEdges({ className }: { className?: string }) {
  const id = React.useId().replace(/:/g, "");

  return (
    <svg
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full",
        "[mask-image:radial-gradient(130%_115%_at_50%_42%,transparent_58%,black_100%)]",
        className,
      )}
    >
      <filter height="100%" id={`${id}-frost`} width="100%" x="0" y="0">
        <feTurbulence
          baseFrequency="0.85"
          numOctaves="2"
          result="fine"
          seed="4"
          type="fractalNoise"
        />
        <feTurbulence
          baseFrequency="0.008 0.012"
          numOctaves="3"
          result="patch"
          seed="11"
          type="fractalNoise"
        />
        <feColorMatrix
          in="patch"
          result="patchMask"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.2 0 0 0 -1.1"
        />
        <feColorMatrix
          in="fine"
          result="grain"
          type="matrix"
          values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  4 0 0 0 -2.15"
        />
        <feComposite in="grain" in2="patchMask" operator="in" />
      </filter>
      <rect filter={`url(#${id}-frost)`} height="100%" width="100%" />
    </svg>
  );
}
