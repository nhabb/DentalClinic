"use client";

import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import { Download, Upload, Search, Languages, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import type { ImportExportHandle } from "@/components/ui/useImportExport";
import { openCommandPalette } from "@/lib/command-palette";

/** Kept for callers; the menu draws every action the same quiet way. */
export type HeaderActionTone = "primary" | "teal" | "blue" | "neutral";

export interface HeaderAction {
  key: string;
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  /** Navigate instead of calling onClick. */
  href?: string;
  tone?: HeaderActionTone;
}

export const MENU_ITEM =
  "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-sm text-ink-800 " +
  "hover:bg-ink-100 focus:outline-none focus-visible:bg-ink-100";

export const MENU_DIVIDER = <div className="mx-1 my-1 border-t border-ink-200" />;

function SmallButton({ className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "h-7 rounded-md border border-ink-200 bg-card px-2 text-xs font-medium text-ink-700 hover:bg-ink-50 hover:text-ink-900",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

function ActionRow({ action, hint, onDone }: { action: HeaderAction; hint?: string; onDone: () => void }) {
  const inner = (
    <>
      <span aria-hidden className="inline-flex shrink-0 text-ink-500 [&>svg]:size-4">
        {action.icon}
      </span>
      <span className="min-w-0 flex-1">{action.label}</span>
      {hint && <kbd className="hidden shrink-0 text-xs text-ink-400 sm:inline">{hint}</kbd>}
    </>
  );
  return action.href ? (
    <Link href={action.href} onClick={onDone} className={MENU_ITEM}>
      {inner}
    </Link>
  ) : (
    <button
      type="button"
      onClick={() => {
        action.onClick?.();
        onDone();
      }}
      className={MENU_ITEM}
    >
      {inner}
    </button>
  );
}

/**
 * The rows of the header's one menu, opened from the name and avatar
 * (ProfileMenu): the page's own actions and Excel / JSON export and import
 * when it has them, then Go to (the Ctrl K palette), Language and Settings
 * on every page. A page's add action is its own button in the header
 * (AdminPageHeader), never in here. `io` is owned by the menu, so its hidden
 * file inputs outlive the closed popover while a file is being chosen.
 */
export function HeaderMenuItems({
  actions = [],
  io,
  onDone,
}: {
  actions?: HeaderAction[];
  io: ImportExportHandle | null;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const [mac, setMac] = useState(false);
  // Read after mounting, so the server render and the first client render agree.
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);

  const everywhere: HeaderAction[] = [
    { key: "go-to", label: t("commandPalette.label"), icon: <Search />, onClick: openCommandPalette },
    { key: "language", label: t("common.language"), icon: <Languages />, href: "/admin/settings/language" },
    { key: "settings", label: t("nav.settings"), icon: <Settings />, href: "/admin/settings" },
  ];

  return (
    <>
      {actions.map((a) => (
        <ActionRow key={a.key} action={a} onDone={onDone} />
      ))}

      {io && (
        <>
          {actions.length > 0 && MENU_DIVIDER}
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
            <span className="flex items-center gap-2.5 text-sm text-ink-800">
              <Download aria-hidden className="size-4 text-ink-500" /> {t("common.export")}
            </span>
            <span className="flex items-center gap-1">
              <SmallButton title="Excel (.xlsx)" aria-label={t("uiHeader.exportExcel")} onClick={() => { io.exportExcel(); onDone(); }}>
                Excel
              </SmallButton>
              <SmallButton title="JSON (.json)" aria-label={t("uiHeader.exportJson")} onClick={() => { io.exportJson(); onDone(); }}>
                JSON
              </SmallButton>
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
            <span className="flex items-center gap-2.5 text-sm text-ink-800">
              <Upload aria-hidden className="size-4 text-ink-500" /> {t("common.import")}
            </span>
            <span className="flex items-center gap-1">
              <SmallButton title="Excel (.xlsx)" aria-label={t("uiHeader.importExcel")} onClick={() => { io.importExcel(); onDone(); }}>
                Excel
              </SmallButton>
              <SmallButton title="JSON (.json)" aria-label={t("uiHeader.importJson")} onClick={() => { io.importJson(); onDone(); }}>
                JSON
              </SmallButton>
            </span>
          </div>
        </>
      )}

      {(actions.length > 0 || io) && MENU_DIVIDER}
      {everywhere.map((a) => (
        <ActionRow key={a.key} action={a} hint={a.key === "go-to" ? (mac ? "⌘K" : "Ctrl K") : undefined} onDone={onDone} />
      ))}
    </>
  );
}
