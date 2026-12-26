import type { SidebarBadgeProps } from "@/types/docs/sidebar-types";

export type ComponentDoc = {
  id: string;
  sketchId: number;
  title: string;
  slug: string;
  eyebrow: string;
  description: string;
  details: {
    title: string;
    body: string;
  }[];
  dependencies: string[];
  installDependencies?: string[];
  cliCommand: string;
  importName: string;
  usage: string;
  files: {
    path: string;
    description?: string;
  }[];
  assets?: {
    path: string;
    description?: string;
  }[];
  sidebarBadge?: SidebarBadgeProps;
};

function githubRegistryItem(slug: string) {
  return `CoDesign-Spa27/skecher-ui/${slug}`;
}

// Keep this list in release order (oldest to newest). Each component's sketchId
// is derived from its position and matches the numbered cover and video assets.
const COMPONENT_DOCS_IN_RELEASE_ORDER: Omit<ComponentDoc, "sketchId">[] = [
  {
    id: "streaming-text",
    title: "Streaming Text",
    slug: "streaming-text",
    eyebrow: "Components",
    description:
      "A soft word-by-word text reveal for hero copy, onboarding moments, empty states, and editorial interfaces that need a polished animated entrance.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("streaming-text"),
    importName: "BlurredText",
    usage: `import { BlurredText } from "@/components/ui/streaming-text";

export default function StreamingTextExample() {
  return (
    <BlurredText
      as="h2"
      text="Build interfaces that feel as good as they look."
      className="max-w-3xl text-4xl font-semibold tracking-tight"
      wordClassName="mr-[0.25em]"
      staggerChildren={0.05}
      delayChildren={0.1}
      duration={0.3}
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/streaming-text.tsx",
        description: "Animated text component",
      },
    ],
  },
  {
    id: "text-morphing",
    title: "Morphing Text",
    slug: "text-morphing",
    eyebrow: "Components",
    description:
      "A text morphing effect for hero copy, onboarding moments, empty states, and editorial interfaces that need a polished animated entrance.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("text-morphing"),
    importName: "MorphingText",
    usage: `import { MorphingText } from "@/components/ui/text-morphing";

const statusMessages = [
  "Analyzing your workspace...",
  "Finding useful patterns...",
  "Preparing your answer...",
];

export default function MorphingTextExample() {
  return (
    <MorphingText
      texts={statusMessages}
      interval={2400}
      className="text-3xl font-semibold tracking-tight"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/text-morphing.tsx",
        description: "Morphing text component",
      },
    ],
  },
  {
    id: "liquid-glass-social",
    title: "Liquid Glass Social",
    slug: "liquid-glass-social",
    eyebrow: "Components",
    description: "A polished animated UI primitive for expressive product interfaces.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("liquid-glass-social"),
    importName: "Social",
    usage: `import { Social } from "@/components/ui/liquid-glass-social";

export default function SocialLinksExample() {
  return (
    <div className="flex min-h-64 items-center justify-center">
      <Social />
    </div>
  );
}`,
    files: [
      {
        path: "components/ui-components/liquid-glass-social.tsx",
        description: "Liquid Glass Social component",
      },
    ],
  },
  {
    id: "image-glide",
    title: "Image Glide",
    slug: "image-glide",
    eyebrow: "Components",
    description:
      "A clean image interaction component with pointer depth, soft image transitions, and a compact thumbnail rail.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("image-glide"),
    importName: "ImageGlide",
    usage: `"use client";

import { useState } from "react";

import { ImageGlide } from "@/components/ui/image-glide";

const images = [
  {
    src: "/images/gallery/forest.jpg",
    alt: "Sunlight passing through a green forest",
    title: "Morning light",
    description: "A quiet trail at the start of the day.",
  },
  {
    src: "/images/gallery/coast.jpg",
    alt: "Rocky coastline beside a blue sea",
    title: "Open coast",
    description: "Wind and water shaping the shoreline.",
  },
  {
    src: "/images/gallery/desert.jpg",
    alt: "Soft desert dunes at sunset",
    title: "Last glow",
    description: "Warm light settling over the dunes.",
  },
];

export default function ImageGlideExample() {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <section aria-label="Featured photography">
      <ImageGlide
        images={images}
        initialIndex={activeIndex}
        onIndexChange={setActiveIndex}
        className="mx-auto max-w-5xl"
      />
    </section>
  );
}`,
    files: [
      {
        path: "components/ui-components/image-glide.tsx",
        description: "Image Glide component",
      },
    ],
  },

  {
    id: "image-density-grid",
    title: "Image Density Grid",
    slug: "image-density-grid",
    eyebrow: "Components",
    description:
      "A percentage-controlled image grid that reflows every frame into a denser or sparser layout with layout motion, soft blur, and a temporary glow during density changes.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("image-density-grid"),
    importName: "ImageDensityGrid",
    usage: `import { ImageDensityGrid } from "@/components/ui/image-density-grid";

const images = [
  { id: "one", src: "/images/gallery/one.jpg", alt: "Abstract blue artwork" },
  { id: "two", src: "/images/gallery/two.jpg", alt: "Red architectural detail" },
  { id: "three", src: "/images/gallery/three.jpg", alt: "Green landscape" },
  { id: "four", src: "/images/gallery/four.jpg", alt: "Monochrome portrait" },
];

export default function ImageDensityGridExample() {
  return (
    <ImageDensityGrid
      images={images}
      options={[20, 40, 80, 120]}
      initialPercent={40}
      title="Browse the collection"
      gridMaxHeight="42rem"
      showControls
      padded
      className="mx-auto max-w-6xl"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/image-density-grid.tsx",
        description: "Image Density Grid component",
      },
    ],
  },
  {
    id: "morphing-action-dock",
    title: "Morphing Action Dock",
    slug: "morphing-action-dock",
    eyebrow: "Components",
    description:
      "A floating action dock that merges into one compact surface and splits into contextual actions on hover, focus, or pin.",
    details: [],
    dependencies: ["react", "motion", "lucide-react"],
    installDependencies: ["motion", "lucide-react"],
    cliCommand: githubRegistryItem("morphing-action-dock"),
    importName: "MorphingActionDock",
    usage: `"use client";

import { Compass, Feather, FlameKindling } from "lucide-react";

import { MorphingActionDock } from "@/components/ui/morphing-action-dock";

const actions = [
  {
    id: "explore",
    label: "Explore",
    icon: Compass,
    tone: "from-slate-950 via-slate-800 to-slate-700",
    eyebrow: "Find direction",
    paragraph: "Move from a broad idea to a clear next step.",
    cue: "Explore the workspace",
  },
  {
    id: "write",
    label: "Write",
    icon: Feather,
    tone: "from-neutral-950 via-neutral-800 to-stone-700",
    eyebrow: "Shape the draft",
    paragraph: "Turn the selected direction into useful copy.",
    cue: "Start a new draft",
  },
  {
    id: "launch",
    label: "Launch",
    icon: FlameKindling,
    tone: "from-zinc-950 via-zinc-800 to-orange-950",
    eyebrow: "Ship with confidence",
    paragraph: "Review the final details and publish your work.",
    cue: "Prepare the release",
  },
];

export default function MorphingActionDockExample() {
  return (
    <MorphingActionDock
      items={actions}
      defaultActiveId="explore"
      className="mx-auto max-w-4xl"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/morphing-action-dock.tsx",
        description: "Morphing Action Dock component",
      },
    ],
  },
  {
    id: "gooey-toolbar",
    title: "Gooey Toolbar",
    slug: "gooey-toolbar",
    eyebrow: "Components",
    description: "A polished animated UI primitive for expressive product interfaces.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion", "nucleo-ui-essential-fill-duo-18", "tailwind-merge", "clsx"],
    cliCommand: githubRegistryItem("gooey-toolbar"),
    importName: "GooeyToolbar",
    usage: `import { GooeyToolbar } from "@/components/ui/gooey-toolbar";

export default function GooeyToolbarExample() {
  return (
    <div className="flex min-h-96 items-center justify-center">
      <GooeyToolbar
        defaultVariant="amoeba"
        showVariantToggle
        className="w-full max-w-xl"
      />
    </div>
  );
}`,
    files: [
      {
        path: "components/ui-components/gooey-toolbar.tsx",
        description: "Gooey Toolbar component",
      },
    ],
  },
  {
    id: "dock",
    title: "Dock",
    slug: "dock",
    eyebrow: "Components",
    description:
      "A macOS-style magnifying dock powered by shared motion values and spring-smoothed icon sizing.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("dock"),
    importName: "Dock",
    usage: `"use client";

import { Bell, Home, Search, Settings } from "lucide-react";

import { Dock } from "@/components/ui/dock";

const iconClassName = "size-full";

export default function DockExample() {
  return (
    <Dock
      items={[
        { id: "home", label: "Home", icon: <Home className={iconClassName} /> },
        { id: "search", label: "Search", icon: <Search className={iconClassName} /> },
        {
          id: "notifications",
          label: "Notifications",
          icon: <Bell className={iconClassName} />,
          onClick: () => window.alert("Notifications opened"),
        },
        { id: "settings", label: "Settings", icon: <Settings className={iconClassName} /> },
      ]}
      baseSize={44}
      maxSize={76}
      influence={130}
      className="mx-auto"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/dock.tsx",
        description: "Magnifying dock component",
      },
    ],
  },
  {
    id: "liquid-morphology-slideshow",
    title: "Liquid Morphology",
    slug: "liquid-morphology-slideshow",
    eyebrow: "Components",
    description:
      "A WebGL image slideshow for landing-page backgrounds with liquid glass, frost, ripple, plasma, and timeshift shader transitions.",
    details: [],
    dependencies: ["react"],
    cliCommand: githubRegistryItem("liquid-morphology-slideshow"),
    importName: "LiquidMorphologySlideshow",
    usage: `import { LiquidMorphologySlideshow } from "@/components/ui/liquid-morphology-slideshow";

const slides = [
  {
    title: "Northern light",
    src: "/images/slides/northern-light.jpg",
    alt: "Green aurora over a mountain range",
    category: "Expedition",
    description: "Field journal",
  },
  {
    title: "Open water",
    src: "/images/slides/open-water.jpg",
    alt: "Sunlight reflecting across the ocean",
    category: "Travel",
    description: "Coastal study",
  },
];

export default function LiquidMorphologyExample() {
  return (
    <LiquidMorphologySlideshow
      slides={slides}
      effect="ripple"
      autoPlay
      interval={5000}
      transitionDuration={1.8}
      initialIndex={0}
      brandName="Northstar"
      navItems={[
        { label: "Work", href: "#work" },
        { label: "About", href: "#about" },
      ]}
      kicker="Selected journeys"
      headline="Stories shaped by light and motion."
      description="A cinematic collection of landscapes from around the world."
      ctaLabel="Explore the journal"
      ctaHref="#journal"
      clickToAdvance
      keyboardControls
      className="h-[42rem]"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/liquid-morphology-slideshow.tsx",
        description: "Liquid Morphology Slideshow component",
      },
    ],
  },
  {
    id: "magazine-scroller",
    title: "Magazine Scroller",
    slug: "magazine-scroller",
    eyebrow: "Components",
    description: "A polished animated UI primitive for expressive product interfaces.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: [],
    cliCommand: githubRegistryItem("magazine-scroller"),
    importName: "MagazineScroller",
    usage: `import { MagazineScroller } from "@/components/ui/magazine-scroller";

const covers = [
  { src: "/images/covers/edition-01.jpg", alt: "Edition 01 magazine cover" },
  { src: "/images/covers/edition-02.jpg", alt: "Edition 02 magazine cover" },
  { src: "/images/covers/edition-03.jpg", alt: "Edition 03 magazine cover" },
  { src: "/images/covers/edition-04.jpg", alt: "Edition 04 magazine cover" },
];

export default function MagazineScrollerExample() {
  return (
    <MagazineScroller
      images={covers}
      cardWidth={180}
      cardHeight={264}
      gap={32}
      slices={9}
      height={640}
      wheelSpeed={1.1}
      dragSpeed={1.1}
      bendStrength={82}
      maxBend={96}
      lockWheel={false}
      className="w-full"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/magazine-scroller.tsx",
        description: "Magazine Scroller component",
      },
    ],
  },
  {
    id: "ai-chat-box",
    title: "Ai Chat Box",
    slug: "ai-chat-box",
    eyebrow: "Components",
    description:
      "A morphing AI chat composer with configurable models, actions, messages, labels, and controlled state hooks.",
    details: [],
    dependencies: ["react", "lucide-react", "motion"],
    installDependencies: ["lucide-react", "motion"],
    cliCommand: githubRegistryItem("ai-chat-box"),
    importName: "AiChatBox",
    usage: `"use client";

import { Brain, Sparkles, Zap } from "lucide-react";
import { useState } from "react";

import {
  AiChatBox,
  type AiChatMessage,
  type AiChatModel,
} from "@/components/ui/ai-chat-box";

const models: AiChatModel[] = [
  {
    id: "balanced",
    name: "Balanced",
    description: "Useful for most everyday tasks",
    capability: "General",
    icon: Sparkles,
  },
  {
    id: "reasoning",
    name: "Reasoning",
    description: "Best for complex planning",
    capability: "Deep",
    icon: Brain,
  },
  {
    id: "fast",
    name: "Fast",
    description: "Quick drafts and summaries",
    capability: "Quick",
    icon: Zap,
  },
];

export default function AiChatBoxExample() {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);

  return (
    <AiChatBox
      models={models}
      messages={messages}
      onMessagesChange={setMessages}
      defaultSelectedModelId="balanced"
      onSend={(message, model) => {
        console.info("Send", message.text, "with", model?.name);
      }}
      labels={{
        empty: "What can I help you build?",
        input: "Describe your idea",
        send: "Send message",
      }}
      maxLength={2000}
      submitOnEnter
      className="mx-auto max-w-3xl"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/ai-chat-box.tsx",
        description: "Ai Chat Box component",
      },
    ],
  },
  {
    id: "ai-orb",
    title: "AI Orb",
    slug: "ai-orb",
    eyebrow: "Components",
    description:
      "A responsive circular Three.js plasma orb with a configurable surface, strand shape, motion, and pointer-driven depth.",
    details: [],
    dependencies: ["react"],
    installDependencies: [],
    cliCommand: githubRegistryItem("ai-orb"),
    importName: "AiOrb",
    usage: `import { AiOrb } from "@/components/ui/ai-orb";

export default function AiOrbExample() {
  return (
    <div className="flex min-h-96 items-center justify-center bg-neutral-950 p-8">
      <AiOrb
        ariaLabel="Animated purple and cyan AI plasma orb"
        backgroundColor="#090A0F"
        primaryColor="#A855F7"
        secondaryColor="#06B6D4"
        intensity={1.25}
        strandWidth={0.5}
        twist={5}
        speed={0.45}
        pointerStrength={1}
        interactive
        className="w-[min(80vw,22rem)]"
      />
    </div>
  );
}`,
    files: [
      {
        path: "components/ui-components/ai-orb.tsx",
        description: "AI Orb component",
      },
    ],
  },
  {
    id: "dither-credit-card",
    title: "Dither Credit Card",
    slug: "dither-credit-card",
    eyebrow: "Components",
    description:
      "A responsive payment card with an animated two-color dither field, selectable pointer physics, and carefully scaled card details.",
    details: [],
    dependencies: ["react", "@paper-design/shaders-react", "motion"],
    installDependencies: ["@paper-design/shaders-react", "motion"],
    cliCommand: githubRegistryItem("dither-credit-card"),
    importName: "DitherCreditCard",
    usage: `import { DitherCreditCard } from "@/components/ui/dither-credit-card";

export default function DitherCreditCardExample() {
  return (
    <div className="flex min-h-96 items-center justify-center p-6">
      <DitherCreditCard className="w-full max-w-[605px]" />
    </div>
  );
}`,
    files: [
      {
        path: "components/ui-components/dither-credit-card.tsx",
        description: "Dither Credit Card component",
      },
    ],
  },
  {
    id: "snap-text",
    title: "Snap Text",
    slug: "snap-text",
    eyebrow: "Components",
    description:
      "A spring-driven scroll-snap narrative with a transitioning portrait prefix, curved outlined rows, and a compact sequence counter.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("snap-text"),
    importName: "SnapText",
    usage: `"use client";

import { useState } from "react";

import { SnapText } from "@/components/ui/snap-text";

const steps = [
  "Research the problem.",
  "Shape the direction.",
  "Build the system.",
  "Test every detail.",
];

const images = [
  "/images/process/research.jpg",
  "/images/process/direction.jpg",
  "/images/process/build.jpg",
  "/images/process/test.jpg",
];

const colors = ["#8CD7C0", "#FFD873", "#FF5768", "#6C89C5"];

export default function SnapTextExample() {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <SnapText
      items={steps}
      images={images}
      colors={colors}
      initialIndex={0}
      onIndexChange={setActiveIndex}
      prefix={
        <span className="font-mono text-sm text-neutral-500">
          {String(activeIndex + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
        </span>
      }
      itemHeight={96}
      indent={28}
      inactiveColor="#737373"
      spring={{ stiffness: 280, damping: 30, mass: 0.8 }}
      className="h-[42rem]"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/snap-text.tsx",
        description: "Snap Text component",
      },
    ],
  },
  {
    id: "scroll-reveal-text",
    title: "Scroll Reveal Text",
    slug: "scroll-reveal-text",
    eyebrow: "Components",
    description:
      "A sticky scroll narrative that progressively fills muted multiline text with a crisp foreground color using clip-path.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("scroll-reveal-text"),
    importName: "ScrollRevealText",
    usage: `import { ScrollRevealText } from "@/components/ui/scroll-reveal-text";

const lines = [
  "Design should guide attention.",
  "Motion should explain change.",
  "Every detail should feel intentional.",
];

export default function ScrollRevealTextExample() {
  return (
    <ScrollRevealText
      lines={lines}
      className="min-h-[260svh]"
      textClassName="max-w-5xl"
      mutedClassName="text-neutral-700"
      revealClassName="text-white"
      physics={{ stiffness: 180, damping: 24, mass: 0.8 }}
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/scroll-reveal-text.tsx",
        description: "Scroll Reveal Text component",
      },
    ],
  },
  {
    id: "sliding-panel",
    title: "Sliding Panel",
    slug: "sliding-panel",
    eyebrow: "Components",
    description:
      "A generic keyed-content viewport for direction-aware transitions between tabs, steps, filters, or any ordered React view.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("sliding-panel"),
    importName: "SlidingPanel",
    usage: `"use client";

import { type ComponentProps, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import {
  SlidingPanel,
  type SlidingPanelDirection,
} from "@/components/ui/sliding-panel";
import { cn } from "@/lib/utils";

type PanelIndex = 0 | 1;

const OVERVIEW_BARS = [34, 58, 45, 76, 62, 88, 70, 96] as const;
const ACTIVITY_ROWS = [82, 68, 76, 58] as const;

function LoadingBar({ className, ...props }: ComponentProps<typeof Skeleton>) {
  return (
    <Skeleton
      aria-hidden="true"
      className={cn("motion-reduce:animate-none", className)}
      {...props}
    />
  );
}

function OverviewSkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid h-full grid-cols-[5rem_minmax(0,1fr)] bg-background sm:grid-cols-[9rem_minmax(0,1fr)]"
    >
      <span className="sr-only">Loading overview</span>

      <aside className="flex flex-col border-r border-border/70 bg-muted/35 p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <LoadingBar className="size-7 shrink-0 rounded-lg bg-foreground/12" />
          <LoadingBar className="hidden h-3 w-16 bg-foreground/10 sm:block" />
        </div>

        <div className="mt-7 space-y-3">
          {["w-full", "w-4/5", "w-11/12", "w-3/4"].map((width) => (
            <div className="flex items-center gap-2.5" key={width}>
              <LoadingBar className="size-4 shrink-0 rounded bg-foreground/8" />
              <LoadingBar
                className={cn("hidden h-2.5 bg-foreground/8 sm:block", width)}
              />
            </div>
          ))}
        </div>

        <LoadingBar className="mt-auto size-7 rounded-full bg-foreground/10" />
      </aside>

      <main className="min-w-0 overflow-hidden p-4 sm:p-5">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <LoadingBar className="h-4 w-28 bg-foreground/12" />
            <LoadingBar className="h-2.5 w-40 bg-foreground/7" />
          </div>
          <LoadingBar className="size-8 rounded-full bg-foreground/8" />
        </div>

        <div className="mt-7 flex h-32 items-end gap-2 border-b border-border/70 pb-px sm:h-40 sm:gap-3">
          {OVERVIEW_BARS.map((height) => (
            <LoadingBar
              className="min-w-0 flex-1 rounded-b-none bg-foreground/9"
              key={height}
              style={{ height: height + "%" }}
            />
          ))}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-5 sm:grid-cols-3">
          {[72, 54, 80].map((width) => (
            <div className="space-y-2" key={width}>
              <LoadingBar className="h-2.5 w-14 bg-foreground/7" />
              <LoadingBar
                className="h-5 bg-foreground/11"
                style={{ width: width + "%" }}
              />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

function ActivitySkeleton() {
  return (
    <div
      aria-busy="true"
      className="grid h-full bg-background sm:grid-cols-[minmax(0,1fr)_10rem]"
    >
      <span className="sr-only">Loading activity</span>

      <main className="min-w-0 p-4 sm:p-5">
        <div className="space-y-2">
          <LoadingBar className="h-4 w-28 bg-foreground/12" />
          <LoadingBar className="h-2.5 w-40 bg-foreground/7" />
        </div>

        <div className="mt-7 space-y-5">
          {ACTIVITY_ROWS.map((width, index) => (
            <div className="relative flex gap-3" key={width}>
              {index < ACTIVITY_ROWS.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="absolute left-[0.9375rem] top-8 h-[calc(100%+0.5rem)] w-px bg-border/80"
                />
              ) : null}
              <LoadingBar className="relative z-10 size-8 shrink-0 rounded-full bg-foreground/10" />
              <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                <div className="flex items-center gap-2">
                  <LoadingBar className="h-2.5 w-20 bg-foreground/11" />
                  <LoadingBar className="h-2 w-10 bg-foreground/6" />
                </div>
                <LoadingBar
                  className="h-2.5 bg-foreground/8"
                  style={{ width: width + "%" }}
                />
                <LoadingBar className="h-2.5 w-3/5 bg-foreground/6" />
              </div>
            </div>
          ))}
        </div>
      </main>

      <aside className="hidden border-l border-border/70 bg-muted/25 p-4 sm:block">
        <LoadingBar className="h-3 w-20 bg-foreground/11" />
        <div className="mt-5 flex -space-x-2">
          {["ava", "ben", "cy", "dia"].map((avatar) => (
            <LoadingBar
              className="size-8 rounded-full border-2 border-background bg-foreground/10"
              key={avatar}
            />
          ))}
        </div>
        <div className="mt-8 space-y-3">
          {[72, 92, 64, 80].map((width) => (
            <div className="space-y-1.5" key={width}>
              <LoadingBar
                className="h-2 bg-foreground/6"
                style={{ width: width + "%" }}
              />
              <LoadingBar className="h-2.5 w-2/5 bg-foreground/10" />
            </div>
          ))}
        </div>
        <LoadingBar className="mt-8 h-16 w-full bg-foreground/7" />
      </aside>
    </div>
  );
}

const PANELS = [
  { label: "Overview", Content: OverviewSkeleton },
  { label: "Activity", Content: ActivitySkeleton },
] as const;

export default function SlidingPanelExample() {
  const [{ active, direction }, setNavigation] = useState<{
    active: PanelIndex;
    direction: SlidingPanelDirection;
  }>({
    active: 0,
    direction: 1,
  });

  function selectPanel(next: PanelIndex) {
    setNavigation((current) => {
      if (next === current.active) return current;

      return {
        active: next,
        direction: next > current.active ? 1 : -1,
      };
    });
  }

  const ActivePanel = PANELS[active].Content;

  return (
    <div className="w-full max-w-2xl space-y-2">
      <div aria-label="Preview layout" className="flex gap-1" role="group">
        {PANELS.map((panel, index) => (
          <button
            aria-pressed={active === index}
            className="rounded-md px-3 py-1.5 text-sm aria-pressed:bg-muted"
            key={panel.label}
            onClick={() => selectPanel(index as PanelIndex)}
            type="button"
          >
            {panel.label}
          </button>
        ))}
      </div>

      <SlidingPanel
        activeKey={active}
        className="h-[24rem] rounded-xl border"
        direction={direction}
      >
        <ActivePanel />
      </SlidingPanel>
    </div>
  );
}`,
    files: [
      {
        path: "components/ui-components/sliding-panel.tsx",
        description: "Sliding Panel component",
      },
    ],
  },
  {
    id: "interactive-grid-hero",
    title: "Interactive Grid Hero",
    slug: "interactive-grid-hero",
    eyebrow: "Components",
    description:
      "A full-page field of responsive square cells that softly round and brighten within a focused radius around the cursor.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("interactive-grid-hero"),
    importName: "InteractiveGridHero",

    usage: `import { InteractiveGridHero } from "@/components/ui/interactive-grid-hero";

export default function InteractiveGridHeroExample() {
  return (
    <InteractiveGridHero
      cellSize={72}
      gap={4}
      proximity={4.35}
      effects={{
        cornerRadius: 20,
        inset: 5.5,
        restingOpacity: 0.72,
      }}
      spring={{ stiffness: 520, damping: 38, mass: 1 }}
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/interactive-grid-hero.tsx",
        description: "Interactive Grid Hero component",
      },
    ],
  },
  {
    id: "morph-stack",
    title: "Morph Stack",
    slug: "morph-stack",
    eyebrow: "Components",
    description:
      "A composable three-plate stack that fans into a spring-driven perspective view on hover.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("morph-stack"),
    importName: "MorphStack",

    usage: `import { MorphStack } from "@/components/ui/morph-stack";
import { BackPlate, FrontPlate, MiddlePlate } from "./plates";

export default function MorphStackExample() {
  return (
    <MorphStack
      backPlate={<BackPlate />}
      middlePlate={<MiddlePlate />}
      frontPlate={<FrontPlate />}
      motion={{
        perspective: 900,
        stack: { rotateX: 58, rotateZ: -42, scale: 1.06 },
        front: { active: { x: -14, y: 20, z: 72 } },
        back: { active: { x: 0, y: 0, z: -76 } },
        delays: { front: 0.1, back: 0.2 },
      }}
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/morph-stack.tsx",
        description: "Morph Stack component",
      },
    ],
  },
  {
    id: "expandable-mobile-nav",
    title: "Expandable Mobile Nav",
    slug: "expandable-mobile-nav",
    eyebrow: "Components",
    description:
      "A bottom-anchored navigation shell with expandable labels and composable per-item panels.",
    details: [],
    dependencies: [
      "react",
      "motion",
      "nucleo-ui-essential-fill-18",
      "nucleo-ui-essential-fill-duo-18",
    ],
    installDependencies: [
      "motion",
      "nucleo-ui-essential-fill-18",
      "nucleo-ui-essential-fill-duo-18",
    ],
    cliCommand: githubRegistryItem("expandable-mobile-nav"),
    importName: "ExpandableMobileNav",

    usage: `"use client";

import Image from "next/image";
import { IconUnorderedListFill18 } from "nucleo-ui-essential-fill-18";
import {
  IconBellFillDuo18,
  IconBookmarkFillDuo18,
  IconCloudFillDuo18,
  IconGear2FillDuo18,
  IconHouse5FillDuo18,
  IconLifeRingFillDuo18,
  IconMsgsFillDuo18,
  IconUserFillDuo18,
  IconUserLaptopFillDuo18,
} from "nucleo-ui-essential-fill-duo-18";

import {
  ExpandableMobileNav,
  type ExpandableMobileNavEntry,
} from "@/components/ui/expandable-mobile-nav";

const expandedNavItems: readonly ExpandableMobileNavEntry[] = [
  { id: "profile", label: "Profile", icon: IconUserFillDuo18 },
  { id: "messages", label: "Messages", icon: IconMsgsFillDuo18 },
  { id: "saved", label: "Saved", icon: IconBookmarkFillDuo18 },
  { id: "help", label: "Help", icon: IconLifeRingFillDuo18 },
];

function ProfileCard() {
  return (
    <div className="mx-2 mt-2 rounded-xl bg-muted/70 p-2.5">
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          <Image
            src="/pfp.png"
            alt="Sandeep Singh's profile"
            width={48}
            height={48}
            className="size-12 rounded-lg object-cover ring-1 ring-black/10 dark:ring-white/10"
          />
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full bg-emerald-500 ring-2 ring-muted"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">Sandeep Singh</p>
          <p className="truncate text-xs text-muted-foreground">@sandeepsingh</p>
        </div>

        <span className="rounded-md bg-background px-2 py-1 text-[10px] font-medium text-muted-foreground shadow-sm">
          Personal
        </span>
      </div>

      <div className="mt-2 rounded-lg bg-background/70 px-2.5 py-2">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Manage your account, preferences, and personal information.
        </p>
      </div>
    </div>
  );
}

const navItems: readonly ExpandableMobileNavEntry[] = [
  { id: "user", label: "User", icon: IconUserLaptopFillDuo18 },
  { id: "dashboard", label: "Dashboard", icon: IconHouse5FillDuo18 },
  { id: "notifications", label: "Notifications", icon: IconBellFillDuo18 },
  { id: "settings", label: "Settings", icon: IconGear2FillDuo18 },
  { id: "security", label: "Security", icon: IconCloudFillDuo18 },
  { id: "more", label: "More", icon: IconUnorderedListFill18 },
];

export default function ExpandableMobileNavExample() {
  return (
    <ExpandableMobileNav
      navItems={navItems}
      expandedPanel={{
        triggerId: "more",
        navItems: expandedNavItems,
      }}
      nestedExpandedPanel={{
        triggerId: "profile",
        content: <ProfileCard />,
      }}
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/expandable-mobile-nav.tsx",
        description: "Generic expandable navigation component",
      },
    ],
    assets: [
      {
        path: "public/pfp.png",
        description: "Add the avatar used by the profile card, or replace it with your own image.",
      },
    ],
  },
  {
    id: "velocity-tabs",
    title: "Velocity Tabs",
    slug: "velocity-tabs",
    eyebrow: "Components",
    description:
      "An accessible tab selector with a spring-driven indicator that stretches and softens in response to movement velocity.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("velocity-tabs"),
    importName: "VelocityTabs",
    usage: `"use client";

import { useState } from "react";

import { VelocityTabs } from "@/components/ui/velocity-tabs";

const tabs = [
  { value: "overview", label: "Overview" },
  { value: "activity", label: "Activity" },
  { value: "settings", label: "Settings" },
] as const;

export default function VelocityTabsExample() {
  const [value, setValue] = useState("overview");

  return (
    <VelocityTabs
      aria-label="Workspace sections"
      tabs={tabs}
      value={value}
      onValueChange={setValue}
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/velocity-tabs.tsx",
        description: "Velocity Tabs component",
      },
    ],
  },
  {
    id: "add-to-cart",
    title: "Add to Cart",
    slug: "add-to-cart",
    eyebrow: "Components",
    description:
      "An interactive product grid with curved add-to-cart flights, a responsive cart stack, and an animated currency total.",
    details: [],
    dependencies: ["react", "next", "motion", "@number-flow/react"],
    installDependencies: ["motion", "@number-flow/react"],
    cliCommand: githubRegistryItem("add-to-cart"),
    importName: "AddToCart",
    usage: `"use client";

import {
  AddToCart,
  type AddToCartImage,
  type AddToCartItem,
} from "@/components/ui/add-to-cart";

const items = [
  { id: 1, image: "/products/one.jpg", price: 150, alt: "Product one" },
  { id: 2, image: "/products/two.jpg", price: 360, alt: "Product two" },
] satisfies readonly AddToCartItem[];

const images = [
  { src: "/campaign/one.jpg", alt: "Limited edition product one" },
  "/campaign/two.jpg",
] satisfies readonly AddToCartImage[];

export default function AddToCartExample() {
  return (
    <AddToCart
      items={items}
      images={images}
      currency="USD"
      locale="en-US"
      initialItems={[2]}
      layout={{ columns: 2, gap: "roomy", stackLimit: 4 }}
      motion={{ duration: 0.58, strength: 0.32, peak: 0.42 }}
      onCartChange={(cartItems, total) => {
        console.log({ cartItems, total });
      }}
      className="mx-auto"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/add-to-cart.tsx",
        description: "Interactive Add to Cart component",
      },
    ],
    assets: [
      {
        path: "public/images/add-to-cart/image1.png through image8.png",
        description:
          "Default demo artwork; optional when custom images or item image paths are used",
      },
    ],
  },
  {
    id: "apple-mail-tabs",
    title: "Apple Mail Tabs",
    slug: "apple-mail-tabs",
    eyebrow: "Components",
    description:
      "A colorful mail category selector inspired by Apple Mail, with compact inactive tabs and an expanded active label.",
    details: [],
    dependencies: ["react", "lucide-react", "motion"],
    installDependencies: ["lucide-react", "motion"],
    cliCommand: githubRegistryItem("apple-mail-tabs"),
    importName: "AppleMailTabs",
    usage: `"use client";

import { Bell, Newspaper, ShoppingBag } from "lucide-react";
import { useState } from "react";

import { AppleMailTabs } from "@/components/ui/apple-mail-tabs";

const tabs = [
  {
    value: "news",
    label: "News",
    icon: Newspaper,
    activeBackgroundClassName: "bg-[#0a84ff]",
    activeTextClassName: "text-white",
  },
  {
    value: "orders",
    label: "Orders",
    icon: ShoppingBag,
    activeBackgroundClassName: "bg-[#30d158]",
    activeTextClassName: "text-[#09280f]",
  },
  {
    value: "alerts",
    label: "Alerts",
    icon: Bell,
    activeBackgroundClassName: "bg-[#ff9f0a]",
    activeTextClassName: "text-[#261700]",
  },
] as const;

export default function AppleMailTabsExample() {
  const [value, setValue] = useState("news");

  return (
    <AppleMailTabs
      aria-label="Inbox categories"
      tabs={tabs}
      value={value}
      onValueChange={setValue}
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/apple-mail-tabs.tsx",
        description: "Apple Mail-inspired category tabs component",
      },
    ],
  },
  {
    id: "morph-menu",
    title: "Morph Menu",
    slug: "morph-menu",
    eyebrow: "Components",
    description:
      "A measured action menu that morphs between compact and expanded states with configurable directional movement.",
    details: [],
    dependencies: ["react", "motion", "lucide-react", "react-use-measure"],
    installDependencies: ["motion", "lucide-react", "react-use-measure"],
    cliCommand: githubRegistryItem("morph-menu"),
    importName: "MorphMenu",
    usage: `"use client";

import { MorphMenu, type MorphMenuItem } from "@/components/ui/morph-menu";

const items: readonly MorphMenuItem[] = [
  {
    id: "project",
    title: "New project",
    description: "Start something from scratch",
  },
  {
    id: "document",
    title: "New document",
    description: "Create a blank document",
  },
  {
    id: "import",
    title: "Import",
    description: "Bring something into your workspace",
  },
];

export default function MorphMenuExample() {
  return (
    <div className="flex min-h-96 items-center justify-center">
      <MorphMenu
        direction="top-left"
        items={items}
        onItemSelect={(item) => console.log(item.id)}
      />
    </div>
  );
}`,
    files: [
      {
        path: "components/ui-components/morph-menu.tsx",
        description: "Measured direction-aware morph menu component",
      },
    ],
  },

  {
    id: "spring-slider",
    title: "Spring Slider",
    slug: "spring-slider",
    eyebrow: "Components",
    description:
      "A pill-track slider with a spring-driven fill and thumb, tick markers for each step, and a tooltip that blurs in and out as you drag.",
    details: [],
    dependencies: ["react", "motion", "@number-flow/react"],
    installDependencies: ["motion", "@number-flow/react"],
    cliCommand: githubRegistryItem("spring-slider"),
    importName: "SpringSlider",
    usage: `"use client";

import { useState } from "react";

import { SpringSlider } from "@/components/ui/spring-slider";

export default function SpringSliderExample() {
  const [size, setSize] = useState(16);

  return (
    <SpringSlider
      aria-label="Text size"
      min={12}
      max={28}
      step={4}
      value={size}
      onValueChange={setSize}
      valueText={(value) => \`\${value} pixels\`}
      renderTooltip={(value) => (
        <span style={{ fontSize: \`\${value}px\` }}>Aa</span>
      )}
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/spring-slider.tsx",
        description: "Spring-driven pill slider with tick markers and a blur-fade tooltip",
      },
    ],
  },
  {
    id: "3d-wheel-carousel",
    title: "3D Wheel Carousel",
    slug: "3d-wheel-carousel",
    eyebrow: "Components",
    description:
      "A reusable, drag-controlled 3D card carousel with auto-rotation, keyboard navigation, blur depth, and reduced-motion support.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("3d-wheel-carousel"),
    importName: "WheelCarousel",
    usage: `import Image from "next/image";

import { WheelCarousel } from "@/components/ui/3d-wheel-carousel";

const items = Array.from({ length: 8 }, (_, index) => ({
  id: \`artwork-\${index + 1}\`,
  label: \`Abstract artwork \${index + 1}\`,
  content: (
    <Image
      src={\`/images/WheelScrollCarousel/image\${index + 1}.png\`}
      alt={\`Abstract artwork \${index + 1}\`}
      width={560}
      height={760}
      className="h-full w-full object-cover"
    />
  ),
}));

export default function WheelCarouselExample() {
  return (
    <WheelCarousel
      items={items}
      radius={560}
      autoRotateSpeed={10}
      pauseOnHover
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/3d-wheel-carousel.tsx",
        description: "Reusable 3D wheel carousel component",
      },
    ],
  },
  {
    id: "animated-book",
    title: "Animated Book",
    slug: "animated-book",
    eyebrow: "Components",
    description:
      "A reusable 3D book preview with custom cover art, controlled and uncontrolled states, keyboard interaction, and reduced-motion support.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("animated-book"),
    importName: "AnimatedBook",
    usage: `import { AnimatedBook } from "@/components/ui/animated-book";

export default function AnimatedBookExample() {
  return (
    <AnimatedBook
      coverImage="/images/book-cover.jpg"
      coverImageAlt="A misty mountain landscape"
      aria-label="Preview the field notes book"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/animated-book.tsx",
        description: "Accessible 3D animated book preview",
      },
    ],
  },
  {
    id: "cookie-consent",
    title: "Cookie Consent",
    slug: "cookie-consent",
    eyebrow: "Components",
    description:
      "A paper-and-cobalt cookie notice with an isometric illustration that cracks into matching pieces when you accept or reject.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("cookie-consent"),
    importName: "CookieConsent",
    usage: `"use client";

import { useState } from "react";
import { CookieConsent } from "@/components/ui/cookie-consent";

export default function CookieConsentExample() {
  const [open, setOpen] = useState(true);

  return (
    <CookieConsent
      open={open}
      onOpenChange={setOpen}
      className="fixed bottom-6 right-6 z-50 max-w-[calc(100vw-3rem)]"
      policyHref="/cookie-policy"
      onConsent={(choice) => {
        // Persist choice and update your consent manager here.
        // onOpenChange closes the popup after confirmation.
        console.log(choice);
      }}
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/cookie-consent.tsx",
        description: "Cookie consent notice with Motion break animation",
      },
    ],
  },
  {
    id: "table-of-content",
    title: "Table of Content",
    slug: "table-of-content",
    eyebrow: "Components",
    description:
      "A reading-aware page outline with an animated active marker, expandable subsections, and a progress rail.",
    details: [],
    dependencies: ["react", "motion", "next"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("table-of-content"),
    importName: "DocsToc",
    usage: `"use client";

import { DocsToc } from "@/components/ui/table-of-content";

export default function ArticlePage() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_12rem] gap-8">
      <article>
        <h1>Getting started</h1>
        <h2 id="overview" data-toc>Overview</h2>
        <p>Introduce the topic here.</p>
        <h3 id="installation" data-toc="3">Installation</h3>
        <p>Explain the first step here.</p>
        <h2 id="api" data-toc>API</h2>
        <p>Document the API here.</p>
      </article>
      <DocsToc className="sticky top-24 self-start" />
    </div>
  );
}`,
    files: [
      {
        path: "components/ui-components/table-of-content.tsx",
        description: "Animated table of content with reading progress",
      },
    ],
  },
  {
    id: "gooey-chip-filter",
    title: "Gooey Chip Filter",
    slug: "gooey-chip-filter",
    eyebrow: "Components",
    sidebarBadge: { label: "New", variant: "secondary" },
    description:
      "Multi-select filter chips that fuse into one liquid blob when selected and pinch apart when deselected.",
    details: [
      {
        title: "Two-layer goo",
        body: "Blobs and bridges render in a layer behind an SVG goo filter, while labels sit in a crisp layer on top, so text never blurs.",
      },
      {
        title: "Merges in place",
        body: "Chips stay where they are. Selected neighbours fuse side by side, and across wrapped rows when they sit above one another.",
      },
      {
        title: "Accessible toggles",
        body: "Each chip is a native button with aria-pressed inside a labelled group. Motion is removed when reduced motion is preferred.",
      },
    ],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("gooey-chip-filter"),
    importName: "GooeyChipFilter",
    usage: `"use client";

import { useState } from "react";

import { GooeyChipFilter } from "@/components/ui/gooey-chip-filter";

const items = [
  { id: "design", label: "Design", count: 24 },
  { id: "engineering", label: "Engineering", count: 41 },
  { id: "remote", label: "Remote", count: 33 },
  { id: "contract", label: "Contract", count: 7 },
];

export default function RoleFilters() {
  const [filters, setFilters] = useState<string[]>(["engineering"]);

  return (
    <GooeyChipFilter
      items={items}
      value={filters}
      onValueChange={setFilters}
      label="Filter open roles"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/gooey-chip-filter.tsx",
        description: "Gooey multi-select filter chips",
      },
    ],
  },
  {
    id: "halftone-area-chart",
    title: "Halftone Area Chart",
    slug: "halftone-area-chart",
    eyebrow: "Components",
    sidebarBadge: { label: "New", variant: "secondary" },
    description:
      "An area chart drawn as a halftone, where scrubbing lights a column of dots and stirs the area into ASCII strokes.",
    details: [],
    dependencies: ["react", "motion", "@number-flow/react"],
    installDependencies: ["motion", "@number-flow/react"],
    cliCommand: githubRegistryItem("halftone-area-chart"),
    importName: "HalftoneAreaChart",
    usage: `import type { Format } from "@number-flow/react";

import { HalftoneAreaChart } from "@/components/ui/halftone-area-chart";

const revenue = [
  { label: "Jan", value: 32400 },
  { label: "Feb", value: 21700 },
  { label: "Mar", value: 38900 },
  { label: "Apr", value: 27300 },
  { label: "May", value: 44800 },
  { label: "Jun", value: 19600 },
];

const currency: Format = {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
};

export default function RevenueChart() {
  return (
    <HalftoneAreaChart
      data={revenue}
      format={currency}
      label="Monthly revenue"
      seriesName="Revenue"
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/halftone-area-chart.tsx",
        description: "Halftone area chart with scrubbing and an ASCII flow wake",
      },
    ],
  },
  {
    id: "gooey-tooltip",
    title: "Gooey Tooltip",
    slug: "gooey-tooltip",
    eyebrow: "Components",
    sidebarBadge: { label: "New", variant: "secondary" },
    description:
      "A tooltip that drips out of its trigger, stretching and spreading into shape through an SVG goo filter.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("gooey-tooltip"),
    importName: "GooeyTooltip",
    usage: `import { Copy } from "lucide-react";

import { GooeyTooltip } from "@/components/ui/gooey-tooltip";

export default function CopyAction() {
  return (
    <GooeyTooltip aria-label="Copy" content="Copy link" side="top">
      <Copy aria-hidden="true" />
    </GooeyTooltip>
  );
}`,
    files: [
      {
        path: "components/ui-components/gooey-tooltip.tsx",
        description: "Tooltip that drips out of its trigger with a goo effect",
      },
    ],
  },
  {
    id: "glitch-typewriter",
    title: "Glitch Typewriter",
    slug: "glitch-typewriter",
    eyebrow: "Components",
    sidebarBadge: { label: "New", variant: "secondary" },
    description:
      "A typewriter, automatic or typed by hand, where letters blur in light and every finished word glitches into a heavier weight.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("glitch-typewriter"),
    importName: "GlitchTypewriter",
    usage: `import { GlitchTypewriter } from "@/components/ui/glitch-typewriter";

export default function Hero() {
  return (
    <GlitchTypewriter
      className="text-5xl tracking-tight"
      text={["Every word lands with weight.", "Typed light, settled bold."]}
    />
  );
}

// Or let the reader type:
// <GlitchTypewriter mode="manual" placeholder="Type something…" />`,
    files: [
      {
        path: "components/ui-components/glitch-typewriter.tsx",
        description: "Typewriter with per-word weight glitch",
      },
    ],
  },
  {
    id: "gooey-otp-input",
    title: "Gooey OTP Input",
    slug: "gooey-otp-input",
    eyebrow: "Components",
    description:
      "A one-time code input where a liquid droplet fills each slot, strings the digits together, and fuses them into one pill when the code is complete.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("gooey-otp-input"),
    importName: "GooeyOtpInput",
    usage: `import { useState } from "react";

import { GooeyOtpInput, type GooeyOtpStatus } from "@/components/ui/gooey-otp-input";

export default function VerifyCode() {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<GooeyOtpStatus>("idle");

  return (
    <GooeyOtpInput
      length={6}
      onChange={setValue}
      onComplete={async (code) => setStatus((await verify(code)) ? "success" : "error")}
      status={status}
      value={value}
    />
  );
}`,
    files: [
      {
        path: "components/ui-components/gooey-otp-input.tsx",
        description: "OTP input with a liquid caret and goo-fused slots",
      },
    ],
  },
  {
    id: "deployment-process",
    title: "Deployment Process",
    slug: "deployment-process",
    eyebrow: "Components",
    description:
      "A deck of deployment stages: the running card holds a live dot-matrix track, then slides back into the deck as the next stage rises to the front.",
    details: [],
    dependencies: ["react", "motion", "nucleo-ui-essential-fill-duo-18"],
    installDependencies: ["motion", "nucleo-ui-essential-fill-duo-18"],
    cliCommand: githubRegistryItem("deployment-process"),
    importName: "DeploymentProcess",
    usage: `import { DeploymentProcess } from "@/components/ui/deployment-process";

const stages = [
  { id: "init", label: "Initializing", estimate: 3000 },
  { id: "clone", label: "Cloning", estimate: 2000, logs: ["Cloning github.com/acme/web"] },
  { id: "install", label: "Installing", estimate: 5000 },
  { id: "build", label: "Building", estimate: 8000 },
  { id: "deploy", label: "Deploying", estimate: 4000 },
];

export default function Deployment({ step, status }) {
  return <DeploymentProcess activeIndex={step} stages={stages} status={status} />;
}`,
    files: [
      {
        path: "components/ui-components/deployment-process.tsx",
        description: "Deployment pipeline with a live dot-matrix stage track",
      },
    ],
  },
  {
    id: "halftone-reveal",
    title: "Halftone Reveal",
    slug: "halftone-reveal",
    eyebrow: "Components",
    sidebarBadge: { label: "New", variant: "secondary" },
    description:
      "An image-generation reveal: a metallic halftone flows while the image generates, then the dots develop into the picture and dissolve into the photo.",
    details: [],
    dependencies: ["react"],
    installDependencies: [],
    cliCommand: githubRegistryItem("halftone-reveal"),
    importName: "HalftoneReveal",
    usage: `import { HalftoneReveal } from "@/components/ui/halftone-reveal";

export function GeneratedImage({ url, pending }: { url?: string; pending: boolean }) {
  return (
    <HalftoneReveal
      className="w-72 rounded-2xl"
      aspectRatio="4 / 5"
      src={url}
      alt="Generated image"
      generating={pending} // flows while true; reveals src once false
      metal="silver" // or "gold"
      chroma={0.6} // RGB accent; 0 for pure metal
      cellSize={5}
      scale={1}
      speed={0.4}
      // colors={{ paper: "#a9aeb6", sheen: "#eef0f3", ink: "#17191e", glint: "#ffffff" }}
      onRevealComplete={() => console.log("revealed")}
    />
  );
}

// Remote images need CORS headers so the shader can read them. Without them the photo fades in instead.`,
    files: [
      {
        path: "components/ui-components/halftone-reveal.tsx",
        description: "WebGL halftone that flows while an image generates, then reveals it",
      },
    ],
  },
  {
    id: "validation-cursor",
    title: "Validation Cursor",
    slug: "validation-cursor",
    eyebrow: "Components",
    sidebarBadge: { label: "New", variant: "secondary" },
    description:
      "A form whose submit button sends a selection box flying to the first empty required field, where it merges in as a red error.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("validation-cursor"),
    importName: "ValidationCursorForm",
    usage: `import { ValidationCursorField, ValidationCursorForm } from "@/components/ui/validation-cursor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function SignupForm() {
  return (
    <ValidationCursorForm
      className="flex flex-col gap-4"
      accent="#3b82f6"
      danger="#ef4444"
      onValidSubmit={(data) => console.log(Object.fromEntries(data))}
    >
      <ValidationCursorField label="Full name" name="name" required>
        <Input id="name" name="name" required />
      </ValidationCursorField>
      <ValidationCursorField label="Email" name="email" required>
        <Input id="email" name="email" type="email" required />
      </ValidationCursorField>
      <Button type="submit">Submit</Button>
    </ValidationCursorForm>
  );
}

// Any native control with \`required\` (or minLength, type="email", pattern) is checked in DOM order.
// The invalid control gets aria-invalid="true"; style that state on your inputs.
// Put data-validation-target on a wrapper to make the cursor land on it instead (e.g. a checkbox row).`,
    files: [
      {
        path: "components/ui-components/validation-cursor.tsx",
        description: "Form with a selection cursor that flies to the first invalid field",
      },
    ],
  },
  {
    id: "migration-ledger",
    title: "Migration Ledger",
    slug: "migration-ledger",
    eyebrow: "Components",
    sidebarBadge: { label: "New", variant: "secondary" },
    description:
      "Database migrations on a version rail: a HEAD marker glides to the running file while its SQL types out and its rows count, and a rollback walks the ledger back in reverse.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("migration-ledger"),
    importName: "MigrationLedger",
    usage: `import { MigrationLedger } from "@/components/ui/migration-ledger";

const migrations = [
  {
    id: "0011_create_orders.sql",
    up: "CREATE TABLE orders (id uuid PRIMARY KEY, user_id uuid REFERENCES users);",
    down: "DROP TABLE orders;",
  },
  {
    id: "0012_backfill_order_totals.sql",
    up: "UPDATE orders SET total = subtotal + tax WHERE total IS NULL;",
    down: "UPDATE orders SET total = NULL;",
    rows: 48210,
    duration: 2400,
  },
];

export default function Migrations({ version }: { version: number }) {
  // version = how many migrations should be applied; lower it to roll back.
  return <MigrationLedger migrations={migrations} target={version} />;
}`,
    files: [
      {
        path: "components/ui-components/migration-ledger.tsx",
        description: "Migration runner with a version rail, rolling schema version and rollback",
      },
    ],
  },
  {
    id: "git-merge-flow",
    title: "Git Merge Flow",
    slug: "git-merge-flow",
    eyebrow: "Components",
    sidebarBadge: { label: "New", variant: "secondary" },
    description:
      "A merge queue on dotted rails: several branches fork off main in their own lanes and zip into it one by one, tangling in red on a conflict until it is resolved.",
    details: [],
    dependencies: ["react", "motion"],
    installDependencies: ["motion"],
    cliCommand: githubRegistryItem("git-merge-flow"),
    importName: "GitMergeFlow",
    usage: `import { GitMergeFlow } from "@/components/ui/git-merge-flow";

const branches = [
  {
    name: "feature/checkout",
    commits: [
      { sha: "4f1c9a2", message: "Add cart summary drawer", additions: 184, deletions: 12 },
      { sha: "b83e0d7", message: "Persist cart between sessions", additions: 46, deletions: 3 },
    ],
  },
  {
    name: "feature/promo-codes",
    commits: [{ sha: "e19a6c4", message: "Apply promo codes at checkout" }],
    conflicts: [{ file: "src/cart/totals.ts", hunks: 2 }],
  },
];

export default function Queue({ merging, resolved }: { merging: boolean; resolved: boolean }) {
  return <GitMergeFlow branches={branches} merging={merging} resolved={resolved} />;
}`,
    files: [
      {
        path: "components/ui-components/git-merge-flow.tsx",
        description: "Merge queue on dotted rails with branch lanes, conflict tangle and merge commits",
      },
    ],
  },
];

export const COMPONENT_DOCS: ComponentDoc[] = COMPONENT_DOCS_IN_RELEASE_ORDER.map(
  (component, index) => ({
    ...component,
    sketchId: index + 1,
  }),
);

export function getComponentDoc(slug: string) {
  return COMPONENT_DOCS.find((page) => page.slug === slug);
}
