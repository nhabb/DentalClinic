"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";
import type { ReactNode } from "react";
import type { HeaderAction } from "@/components/ui/HeaderSpeedDial";
import { useTranslation } from "@/lib/i18n";
import type { ExportData, Row } from "@/components/ui/useImportExport";
import { NotificationsBell } from "@/components/ui/NotificationsBell";
import { ProfileMenu } from "@/components/ui/ProfileMenu";

export type { HeaderAction };

const HeaderSpeedDial = dynamic(() => import("@/components/ui/HeaderSpeedDial"), {
  ssr: false,
  loading: () => <div className="h-9 w-9 shrink-0 rounded-lg border border-ink-200" aria-hidden />,
});

interface AdminPageHeaderProps {
  title: string;
  subtitle?: string;
  data?: ExportData;
  filename?: string;
  onImport?: (rows: Row[]) => void;
  onAdd?: () => void;
  addLabel?: string;
  /** Page-specific actions, listed in the header's actions menu. */
  actions?: HeaderAction[];
  /** Small marker before the title — a count, a status chip, a date range. */
  eyebrow?: ReactNode;
  /**
   * A visible way back, beside the title, for pages opened from another one:
   * an address, or an action for a view that has none (the patient file is
   * state on the patients page). The label defaults to "Back".
   */
  back?: { href: string; label?: string } | { onClick: () => void; label?: string };
  /** A row under the title that stays pinned with the header (the dashboard's section tabs). */
  below?: ReactNode;
}

/**
 * The header every admin list page sits under. It stays pinned while the
 * list scrolls, so the page's primary action is always within reach.
 */
export function AdminPageHeader({
  title,
  subtitle,
  data,
  filename,
  onImport,
  onAdd,
  addLabel,
  actions,
  eyebrow,
  back,
  below,
}: AdminPageHeaderProps) {
  const { t } = useTranslation();
  const backLabel = back?.label ?? t("common.back");
  const backClass =
    "flex size-9 shrink-0 items-center justify-center rounded-lg border border-ink-200 text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900";
  return (
    <header className="sticky top-0 z-20 border-b border-ink-200 bg-card">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 sm:gap-4 sm:px-6 sm:py-3 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {back &&
            ("href" in back ? (
              <Link href={back.href} aria-label={backLabel} title={backLabel} className={backClass}>
                <ArrowLeft aria-hidden className="size-4 rtl:rotate-180" />
              </Link>
            ) : (
              <button type="button" onClick={back.onClick} aria-label={backLabel} title={backLabel} className={backClass}>
                <ArrowLeft aria-hidden className="size-4 rtl:rotate-180" />
              </button>
            ))}
          <div className="min-w-0">
            {eyebrow && (
              <div className="mb-0.5 flex min-w-0 items-center gap-2 overflow-hidden text-xs text-ink-500 [&>*]:truncate">
                {eyebrow}
              </div>
            )}
            <h1 className="truncate text-lg font-semibold leading-7 text-ink-900 sm:text-[22px]">{title}</h1>
            {subtitle && <p className="mt-0.5 hidden truncate text-[13px] leading-5 text-ink-500 sm:block">{subtitle}</p>}
          </div>
        </div>

        {/* The same controls on every page; a page that adds something gets its button first, so the rest never move. */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {onAdd && addLabel && (
            <button
              type="button"
              onClick={onAdd}
              title={addLabel}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-brand-600 px-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-700 sm:px-3"
            >
              <Plus aria-hidden className="size-4" />
              <span className="sr-only sm:not-sr-only">{addLabel}</span>
            </button>
          )}
          <NotificationsBell />
          <HeaderSpeedDial actions={actions} data={data} filename={filename} onImport={onImport} />
          <span aria-hidden className="mx-0.5 hidden h-5 w-px shrink-0 bg-ink-200 sm:block" />
          <ProfileMenu />
        </div>
      </div>
      {below && <div className="px-4 pb-2.5 sm:px-6 lg:px-8">{below}</div>}
    </header>
  );
}
