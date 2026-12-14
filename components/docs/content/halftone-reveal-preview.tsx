"use client";

import { type DialConfig, useDialKit } from "dialkit";
import { Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  HalftoneReveal,
  type HalftoneRevealMetal,
} from "@/components/ui-components/halftone-reveal";

const IMAGES = [
  {
    src: "/images/snap-text/i3.jpeg",
    alt: "A backlit figure glowing at the edges, surrounded by blurred streaks of warm light",
    prompt: "backlit figure in streaks of warm light",
  },
  {
    src: "/images/snap-text/i1.jpeg",
    alt: "A man in a pale suit hurrying past a blue doorway, papers flying around him, flowers in the foreground",
    prompt: "man in a pale suit, papers flying, film grain",
  },
  {
    src: "/images/snap-text/i2.jpeg",
    alt: "A figure seen from behind in soft blue haze, with blurred orange lights below",
    prompt: "figure in blue haze above orange lights",
  },
  {
    src: "/images/snap-text/i4.jpeg",
    alt: "A clear cassette tape and earphones on a sunlit sheet",
    prompt: "clear cassette on a sunlit sheet",
  },
];

const GENERATE_MS = 2600;

const HALFTONE_REVEAL_DIALS = {
  look: {
    metal: {
      type: "select",
      options: [
        { value: "silver", label: "Silver" },
        { value: "gold", label: "Gold" },
      ],
      default: "silver",
    },
    chroma: [0.6, 0, 1.5, 0.05],
    interactive: true,
  },
  screen: {
    cellSize: [5, 3, 14, 0.5],
    scale: [1, 0.4, 3, 0.05],
    speed: [0.4, 0, 2, 0.01],
  },
} satisfies DialConfig;

export function HalftoneRevealPreview() {
  const dials = useDialKit("Halftone Reveal", HALFTONE_REVEAL_DIALS, {
    id: "preview-halftone-reveal",
  });
  const [index, setIndex] = useState(0);
  const [generating, setGenerating] = useState(true);
  const [src, setSrc] = useState<string | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);

  // Stand-in for a real generation request: wait, then hand over the next image.
  const generate = useCallback((next: number) => {
    window.clearTimeout(timer.current);
    setGenerating(true);
    timer.current = window.setTimeout(() => {
      setIndex(next);
      setSrc(IMAGES[next].src);
      setGenerating(false);
    }, GENERATE_MS);
  }, []);

  useEffect(() => {
    generate(0);
    return () => window.clearTimeout(timer.current);
  }, [generate]);

  const image = IMAGES[index];
  const upcoming = IMAGES[(index + (src ? 1 : 0)) % IMAGES.length];

  return (
    <div className="flex w-full max-w-xs flex-col gap-3 px-6 py-10">
      <HalftoneReveal
        alt={image.alt}
        aspectRatio="4 / 5"
        cellSize={dials.screen.cellSize}
        chroma={dials.look.chroma}
        className="w-full rounded-2xl shadow-sm ring-1 ring-border"
        generating={generating}
        interactive={dials.look.interactive}
        metal={dials.look.metal as HalftoneRevealMetal}
        scale={dials.screen.scale}
        speed={dials.screen.speed}
        src={src}
      />

      <div className="flex items-center gap-2 pt-5">
        <p className="min-w-0 flex-1 truncate text-muted-foreground text-xs">
          {generating ? upcoming.prompt : image.prompt}
        </p>
        <Button
          disabled={generating}
          onClick={() => generate((index + 1) % IMAGES.length)}
          size="xs"
          variant="secondary"
        >
          <Sparkles />
          Generate
        </Button>
      </div>
    </div>
  );
}
