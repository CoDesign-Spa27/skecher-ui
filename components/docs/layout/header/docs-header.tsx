"use client";

import { usePathname } from "next/navigation";

import { CommandMenuTrigger } from "@/components/command-menu/command-menu";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { cn } from "@/lib/utils";

const DocsHeader = () => {
  const pathname = usePathname();
  const hasWorkbenchActions =
    pathname.startsWith("/docs/") && pathname !== "/docs/project-showcase";

  if (hasWorkbenchActions) {
    return null;
  }

  return (
    <header
      className={cn(
        "fixed right-5 top-5 z-50 flex h-10 shrink-0 items-center justify-between gap-1 rounded-xl bg-sidebar px-1 header-shadow ",
      )}
    >
      {/* <div className="min-w-0 flex-1">
                <Input icon={<IconMagnifierFillDuo18 className="size-4" />} className="input-shadow h-8 w-full border-none bg-[#F1F1F1] shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 rounded-lg " placeholder="Search" />
            </div> */}

      <CommandMenuTrigger />
      <ModeToggle />
    </header>
  );
};

export default DocsHeader;
