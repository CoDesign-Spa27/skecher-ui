import { SIDEBAR_CATEGORIES } from "@/constants/sidebar-options";
import { COMPONENT_DOCS } from "@/lib/docs-content";

export type IllustrationName =
  | "home"
  | "gallery"
  | "showcase"
  | "branch"
  | "theme"
  | "dice"
  | "scroll"
  | "sketch"
  | "tenon";

export type CommandAction = "theme" | "random";

export type CommandItem = {
  id: string;
  kind: "component" | "page" | "action";
  group: string;
  title: string;
  description: string;
  keywords: string;
  illustration: IllustrationName;
  href?: string;
  external?: boolean;
  action?: CommandAction;
  sketchId?: number;
  badge?: string;
  install?: string;
};

const docsBySlug = new Map(COMPONENT_DOCS.map((doc) => [doc.slug, doc]));

export function buildCommandItems(): CommandItem[] {
  const components = SIDEBAR_CATEGORIES.flatMap((category) =>
    category.items.flatMap((item): CommandItem[] => {
      const slug = item.url?.replace("/docs/", "") ?? "";
      const doc = docsBySlug.get(slug);
      if (!doc) return [];
      return [
        {
          badge: doc.sidebarBadge?.label,
          description: doc.description,
          group: category.title,
          href: `/docs/${doc.slug}`,
          id: `component:${doc.slug}`,
          illustration: "sketch",
          install: `npx shadcn@latest add ${doc.cliCommand}`,
          keywords: `${doc.slug} ${category.title} ${doc.dependencies.join(" ")} ${doc.description}`,
          kind: "component",
          sketchId: doc.sketchId,
          title: doc.title,
        },
      ];
    }),
  );

  const pages: CommandItem[] = [
    {
      description: "The landing page, with the hero and the latest sketches.",
      group: "Pages",
      href: "/",
      id: "page:home",
      illustration: "home",
      keywords: "landing start index hero",
      kind: "page",
      title: "Home",
    },
    {
      description: "Every sketch in one wall of looping previews.",
      group: "Pages",
      href: "/docs",
      id: "page:gallery",
      illustration: "gallery",
      keywords: "docs components library browse all videos",
      kind: "page",
      title: "All sketches",
    },
    {
      description: "Products and sites built with Skecher components.",
      group: "Pages",
      href: "/docs/project-showcase",
      id: "page:showcase",
      illustration: "showcase",
      keywords: "projects examples built with",
      kind: "page",
      title: "Project showcase",
    },
    {
      description: "The whole library as plain text, ready to hand to an LLM.",
      external: true,
      group: "Pages",
      href: "/llms-full.txt",
      id: "page:llms",
      illustration: "scroll",
      keywords: "llms ai text context prompt",
      kind: "page",
      title: "llms-full.txt",
    },
    {
      description:
        "The agentic UI system: composers, tool calls, reasoning, diffs and more. Design references for AI interfaces.",
      external: true,
      group: "Pages",
      href: "https://tenonui.xyz/?ref=skecher-ui",
      id: "page:tenonui",
      illustration: "tenon",
      keywords: "tenon tenonui agentic ai agent interface design system reference chat tool call",
      kind: "page",
      title: "tenonUI",
    },
  ];

  const actions: CommandItem[] = [
    {
      action: "random",
      description: "Jump to a random sketch and see where you land.",
      group: "Actions",
      id: "action:random",
      illustration: "dice",
      keywords: "random surprise shuffle lucky",
      kind: "action",
      title: "Surprise me",
    },
    {
      action: "theme",
      description: "Flip between light and dark.",
      group: "Actions",
      id: "action:theme",
      illustration: "theme",
      keywords: "dark light mode appearance toggle",
      kind: "action",
      title: "Toggle theme",
    },
    {
      description: "Source, issues and the registry on GitHub.",
      external: true,
      group: "Actions",
      href: "https://github.com/CoDesign-Spa27/skecher-ui",
      id: "action:github",
      illustration: "branch",
      keywords: "source code repo star issues",
      kind: "action",
      title: "Open GitHub",
    },
  ];

  return [...components, ...pages, ...actions];
}
