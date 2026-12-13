"use client";

import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";
import { Ellipsis, Download, Upload, Search, Languages, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/i18n";
import { useImportExport, type ExportData, type Row } from "@/components/ui/useImportExport";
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

interface HeaderSpeedDialProps {
  /** Page-specific actions, listed first. */
  actions?: HeaderAction[];
  /** When all three are provided, Export / Import rows are shown. */
  data?: ExportData;
  filename?: string;
  onImport?: (rows: Row[]) => void | Promise<void>;
}

const ITEM =
  "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start text-sm text-ink-800 " +
  "hover:bg-ink-100 focus:outline-none focus-visible:bg-ink-100";

const DIVIDER = <div className="mx-1 my-1 border-t border-ink-200" />;

function SmallButton({ className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      role="menuitem"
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
    <Link href={action.href} onClick={onDone} className={ITEM} role="menuitem">
      {inner}
    </Link>
  ) : (
    <button
      type="button"
      onClick={() => {
        action.onClick?.();
        onDone();
      }}
      className={ITEM}
      role="menuitem"
    >
      {inner}
    </button>
  );
}

/**
 * The header's "…" menu, the same on every page: the page's own actions and
 * export / import when it has them, then Go to (the Ctrl K palette), Language
 * and Settings. A page's add action is its own button beside it
 * (AdminPageHeader), never hidden in here.
 */
export default function HeaderSpeedDial({ actions = [], data, filename, onImport }: HeaderSpeedDialProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [mac, setMac] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const hasIo = data !== undefined && !!filename && !!onImport;
  const io = useImportExport({ data: data ?? [], filename: filename ?? "export", onImport: onImport ?? (() => {}) });

  // Read after mounting, so the server render and the first client render agree.
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);

  // Close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  const everywhere: HeaderAction[] = [
    {
      key: "go-to",
      label: t("commandPalette.label"),
      icon: <Search />,
      onClick: openCommandPalette,
    },
    { key: "language", label: t("common.language"), icon: <Languages />, href: "/admin/settings/language" },
    { key: "settings", label: t("nav.settings"), icon: <Settings />, href: "/admin/settings" },
  ];

  return (
    <div ref={rootRef} className="relative">
      {hasIo && io.inputs}

      <button
        type="button"
        aria-label={t("common.quickActions")}
        title={t("common.quickActions")}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-ink-200 bg-card text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900",
          open && "bg-ink-50",
        )}
      >
        <Ellipsis aria-hidden className="size-4" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t("common.quickActions")}
          className="absolute end-0 top-full z-50 mt-2 w-64 rounded-lg border border-ink-200 bg-card p-1 shadow-lg animate-in fade-in-0 duration-100"
        >
          {actions.map((a) => (
            <ActionRow key={a.key} action={a} onDone={close} />
          ))}

          {hasIo && (
            <>
              {actions.length > 0 && DIVIDER}
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                <span className="flex items-center gap-2.5 text-sm text-ink-800">
                  <Download aria-hidden className="size-4 text-ink-500" /> {t("common.export")}
                </span>
                <span className="flex items-center gap-1">
                  <SmallButton title="Excel (.xlsx)" aria-label="Export Excel" onClick={() => { io.exportExcel(); close(); }}>
                    Excel
                  </SmallButton>
                  <SmallButton title="JSON (.json)" aria-label="Export JSON" onClick={() => { io.exportJson(); close(); }}>
                    JSON
                  </SmallButton>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
                <span className="flex items-center gap-2.5 text-sm text-ink-800">
                  <Upload aria-hidden className="size-4 text-ink-500" /> {t("common.import")}
                </span>
                <span className="flex items-center gap-1">
                  <SmallButton title="Excel (.xlsx)" aria-label="Import Excel" onClick={() => { io.importExcel(); close(); }}>
                    Excel
                  </SmallButton>
                  <SmallButton title="JSON (.json)" aria-label="Import JSON" onClick={() => { io.importJson(); close(); }}>
                    JSON
                  </SmallButton>
                </span>
              </div>
            </>
          )}

          {(actions.length > 0 || hasIo) && DIVIDER}
          {everywhere.map((a) => (
            <ActionRow key={a.key} action={a} hint={a.key === "go-to" ? (mac ? "⌘K" : "Ctrl K") : undefined} onDone={close} />
          ))}
        </div>
      )}
    </div>
  );
}
