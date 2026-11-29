"use client";

import { useEffect, useState } from "react";

import { GooeyOtpInput, type GooeyOtpStatus } from "@/components/ui-components/gooey-otp-input";

const CODE = "424242";

export function GooeyOtpInputPreview() {
  const [value, setValue] = useState("");
  const [status, setStatus] = useState<GooeyOtpStatus>("idle");

  useEffect(() => {
    if (status !== "error") return;
    const timer = setTimeout(() => {
      setValue("");
      setStatus("idle");
    }, 900);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <div className="flex min-h-[360px] w-full flex-col items-center justify-center gap-6 px-4">
      <div className="space-y-1.5 text-center">
        <p className="font-semibold text-base">Check your inbox</p>
        <p className="text-muted-foreground text-sm">
          Enter the 6-digit code. Try{" "}
          <span className="font-medium text-foreground tabular-nums">{CODE}</span>.
        </p>
      </div>

      <GooeyOtpInput
        onChange={(next) => {
          setValue(next);
          if (status !== "idle") setStatus("idle");
        }}
        onComplete={(code) => setStatus(code === CODE ? "success" : "error")}
        status={status}
        value={value}
      />

      <p aria-live="polite" className="h-5 text-muted-foreground text-sm">
        {status === "success"
          ? "Verified. Welcome back."
          : status === "error"
            ? "That code didn't match."
            : ""}
      </p>
    </div>
  );
}
