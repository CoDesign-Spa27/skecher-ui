"use client";

import {
  IconBoxFillDuo18,
  IconGear2FillDuo18,
  IconInboxArrowDownFillDuo18,
  IconLayers3FillDuo18,
  IconRocketFillDuo18,
} from "nucleo-ui-essential-fill-duo-18";
import { useEffect, useState } from "react";

import {
  DeploymentProcess,
  type DeploymentStage,
  type DeploymentStatus,
} from "@/components/ui-components/deployment-process";

const stages: DeploymentStage[] = [
  {
    id: "init",
    icon: IconGear2FillDuo18,
    label: "Initializing",
    estimate: 2600,
    logs: ["Running build in Washington, D.C. (iad1)", "Retrieving list of deployment files…"],
  },
  {
    id: "clone",
    icon: IconInboxArrowDownFillDuo18,
    label: "Cloning",
    estimate: 2200,
    logs: [
      "Cloning github.com/acme/storefront (Branch: main, Commit: 3f2a1c9)",
      "Cloning completed: 412ms",
    ],
  },
  {
    id: "install",
    icon: IconBoxFillDuo18,
    label: "Installing",
    estimate: 4200,
    logs: ['Running "bun install"', "Resolving 1,284 packages…", "Linked 1,284 packages in 2.1s"],
  },
  {
    id: "build",
    icon: IconLayers3FillDuo18,
    label: "Building",
    estimate: 5200,
    logs: [
      'Running "next build"',
      "Creating an optimized production build…",
      "Compiled successfully",
      "Collecting page data…",
    ],
  },
  {
    id: "deploy",
    icon: IconRocketFillDuo18,
    label: "Deploying",
    estimate: 3000,
    logs: ["Uploading build outputs…", "Deploying to 18 regions…", "Assigning domains…"],
  },
];

const durations = [2400, 1900, 3800, 4600, 2700];

export function DeploymentProcessPreview() {
  const [run, setRun] = useState(0);
  const [failNext, setFailNext] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [status, setStatus] = useState<DeploymentStatus>("running");
  const [failAt, setFailAt] = useState<number | null>(null);

  useEffect(() => {
    if (status !== "running") return;
    const timer = setTimeout(
      () => {
        if (failAt === activeIndex) setStatus("error");
        else if (activeIndex === stages.length - 1) setStatus("ready");
        else setActiveIndex((i) => i + 1);
      },
      failAt === activeIndex ? durations[activeIndex] * 0.6 : durations[activeIndex],
    );
    return () => clearTimeout(timer);
  }, [activeIndex, status, failAt]);

  const redeploy = () => {
    setFailAt(failNext ? 3 : null);
    setActiveIndex(0);
    setStatus("running");
    setRun((r) => r + 1);
  };

  return (
    <div className="flex min-h-[460px] w-full flex-col items-center justify-center gap-8 px-4 py-10 sm:px-8">
      <div className="w-full max-w-xl">
        <DeploymentProcess activeIndex={activeIndex} key={run} stages={stages} status={status} />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          className="rounded-md border border-border bg-background px-3.5 py-1.5 font-medium text-sm shadow-xs transition-[background-color,transform] duration-150 ease-out hover:bg-muted active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50"
          disabled={status === "running"}
          onClick={redeploy}
          type="button"
        >
          Redeploy
        </button>
        <label className="flex cursor-pointer select-none items-center gap-2 text-muted-foreground text-sm">
          <input
            checked={failNext}
            className="accent-foreground"
            onChange={(event) => setFailNext(event.target.checked)}
            type="checkbox"
          />
          Fail the build next time
        </label>
      </div>
    </div>
  );
}
