"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { FaCheck, FaDesktop, FaMoon, FaSun } from "react-icons/fa";
import { Card, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/Badge";
import { SettingsSection } from "@/components/settings/SettingsSection";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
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

const THEME_ICON = { light: FaSun, dark: FaMoon, system: FaDesktop } as const;

/**
 * The signed-in staff member's own look: light, dark or as the computer is
 * set, and an accent colour. Shown at once and saved on their account.
 */
export default function AppearanceSettings() {
  const { t } = useTranslation();
  const [prefs, setPrefs] = useState<Preferences>(() => storedPreferences());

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
      toast.error(errorText(err, t("settings.saveFailed")));
    }
  };

  return (
    <SettingsSection title={t("settings.appearance")} description={t("settings.appearanceDesc")}>
      <Card>
        <CardBody>
          <h3 className="text-sm font-semibold text-ink-900">{t("settings.mode")}</h3>
          <div role="radiogroup" aria-label={t("settings.mode")} className="mt-3 grid gap-3 sm:grid-cols-3">
            {THEMES.map((theme) => (
              <ThemeOption
                key={theme}
                theme={theme}
                label={t(`settings.themes.${theme}`)}
                selected={prefs.theme === theme}
                onSelect={() => choose({ ...prefs, theme })}
              />
            ))}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <h3 className="text-sm font-semibold text-ink-900">{t("settings.accentColor")}</h3>
          <div role="radiogroup" aria-label={t("settings.accentColor")} className="mt-3 flex flex-wrap gap-3">
            {ACCENTS.map((accent) => (
              <AccentOption
                key={accent}
                accent={accent}
                label={t(`settings.accents.${accent}`)}
                selected={prefs.accent === accent}
                onSelect={() => choose({ ...prefs, accent })}
              />
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-ink-200 bg-ink-50 px-4 py-3">
            <span className="text-xs text-ink-500">{t("settings.accentPreview")}</span>
            <Button size="sm" tabIndex={-1}>
              {t("settings.saveChanges")}
            </Button>
            <Badge tone="brand">{t("settings.defaultBranch")}</Badge>
            <span className="text-sm font-medium text-brand-700 underline-offset-2 hover:underline">{t("settings.lists")}</span>
          </div>
        </CardBody>
      </Card>
    </SettingsSection>
  );
}

/** A small drawing of the app in that mode, so the choice is seen, not read. */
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
        "group rounded-2xl border p-2 text-start transition-all",
        selected ? "border-brand-500 ring-2 ring-brand-500/30" : "border-ink-200 hover:border-ink-300",
      )}
    >
      <span className="flex h-20 overflow-hidden rounded-xl border border-ink-200">
        {theme === "system" ? (
          <>
            <Mock dark={false} className="w-1/2" />
            <Mock dark className="w-1/2" />
          </>
        ) : (
          <Mock dark={theme === "dark"} className="w-full" />
        )}
      </span>
      <span className="mt-2 flex items-center gap-2 px-1 pb-0.5 text-sm font-medium text-ink-800">
        <Icon className={cn("size-3.5", selected ? "text-brand-600" : "text-ink-400")} />
        <span className="flex-1">{label}</span>
        {selected && <FaCheck className="size-3 text-brand-600" />}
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
        "flex items-center gap-2.5 rounded-full border py-1.5 pe-3.5 ps-1.5 text-sm font-medium transition-all",
        selected ? "border-ink-400 bg-ink-50 text-ink-900" : "border-ink-200 text-ink-600 hover:border-ink-300",
      )}
    >
      <span
        className="flex size-6 items-center justify-center rounded-full text-white"
        style={{ background: ACCENT_SWATCH[accent] }}
      >
        {selected && <FaCheck className="size-2.5" />}
      </span>
      {label}
    </button>
  );
}
