"use client";

import { Check, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
  ValidationCursorField,
  ValidationCursorForm,
} from "@/components/ui-components/validation-cursor";

export function ValidationCursorPreview() {
  const [sent, setSent] = useState(false);
  const [round, setRound] = useState(0);

  return (
    <div className="flex h-full min-h-0 w-full items-center justify-center p-4 sm:p-8">
      <div className="flex max-h-[440px] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border bg-background shadow-sm">
        <div className="border-b px-5 py-3">
          <p className="font-medium text-sm">Apply for early access</p>
          {/* <p className="text-muted-foreground text-xs">Fields marked * are required.</p> */}
        </div>

        <AnimatePresence initial={false} mode="wait">
          {sent ? (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center"
              exit={{ opacity: 0, y: -8 }}
              initial={{ opacity: 0, y: 8 }}
              key="sent"
            >
              <span className="grid size-10 place-items-center rounded-full bg-emerald-500/10 text-emerald-600">
                <Check className="size-5" />
              </span>
              <p className="font-medium text-sm">Application received</p>
              <Button
                onClick={() => {
                  setSent(false);
                  setRound((value) => value + 1);
                }}
                size="sm"
                variant="outline"
              >
                <RotateCcw />
                Start over
              </Button>
            </motion.div>
          ) : (
            <motion.div
              animate={{ opacity: 1 }}
              className="min-h-0 flex-1 overflow-y-auto"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key={`form-${round}`}
            >
              <ValidationCursorForm
                className="grid grid-cols-6 gap-x-3 gap-y-4 px-5 py-5"
                onValidSubmit={() => setSent(true)}
              >
                <ValidationCursorField
                  className="col-span-3"
                  label="Full name"
                  name="name"
                  required
                >
                  <Input
                    autoComplete="name"
                    defaultValue="Ada Lovelace"
                    id="name"
                    name="name"
                    required
                  />
                </ValidationCursorField>
                <ValidationCursorField
                  className="col-span-3"
                  label="Work email"
                  name="email"
                  required
                >
                  <Input
                    autoComplete="email"
                    defaultValue="ada@analytical.dev"
                    id="email"
                    name="email"
                    required
                    type="email"
                  />
                </ValidationCursorField>
                <ValidationCursorField className="col-span-2" label="Company" name="company">
                  <Input
                    autoComplete="organization"
                    id="company"
                    name="company"
                    placeholder="Optional"
                  />
                </ValidationCursorField>
                <ValidationCursorField
                  className="col-span-2 [&_[data-slot=native-select-wrapper]]:w-full"
                  label="Role"
                  name="role"
                  required
                >
                  <NativeSelect className="w-full" defaultValue="" id="role" name="role" required>
                    <NativeSelectOption disabled value="">
                      Select
                    </NativeSelectOption>
                    <NativeSelectOption value="design">Design</NativeSelectOption>
                    <NativeSelectOption value="engineering">Engineering</NativeSelectOption>
                    <NativeSelectOption value="product">Product</NativeSelectOption>
                    <NativeSelectOption value="other">Other</NativeSelectOption>
                  </NativeSelect>
                </ValidationCursorField>
                <ValidationCursorField
                  className="col-span-2"
                  label="Project name"
                  name="project"
                  required
                >
                  <Input id="project" name="project" required />
                </ValidationCursorField>
                <ValidationCursorField
                  className="col-span-6"
                  label="What are you building?"
                  name="details"
                  required
                >
                  <Textarea
                    className="min-h-16 resize-none"
                    id="details"
                    minLength={20}
                    name="details"
                    placeholder="At least 20 characters"
                    required
                    rows={2}
                  />
                </ValidationCursorField>
                <ValidationCursorField className="col-span-4" name="terms">
                  <label
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 text-xs transition-colors data-[invalid]:border-red-500 data-[invalid]:bg-red-500/5"
                    data-validation-target
                  >
                    <Checkbox name="terms" required />
                    <span className="text-muted-foreground">
                      I agree to the{" "}
                      <span className="text-foreground underline underline-offset-2">terms</span>{" "}
                      and privacy policy <span className="text-red-500">*</span>
                    </span>
                  </label>
                </ValidationCursorField>
                <Button className="col-span-2 h-full" type="submit">
                  Submit application
                </Button>
              </ValidationCursorForm>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
