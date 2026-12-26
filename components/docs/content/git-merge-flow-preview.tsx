"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { GitMergeFlow, type MergeBranch } from "@/components/ui-components/git-merge-flow";

const branches: MergeBranch[] = [
  {
    commits: [
      { additions: 184, deletions: 12, message: "Add cart summary drawer", sha: "4f1c9a2" },
      { additions: 46, deletions: 3, message: "Persist cart between sessions", sha: "b83e0d7" },
      { additions: 58, deletions: 9, message: "Show tax and shipping breakdown", sha: "7d2b5f1" },
    ],
    name: "feature/checkout",
  },
  {
    commits: [
      { additions: 92, deletions: 27, message: "Apply promo codes at checkout", sha: "e19a6c4" },
      { additions: 31, deletions: 6, message: "Validate expired codes", sha: "c04f8b3" },
    ],
    conflicts: [
      { file: "src/cart/totals.ts", hunks: 2 },
      { file: "src/checkout/summary.tsx", hunks: 1 },
    ],
    name: "feature/promo-codes",
  },
  {
    commits: [
      { additions: 12, deletions: 4, message: "Fix rounding on refunds", sha: "9a7e1d0" },
      { additions: 8, deletions: 2, message: "Add refund edge-case tests", sha: "52bd3e8" },
      { additions: 3, deletions: 1, message: "Bump payments client", sha: "f6c2a19" },
    ],
    name: "fix/refund-rounding",
  },
];

const clean = branches.map((branch) => ({ ...branch, conflicts: [] }));

export function GitMergeFlowPreview() {
  const [merging, setMerging] = useState(false);
  const [withConflicts, setWithConflicts] = useState(true);
  const [resolved, setResolved] = useState(false);
  const [conflicted, setConflicted] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setMerging(true), 900);
    return () => window.clearTimeout(timer);
  }, []);

  const reset = () => {
    setMerging(false);
    setResolved(false);
    setConflicted(false);
  };

  return (
    <div className="relative flex min-h-[640px] w-full items-center justify-center px-4 py-10">
      <GitMergeFlow
        branches={withConflicts ? branches : clean}
        merging={merging}
        onConflict={() => setConflicted(true)}
        resolved={resolved}
      />

      <div className="absolute top-3 right-3 flex flex-col items-stretch gap-1.5 rounded-xl border border-border bg-background/80 p-2 backdrop-blur">
        <Button disabled={merging} onClick={() => setMerging(true)} size="sm" variant="outline">
          Merge
        </Button>
        <Button
          disabled={!conflicted || resolved}
          onClick={() => setResolved(true)}
          size="sm"
          variant="outline"
        >
          Resolve
        </Button>
        <Button onClick={reset} size="sm" variant="outline">
          Reset
        </Button>
        <Label className="mt-1 flex items-center gap-2 px-1 text-muted-foreground text-xs">
          <Switch
            checked={withConflicts}
            onCheckedChange={(checked) => {
              setWithConflicts(checked);
              reset();
            }}
          />
          Conflicts
        </Label>
      </div>
    </div>
  );
}
