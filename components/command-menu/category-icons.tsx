import { type ReactNode, useId } from "react";

import { cn } from "@/lib/utils";

type Icon = { cut?: ReactNode; shape: ReactNode; top?: ReactNode };

const CURSOR =
  "M10.4 8.6a.3.3 0 0 1 .4-.3l3.8 1.6a.3.3 0 0 1 0 .6l-1.6.6-.6 1.6a.3.3 0 0 1-.6 0l-1.4-4.1Z";

const ICONS = {
  Shaders: {
    cut: (
      <>
        <circle cx="5.6" cy="5.6" r="1.6" />
        <path
          d="M13.1 7a5.4 5.4 0 0 1-6.1 6.1"
          fill="none"
          stroke="black"
          strokeLinecap="round"
          strokeWidth="1.1"
        />
      </>
    ),
    shape: <circle cx="8" cy="8" r="6.5" />,
  },
  Interfaces: {
    cut: (
      <>
        <circle cx="4.2" cy="5.2" r="0.8" />
        <circle cx="6.4" cy="5.2" r="0.8" />
        <rect height="2.6" rx="1.3" width="5.6" x="3.4" y="8" />
        <path d={CURSOR} stroke="black" strokeLinejoin="round" strokeWidth="2.4" />
      </>
    ),
    shape: <rect height="11" rx="2.5" width="13" x="1.5" y="2.5" />,
    top: <path d={CURSOR} />,
  },
  Carousels: {
    shape: (
      <>
        <rect height="6" rx="1" width="2.6" x="0.8" y="4.5" />
        <rect height="6" rx="1" width="2.6" x="12.6" y="4.5" />
        <rect height="9" rx="1.6" width="6.8" x="4.6" y="3" />
        <circle cx="6.4" cy="14.2" r="0.6" />
        <circle cx="8" cy="14.2" r="0.85" />
        <circle cx="9.6" cy="14.2" r="0.6" />
      </>
    ),
  },
  Arts: {
    shape: (
      <>
        <path d="M7 3c.35 3.1 1.4 4.6 4.5 5-3.1.4-4.15 1.9-4.5 5-.35-3.1-1.4-4.6-4.5-5 3.1-.4 4.15-1.9 4.5-5Z" />
        <path d="M12.5 1.2c.15 1.3.6 1.85 1.9 2-1.3.15-1.75.7-1.9 2-.15-1.3-.6-1.85-1.9-2 1.3-.15 1.75-.7 1.9-2Z" />
        <circle cx="12.7" cy="12.9" r="0.9" />
      </>
    ),
  },
} as const satisfies Record<string, Icon>;

export type CategoryName = keyof typeof ICONS;

export function isCategory(name: string): name is CategoryName {
  return name in ICONS;
}

export function CategoryIcon({
  category,
  className,
}: {
  category: CategoryName;
  className?: string;
}) {
  const id = useId();
  const icon: Icon = ICONS[category];
  return (
    <svg
      aria-hidden="true"
      className={cn("size-4", className)}
      fill="currentColor"
      viewBox="0 0 16 16"
    >
      {icon.cut ? (
        <mask id={id} maskUnits="userSpaceOnUse">
          <rect fill="white" height="16" width="16" />
          <g fill="black">{icon.cut}</g>
        </mask>
      ) : null}
      <g mask={icon.cut ? `url(#${id})` : undefined}>{icon.shape}</g>
      {icon.top}
    </svg>
  );
}
