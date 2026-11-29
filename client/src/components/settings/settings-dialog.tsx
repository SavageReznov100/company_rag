"use client";

import { useState, type ReactNode } from "react";
import { IconSparkles, IconUser } from "@tabler/icons-react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiErrorMessage, useProfile, useUpdateProfile } from "@/api/connect.hooks";
import type { AnswerStyle, Profile, ProfileUpdate } from "@/api/connect.types";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type Section = "profile" | "personalization";

const SECTIONS: { id: Section; label: string; icon: typeof IconUser }[] = [
  { id: "profile", label: "Profile", icon: IconUser },
  { id: "personalization", label: "Personalization", icon: IconSparkles },
];

const STYLES: { value: AnswerStyle; label: string }[] = [
  { value: "concise", label: "Concise" },
  { value: "balanced", label: "Balanced" },
  { value: "detailed", label: "Detailed" },
];

type Draft = {
  full_name: string;
  preferred_name: string;
  job_title: string;
  answer_style: AnswerStyle | "";
  language: string;
};

function toDraft(p: Profile): Draft {
  return {
    full_name: p.full_name ?? "",
    preferred_name: p.preferred_name ?? "",
    job_title: p.job_title ?? "",
    answer_style: p.answer_style ?? "",
    language: p.language ?? "",
  };
}

export function initialsFor(profile: Pick<Profile, "email" | "full_name" | "preferred_name"> | undefined) {
  const name = profile?.full_name || profile?.preferred_name;
  if (name) {
    const parts = name.trim().split(/\s+/);
    return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "U";
  }
  return (profile?.email ?? "U").slice(0, 2).toUpperCase();
}

function Row({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: ReactNode;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 border-b py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="flex min-w-0 flex-col gap-0.5">
        <label className="font-medium text-sm" htmlFor={htmlFor}>
          {label}
        </label>
        {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
      </div>
      <div className="w-full shrink-0 sm:w-64">{children}</div>
    </div>
  );
}

function SettingsForm({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const [section, setSection] = useState<Section>("profile");
  const [draft, setDraft] = useState<Draft>(() => toDraft(profile));
  const update = useUpdateProfile();

  const original = toDraft(profile);
  const changes: ProfileUpdate = Object.fromEntries(
    (Object.keys(draft) as (keyof Draft)[])
      .filter((k) => draft[k].trim() !== original[k])
      .map((k) => [k, draft[k].trim()]),
  );
  const dirty = Object.keys(changes).length > 0;

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  async function save() {
    try {
      await update.mutateAsync(changes);
      toast.success("Settings saved.");
      onDone();
    } catch (error) {
      toast.error(apiErrorMessage(error, "Couldn't save settings."));
    }
  }

  return (
    <div className="flex min-h-0 flex-col sm:h-[min(36rem,80dvh)] sm:flex-row">
      <nav className="flex shrink-0 gap-1 border-b p-2 sm:w-52 sm:flex-col sm:border-r sm:border-b-0 sm:p-3">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            className={cn(
              "flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-left text-sm transition-colors duration-150 hover:bg-accent/60",
              section === id && "bg-accent font-medium [&_svg]:text-primary",
            )}
            key={id}
            onClick={() => setSection(id)}
            type="button"
          >
            <Icon className="size-4" stroke={1.8} />
            {label}
          </button>
        ))}
      </nav>

      <div className="flex min-h-0 grow flex-col">
        <div className="grow overflow-y-auto px-5 py-3 sm:px-6">
          {section === "profile" ? (
            <>
              <Row hint="Shown in the sidebar and used by the assistant." label="Profile">
                <div className="flex justify-start sm:justify-end">
                  <Avatar className="size-10">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {initialsFor({ ...profile, full_name: draft.full_name, preferred_name: draft.preferred_name })}
                    </AvatarFallback>
                  </Avatar>
                </div>
              </Row>
              <Row label="Email">
                <p className="truncate text-muted-foreground text-sm sm:text-right">
                  {profile.email}
                </p>
              </Row>
              <Row htmlFor="settings-full-name" label="Full name">
                <Input
                  id="settings-full-name"
                  maxLength={120}
                  onChange={(e) => set("full_name", e.target.value)}
                  value={draft.full_name}
                />
              </Row>
              <Row htmlFor="settings-preferred-name" label="What should the assistant call you?">
                <Input
                  id="settings-preferred-name"
                  maxLength={120}
                  onChange={(e) => set("preferred_name", e.target.value)}
                  value={draft.preferred_name}
                />
              </Row>
              <Row
                hint="Helps tailor answers and searches to your work."
                htmlFor="settings-job-title"
                label="Job title"
              >
                <Input
                  id="settings-job-title"
                  maxLength={120}
                  onChange={(e) => set("job_title", e.target.value)}
                  placeholder="e.g. Network Engineer"
                  value={draft.job_title}
                />
              </Row>
              <Row
                hint="Decides which documents you can search. Contact an administrator to change it."
                label="Department"
              >
                <p className="font-medium text-sm sm:text-right">
                  {profile.department ?? "Not set"}
                </p>
              </Row>
            </>
          ) : (
            <>
              <Row hint="How long and thorough answers should be." label="Answer style">
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-secondary p-1" role="radiogroup">
                  {STYLES.map((s) => {
                    const selected = (draft.answer_style || "balanced") === s.value;
                    return (
                      <button
                        aria-checked={selected}
                        className={cn(
                          "h-7 rounded-md text-[13px] transition-colors",
                          selected
                            ? "bg-card font-medium text-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                        key={s.value}
                        onClick={() => set("answer_style", s.value)}
                        role="radio"
                        type="button"
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </Row>
              <Row
                hint="Leave empty to reply in the language you write in."
                htmlFor="settings-language"
                label="Response language"
              >
                <Input
                  id="settings-language"
                  maxLength={40}
                  onChange={(e) => set("language", e.target.value)}
                  placeholder="e.g. English"
                  value={draft.language}
                />
              </Row>
            </>
          )}
        </div>

        <div className="flex shrink-0 justify-end gap-2 border-t px-5 py-3 sm:px-6">
          <Button onClick={onDone} variant="outline">
            Cancel
          </Button>
          <Button disabled={!dirty || update.isPending} onClick={save}>
            {update.isPending && <Loader2 className="size-4 animate-spin" />}
            Save changes
          </Button>
        </div>
      </div>
    </div>
  );
}

export function SettingsDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const profile = useProfile();

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <div className="border-b px-5 py-4 sm:px-6">
          <DialogTitle className="font-semibold text-base">Settings</DialogTitle>
        </div>
        {profile.data ? (
          // Remount per open so the draft starts from the saved profile.
          open && <SettingsForm onDone={() => onOpenChange(false)} profile={profile.data} />
        ) : profile.isError ? (
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-sm">
            Couldn&apos;t load your profile.
            <Button onClick={() => profile.refetch()} size="sm" variant="outline">
              Try again
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 p-6">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-2/3" />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
