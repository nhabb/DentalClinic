"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { ChangePasswordModal } from "@/components/console/ChangePasswordModal";
import { PageHeader } from "@/components/console/PageHeader";
import { Section } from "@/components/console/Section";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { ApiError } from "@/lib/api";
import {
  ACCENTS,
  ACCENT_SWATCH,
  fetchPreferences,
  savePreferences,
  storedPreferences,
  THEMES,
  type Accent,
  type Preferences,
  type Theme,
} from "@/lib/preferences";

const THEME_ICON = { light: Sun, dark: Moon, system: Monitor } as const;
const THEME_LABEL: Record<Theme, string> = { light: "Light", dark: "Dark", system: "Same as this computer" };
const ACCENT_LABEL: Record<Accent, string> = { blue: "Blue", indigo: "Indigo", violet: "Violet", rose: "Rose", graphite: "Graphite" };

/**
 * The signed-in admin's own settings: their look of the console (light, dark
 * or as the computer is set, and an accent colour; shown at once and saved on
 * their account, the same choices as the clinic app's Settings -> Appearance)
 * and their password.
 */
export default function SettingsPage() {
  const [prefs, setPrefs] = useState<Preferences>(() => storedPreferences());
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    fetchPreferences()
      .then(setPrefs)
      .catch(() => {});
  }, []);

  const choose = async (next: Preferences) => {
    const before = prefs;
    setPrefs(next);
    try {
      setPrefs(await savePreferences(next));
    } catch (err) {
      setPrefs(before);
      await savePreferences(before).catch(() => {});
      toast.error(err instanceof ApiError ? err.message : "Could not save your look");
    }
  };

  return (
    <>
      <PageHeader title="Settings" subtitle="Your own look of the console and your password, on every computer you sign in on." />
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <div className="max-w-3xl space-y-10">
          <Section title="Mode">
            <div role="radiogroup" aria-label="Mode" className="grid gap-3 sm:grid-cols-3">
              {THEMES.map((theme) => (
                <ThemeOption
                  key={theme}
                  theme={theme}
                  label={THEME_LABEL[theme]}
                  selected={prefs.theme === theme}
                  onSelect={() => choose({ ...prefs, theme })}
                />
              ))}
            </div>
          </Section>

          <Section title="Accent colour" description="Used for the main button, links and the current page.">
            <div role="radiogroup" aria-label="Accent colour" className="flex flex-wrap gap-2">
              {ACCENTS.map((accent) => (
                <AccentOption
                  key={accent}
                  accent={accent}
                  label={ACCENT_LABEL[accent]}
                  selected={prefs.accent === accent}
                  onSelect={() => choose({ ...prefs, accent })}
                />
              ))}
            </div>
            <div aria-hidden className="mt-4 flex flex-wrap items-center gap-3 text-sm">
              <span className="text-[13px] text-ink-500">Preview</span>
              <Button size="sm" tabIndex={-1}>
                Save changes
              </Button>
              <Badge tone="brand">Selected</Badge>
              <span className="font-medium text-brand-700">Open clinic</span>
            </div>
          </Section>

          <Section
            title="Password"
            description="Changing it signs you out everywhere else."
            action={
              <Button size="sm" variant="outline" onClick={() => setChangingPassword(true)}>
                Change password
              </Button>
            }
          />
        </div>
      </main>
      <ChangePasswordModal isOpen={changingPassword} onClose={() => setChangingPassword(false)} />
    </>
  );
}

/** A small drawing of the console in that mode, so the choice is seen, not read. */
function ThemeOption({
  theme,
  label,
  selected,
  onSelect,
}: {
  theme: Theme;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const Icon = THEME_ICON[theme];
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "rounded-lg border bg-card p-2 text-start transition-colors",
        selected ? "border-brand-500 ring-1 ring-brand-500" : "border-ink-200 hover:border-ink-300",
      )}
    >
      <span className="flex h-20 overflow-hidden rounded-md border border-ink-200">
        {theme === "system" ? (
          <>
            <Mock dark={false} className="w-1/2" />
            <Mock dark className="w-1/2" />
          </>
        ) : (
          <Mock dark={theme === "dark"} className="w-full" />
        )}
      </span>
      <span className="mt-2 flex items-center gap-2 px-1 pb-0.5 text-sm text-ink-800">
        <Icon aria-hidden className="size-3.5 text-ink-400" />
        <span className="flex-1">{label}</span>
        {selected && <Check aria-hidden className="size-3.5 text-brand-600" />}
      </span>
    </button>
  );
}

/** A page in miniature: a side bar, a title line and two text lines. Fixed colours: it must show both modes at once. */
function Mock({ dark, className }: { dark: boolean; className?: string }) {
  const bg = dark ? "#131823" : "#f7f9fd";
  const card = dark ? "#1c2230" : "#ffffff";
  const line = dark ? "#435069" : "#dfe6f1";
  const strong = dark ? "#c3cddd" : "#404c61";
  return (
    <span className={cn("flex gap-1.5 p-2", className)} style={{ background: bg }}>
      <span className="w-3 rounded" style={{ background: card }} />
      <span className="flex flex-1 flex-col gap-1.5 rounded p-1.5" style={{ background: card }}>
        <span className="h-1.5 w-2/3 rounded-full" style={{ background: strong }} />
        <span className="h-1 w-full rounded-full" style={{ background: line }} />
        <span className="h-1 w-4/5 rounded-full" style={{ background: line }} />
        <span className="mt-auto h-2 w-6 rounded-full bg-brand-500" />
      </span>
    </span>
  );
}

function AccentOption({
  accent,
  label,
  selected,
  onSelect,
}: {
  accent: Accent;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      onClick={onSelect}
      className={cn(
        "flex h-9 items-center gap-2 rounded-md border bg-card pe-3 ps-2 text-sm transition-colors",
        selected ? "border-ink-400 text-ink-900" : "border-ink-200 text-ink-600 hover:border-ink-300",
      )}
    >
      <span className="flex size-5 items-center justify-center rounded-full text-white" style={{ background: ACCENT_SWATCH[accent] }}>
        {selected && <Check aria-hidden className="size-3" />}
      </span>
      {label}
    </button>
  );
}
