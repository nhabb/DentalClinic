"use client";

import { useRef, type ChangeEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

/** What to export: the rows, or a loader for lists the screen only holds a page of. */
export type ExportData = Row[] | (() => Promise<Row[]>);

export interface ImportExportOptions {
  /** Data to export */
  data: ExportData;
  /** Base filename (without extension) */
  filename: string;
  /** Called with parsed rows after a successful import */
  onImport: (rows: Row[]) => void | Promise<void>;
}

export interface ImportExportHandle {
  exportExcel: () => Promise<void>;
  exportJson: () => Promise<void>;
  importExcel: () => void;
  importJson: () => void;
  /** Hidden file inputs; render these once somewhere in the tree. */
  inputs: ReactNode;
}

function sanitizeRow(row: Row): Row {
  const safe: Row = {};
  for (const [key, val] of Object.entries(row)) {
    if (val === null || val === undefined) {
      safe[key] = "";
    } else if (typeof val === "bigint") {
      safe[key] = val.toString();
    } else if (Array.isArray(val)) {
      safe[key] = val.join(", ");
    } else if (typeof val === "object") {
      safe[key] = JSON.stringify(val);
    } else if (typeof val === "number" && (val > 2147483647 || val < -2147483648 || !isFinite(val))) {
      safe[key] = val.toString();
    } else {
      safe[key] = val;
    }
  }
  return safe;
}

/** The spreadsheet library, fetched the first time someone exports or imports: it is large, and the menu holding these actions is on every page. */
const loadXlsx = () => import("xlsx");

function triggerDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Shared Excel/JSON export + import logic used by the header menus. */
export function useImportExport({ data, filename, onImport }: ImportExportOptions): ImportExportHandle {
  const { t } = useTranslation();
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);

  async function rows(): Promise<Row[] | null> {
    if (Array.isArray(data)) return data;
    try {
      return await data();
    } catch {
      toast.error(t("uiImport.loadFailed"));
      return null;
    }
  }

  async function exportJson() {
    const all = await rows();
    if (!all) return;
    const blob = new Blob([JSON.stringify(all, null, 2)], { type: "application/json" });
    triggerDownload(blob, `${filename}.json`);
    toast.success(t("uiImport.exported").replace("{file}", `${filename}.json`));
  }

  async function exportExcel() {
    const all = await rows();
    if (!all) return;
    const sanitized = all.map(sanitizeRow);
    const XLSX = await loadXlsx();
    const ws = XLSX.utils.json_to_sheet(sanitized);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, filename.slice(0, 31));
    XLSX.writeFile(wb, `${filename}.xlsx`);
    toast.success(t("uiImport.exported").replace("{file}", `${filename}.xlsx`));
  }

  function handleJsonFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        const rows: Row[] = Array.isArray(parsed) ? parsed : [parsed];
        await onImport(rows);
      } catch {
        toast.error(t("uiImport.invalidJson"));
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function handleExcelFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const XLSX = await loadXlsx();
        const wb = XLSX.read(ev.target?.result, { type: "binary" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows: Row[] = XLSX.utils.sheet_to_json(ws);
        await onImport(rows);
      } catch {
        toast.error(t("uiImport.invalidExcel"));
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = "";
  }

  const inputs = (
    <>
      <input ref={jsonInputRef} type="file" accept=".json" className="hidden" onChange={handleJsonFile} />
      <input ref={excelInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleExcelFile} />
    </>
  );

  return {
    exportExcel,
    exportJson,
    importExcel: () => excelInputRef.current?.click(),
    importJson: () => jsonInputRef.current?.click(),
    inputs,
  };
}
