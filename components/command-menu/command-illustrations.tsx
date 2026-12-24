"use client";

import { motion, useReducedMotion } from "motion/react";

import type { IllustrationName } from "@/components/command-menu/command-data";

type Drawing = {
  strokes: string[];
  accent: string[];
  dots?: [number, number, number][];
};

const DRAWINGS: Record<IllustrationName | "empty", Drawing> = {
  home: {
    strokes: [
      "M26 28Q24 23 30 23L170 22Q177 22 176 28L175 113Q175 119 169 119L31 120Q25 120 25 114Z",
      "M26 40Q100 38 175 39",
      "M58 66Q100 63 142 65",
      "M72 79Q100 77 128 78",
    ],
    accent: ["M84 94Q84 89 89 89L111 89Q116 89 116 94Q116 99 111 99L89 99Q84 99 84 94Z"],
    dots: [
      [34, 31, 2],
      [42, 31, 2],
      [50, 31, 2],
    ],
  },
  gallery: {
    strokes: [
      "M28 28Q27 24 31 24L72 24Q76 24 76 28L76 64Q76 68 72 68L31 68Q27 68 28 64Z",
      "M86 25Q86 23 90 23L112 24Q116 24 116 28L115 64Q115 68 111 68L90 68Q86 67 86 63Z",
      "M126 28Q126 24 130 24L169 23Q173 24 173 28L172 64Q172 68 168 68L130 68Q126 68 126 64Z",
      "M28 81Q28 77 32 77L92 77Q96 77 96 81L95 113Q95 117 91 117L32 117Q28 117 28 113Z",
      "M106 81Q106 77 110 77L168 78Q172 78 172 82L171 113Q171 117 167 117L110 116Q106 116 106 112Z",
    ],
    accent: ["M46 39L60 46L46 53Z"],
  },
  showcase: {
    strokes: [
      "M44 44Q44 38 50 38L130 36Q136 36 136 42L137 98Q137 104 131 104L50 105Q44 105 44 99Z",
      "M60 30Q60 26 64 26L142 25Q148 25 148 30",
      "M148 30L149 90Q149 94 145 94",
      "M56 56Q90 54 124 55",
      "M56 68Q80 67 104 67",
    ],
    accent: [
      "M156 22L159 30L167 31L161 36L163 44L156 40L149 44L151 36L145 31L153 30Z",
      "M58 82Q58 78 62 78L88 78Q92 78 92 82L92 92Q92 96 88 96L62 96Q58 96 58 92Z",
    ],
  },
  branch: {
    strokes: [
      "M60 118C60 90 61 60 60 22",
      "M60 96C60 76 112 82 112 58L112 40",
      "M112 58C112 52 140 50 140 36",
    ],
    accent: [],
    dots: [
      [60, 22, 5],
      [60, 96, 4],
      [112, 40, 5],
      [140, 36, 4],
      [60, 60, 4],
    ],
  },
  theme: {
    strokes: [
      "M100 42A28 28 0 1 0 100.1 42",
      "M100 20L100 30",
      "M100 98L100 108",
      "M60 70L70 70",
      "M130 70L140 70",
      "M72 42L79 49",
      "M121 91L128 98",
      "M72 98L79 91",
      "M121 49L128 42",
    ],
    accent: ["M100 42A28 28 0 0 1 100 98A20 22 0 0 0 100 42Z"],
  },
  dice: {
    strokes: [
      "M100 28L142 48L100 69L58 48Z",
      "M58 48L59 94L100 116L100 69",
      "M142 48L141 94L100 116",
    ],
    accent: [],
    dots: [
      [100, 48, 4],
      [74, 70, 3.5],
      [84, 92, 3.5],
      [116, 72, 3.5],
      [126, 92, 3.5],
    ],
  },
  scroll: {
    strokes: [
      "M56 22L126 22L146 42L146 118Q146 121 143 121L58 121Q55 121 55 118L55 25Q55 22 58 22",
      "M126 22L126 42L146 42",
      "M68 56Q100 54 132 56",
      "M68 68Q95 67 122 68",
      "M68 80Q100 78 132 80",
      "M68 92Q88 91 108 92",
    ],
    accent: ["M152 92L155 100L163 103L155 106L152 114L149 106L141 103L149 100Z"],
  },
  sketch: {
    strokes: [
      "M30 100C46 72 60 116 76 88S104 66 118 90",
      "M118 90L152 40Q156 34 162 38Q168 42 164 48L130 98Z",
      "M118 90L114 108L130 98",
    ],
    accent: ["M152 40Q156 34 162 38Q168 42 164 48L158 44Z"],
  },
  tenon: {
    strokes: [
      "M112 38Q112 34 116 34L168 35Q172 35 172 39L171 104Q171 108 167 108L116 107Q112 107 112 103L112 88L132 88L132 58L112 58Z",
      "M30 52Q30 48 34 48L78 49Q82 49 82 53L82 62M82 90L82 99Q82 103 78 103L34 102Q30 102 30 98Z",
      "M122 34L122 58M122 88L122 107",
    ],
    accent: ["M82 62Q82 60 84 60L100 61Q102 61 102 63L102 88Q102 90 100 90L84 90Q82 90 82 88Z"],
    dots: [
      [44, 75, 2],
      [56, 75, 2],
      [68, 75, 2],
    ],
  },
  empty: {
    strokes: [
      "M86 48A26 26 0 1 0 86.1 48",
      "M104 92L132 120",
      "M76 64Q78 54 88 56Q96 58 92 66Q88 70 86 76",
    ],
    accent: [],
    dots: [[86, 84, 2.6]],
  },
};

export function CommandIllustration({
  name,
  className,
}: {
  name: IllustrationName | "empty";
  className?: string;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const drawing = DRAWINGS[name];
  const draw = (index: number) =>
    reduceMotion
      ? { duration: 0 }
      : {
          opacity: { delay: index * 0.07, duration: 0.01 },
          pathLength: { delay: index * 0.07, duration: 0.7, ease: [0.65, 0, 0.35, 1] as const },
        };
  const settle = drawing.strokes.length * 0.07 + 0.35;

  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 200 140"
    >
      {drawing.strokes.map((d, index) => (
        <motion.path
          animate={{ opacity: 1, pathLength: 1 }}
          d={d}
          initial={{ opacity: 0, pathLength: 0 }}
          key={d}
          stroke="currentColor"
          strokeOpacity={0.78}
          strokeWidth={1.6}
          transition={draw(index)}
        />
      ))}
      {drawing.accent.map((d) => (
        <motion.path
          animate={{ opacity: 1, scale: 1 }}
          d={d}
          fill="var(--command-accent)"
          initial={{ opacity: 0, scale: 0.6 }}
          key={d}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { delay: settle, type: "spring", stiffness: 420, damping: 22 }
          }
        />
      ))}
      {drawing.dots?.map(([cx, cy, r], index) => (
        <motion.circle
          animate={{ opacity: 1, scale: 1 }}
          cx={cx}
          cy={cy}
          fill={index === 0 ? "var(--command-accent)" : "currentColor"}
          initial={{ opacity: 0, scale: 0 }}
          key={`${cx}-${cy}`}
          r={r}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { delay: settle + index * 0.05, type: "spring", stiffness: 520, damping: 24 }
          }
        />
      ))}
    </svg>
  );
}
