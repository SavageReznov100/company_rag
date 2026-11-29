"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  apiErrorMessage,
  useDepartmentOptions,
  useUpdateProfile,
} from "@/api/connect.hooks";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const selectClass =
  "h-8 w-full cursor-pointer rounded-lg border border-input bg-card px-2.5 text-sm outline-none transition-[border-color,box-shadow] duration-150 hover:border-[color-mix(in_oklch,var(--input),var(--foreground)_12%)] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50";

/** Blocking prompt for users who have no department yet (e.g. pre-existing accounts). */
export function DepartmentGate({ open }: { open: boolean }) {
  const departments = useDepartmentOptions();
  const update = useUpdateProfile();
  const [department, setDepartment] = useState("");

  return (
    // Non-dismissable: ignore close requests until a department is saved.
    <Dialog onOpenChange={() => {}} open={open}>
      <DialogContent className="sm:max-w-sm" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Choose your department</DialogTitle>
          <DialogDescription>
            This decides which documents the assistant searches for you. Only an
            administrator can change it later.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            if (!department) return;
            try {
              await update.mutateAsync({ department });
              toast.success(`Department set to ${department}.`);
            } catch (error) {
              toast.error(apiErrorMessage(error, "Couldn't save your department."));
            }
          }}
        >
          <select
            aria-label="Department"
            className={selectClass}
            disabled={departments.isLoading}
            onChange={(event) => setDepartment(event.target.value)}
            required
            value={department}
          >
            <option disabled value="">
              {departments.isLoading ? "Loading…" : "Select your department"}
            </option>
            {departments.data?.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <Button disabled={!department || update.isPending} type="submit">
            {update.isPending && <Loader2 className="size-4 animate-spin" />}
            Continue
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
