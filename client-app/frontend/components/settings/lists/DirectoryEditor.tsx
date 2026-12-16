"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FaPen, FaPlus, FaTrash } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/Badge";
import { Switch } from "@/components/ui/Switch";
import { inputClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import { HIDDEN_WORD } from "./lists-words";
import { PhoneField } from "@/components/ui/PhoneField";
import { useTranslation } from "@/lib/i18n";

const field = cn(inputClass, "h-9 rounded-lg px-2.5 text-sm");

/** One editable column of a directory row. */
export interface DirectoryField {
  key: string;
  label: string;
  /** "phone": a number with its country (flag and dialling code). */
  type?: "text" | "number" | "phone";
  required?: boolean;
  placeholder?: string;
}

/** A directory row: a lab or an outside doctor. */
export interface DirectoryRow {
  id: string;
  name: string;
  is_active?: boolean;
  [field: string]: unknown;
}

type Values = Record<string, string>;

/**
 * The people and places the clinic works with (labs, outside doctors): add,
 * edit, hide or show, delete one nothing refers to. The API refuses to delete
 * one with history and says to hide it instead. Each act is allowed by its
 * own permission (create, edit, delete of lab or specialists).
 */
export function DirectoryEditor({
  title,
  help,
  words,
  fields,
  load,
  create,
  update,
  remove,
  can,
}: {
  title: string;
  help: string;
  /** What is said about the rows, in the page's language: "Could not load the labs.", "No labs yet.", "Add lab". */
  words: { loadFailed: string; empty: string; add: string };
  /** The first field is the name. */
  fields: DirectoryField[];
  load: () => Promise<DirectoryRow[]>;
  create: (body: Record<string, unknown>) => Promise<unknown>;
  update: (id: string, body: Record<string, unknown>) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
  can: { create: boolean; edit: boolean; delete: boolean };
}) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<DirectoryRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setRows(await load());
    } catch (err) {
      toast.error(errorText(err, words.loadFailed));
      setRows([]);
    }
  }, [load, words.loadFailed]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const save = async (run: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await run();
      toast.success(done);
      await reload();
      return true;
    } catch (err) {
      toast.error(errorText(err, t("deskLists.saveFailed")));
      return false;
    } finally {
      setBusy(false);
    }
  };

  /** Form strings to a request body: numbers as numbers, a cleared optional field as null (or left out on create). */
  const bodyOf = (values: Values, forCreate: boolean): Record<string, unknown> =>
    Object.fromEntries(
      fields.flatMap((f): [string, unknown][] => {
        const raw = (values[f.key] ?? "").trim();
        if (!raw) return forCreate ? [] : [[f.key, null]];
        return [[f.key, f.type === "number" ? Number(raw) : raw]];
      }),
    );

  const missing = (values: Values) => fields.find((f) => f.required && !(values[f.key] ?? "").trim());

  return (
    <section className="rounded-lg border border-ink-200 bg-card">
      <header className="border-b border-ink-100 px-5 py-4">
        <h3 className="text-[15px] font-semibold text-ink-900">{title}</h3>
        <p className="mt-0.5 text-sm text-ink-500">{help}</p>
      </header>

      {rows === null ? (
        <p className="px-5 py-4 text-sm text-ink-500">{t("common.loading")}</p>
      ) : rows.length === 0 ? (
        <p className="px-5 py-4 text-sm text-ink-500">{words.empty}</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {rows.map((row) =>
            editing === row.id ? (
              <li key={row.id} className="px-5 py-3">
                <RowForm
                  fields={fields}
                  initial={Object.fromEntries(fields.map((f) => [f.key, row[f.key] == null ? "" : String(row[f.key])]))}
                  busy={busy}
                  submitLabel={t("common.save")}
                  onCancel={() => setEditing(null)}
                  onSubmit={async (values) => {
                    const gap = missing(values);
                    if (gap) return void toast.error(t("deskLists.needed").replace("{field}", gap.label));
                    if (await save(() => update(row.id, bodyOf(values, false)), t("deskLists.savedName").replace("{name}", values[fields[0].key])))
                      setEditing(null);
                  }}
                />
              </li>
            ) : (
              <DirectoryItem
                key={row.id}
                row={row}
                fields={fields}
                can={can}
                busy={busy}
                onEdit={() => setEditing(row.id)}
                onShown={(is_active) =>
                  save(
                    () => update(row.id, { is_active }),
                    t(is_active ? "deskLists.offeredAgain" : "deskLists.hiddenName").replace("{name}", row.name),
                  )
                }
                onDelete={() => save(() => remove(row.id), t("deskLists.deletedName").replace("{name}", row.name))}
              />
            ),
          )}
        </ul>
      )}

      {can.create && rows !== null && (
        <div className="border-t border-ink-100 bg-ink-50/50 px-5 py-3">
          <RowForm
            key={rows.length}
            fields={fields}
            initial={{}}
            busy={busy}
            submitLabel={words.add}
            onSubmit={async (values) => {
              const gap = missing(values);
              if (gap) return void toast.error(t("deskLists.needed").replace("{field}", gap.label));
              await save(() => create(bodyOf(values, true)), t("deskLists.addedName").replace("{name}", values[fields[0].key]));
            }}
          />
        </div>
      )}
    </section>
  );
}

function DirectoryItem({
  row,
  fields,
  can,
  busy,
  onEdit,
  onShown,
  onDelete,
}: {
  row: DirectoryRow;
  fields: DirectoryField[];
  can: { create: boolean; edit: boolean; delete: boolean };
  busy: boolean;
  onEdit: () => void;
  onShown: (shown: boolean) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  const active = row.is_active !== false;
  const details = fields
    .slice(1)
    .map((f) =>
      row[f.key] == null || row[f.key] === ""
        ? null
        : f.type === "number"
          ? `${f.label}: ${row[f.key]}`
          : String(row[f.key]),
    )
    .filter(Boolean);
  return (
    <li className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-2.5", !active && "bg-ink-50/70")}>
      <span className="min-w-[200px] flex-1">
        <span className="flex items-center gap-2">
          <span className={cn("text-sm font-medium", active ? "text-ink-900" : "text-ink-500")}>{row.name}</span>
          {!active && <Badge tone="neutral">{t(HIDDEN_WORD)}</Badge>}
        </span>
        {details.length > 0 && <span className="block text-xs text-ink-500">{details.join(" · ")}</span>}
      </span>
      <span className="ms-auto flex items-center gap-3">
        {can.edit && (
          <>
            <Switch
              size="sm"
              checked={active}
              disabled={busy}
              onChange={(v) => void onShown(v)}
              label={active ? t("deskLists.shown") : t("deskLists.hidden")}
            />
            <button
              type="button"
              aria-label={t("deskLists.editName").replace("{name}", row.name)}
              onClick={onEdit}
              className="inline-flex size-7 items-center justify-center rounded text-ink-400 hover:bg-ink-100 hover:text-ink-700"
            >
              <FaPen className="text-xs" />
            </button>
          </>
        )}
        {can.delete &&
          (asking ? (
            <span className="inline-flex items-center gap-1.5 text-xs">
              <span className="text-ink-600">{t("deskLists.deleteAsk")}</span>
              <button
                type="button"
                className="rounded px-1.5 py-0.5 font-semibold text-brick-600 hover:bg-brick-50"
                onClick={async () => {
                  await onDelete();
                  setAsking(false);
                }}
              >
                {t("deskLists.yes")}
              </button>
              <button
                type="button"
                className="rounded px-1.5 py-0.5 text-ink-500 hover:bg-ink-100"
                onClick={() => setAsking(false)}
              >
                {t("deskLists.no")}
              </button>
            </span>
          ) : (
            <button
              type="button"
              aria-label={t("deskLists.deleteName").replace("{name}", row.name)}
              title={t("deskLists.deleteUnreferencedHint")}
              onClick={() => setAsking(true)}
              className="inline-flex size-7 items-center justify-center rounded text-ink-400 hover:bg-ink-100 hover:text-brick-500"
            >
              <FaTrash className="text-xs" />
            </button>
          ))}
      </span>
    </li>
  );
}

function RowForm({
  fields,
  initial,
  busy,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  fields: DirectoryField[];
  initial: Values;
  busy: boolean;
  submitLabel: string;
  onSubmit: (values: Values) => Promise<void>;
  onCancel?: () => void;
}) {
  const { t } = useTranslation();
  const [values, setValues] = useState<Values>(initial);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(values);
  };
  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
      {fields.map((f) => (
        <label
          key={f.key}
          className={cn(
            "text-xs text-ink-600",
            f.type === "number" ? "w-28" : f.type === "phone" ? "min-w-[230px] flex-1" : "min-w-[150px] flex-1",
          )}
        >
          {f.label}
          {f.required && <span className="text-brick-500"> *</span>}
          {f.type === "phone" ? (
            <PhoneField size="sm" value={values[f.key] ?? ""} onChange={(v) => setValues((s) => ({ ...s, [f.key]: v }))} />
          ) : (
          <input
            className={field}
            type={f.type === "number" ? "number" : "text"}
            min={f.type === "number" ? 0 : undefined}
            value={values[f.key] ?? ""}
            placeholder={f.placeholder}
            maxLength={255}
            onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
          />
          )}
        </label>
      ))}
      <Button type="submit" size="sm" className="h-9" disabled={busy}>
        {!onCancel && <FaPlus className="me-1.5 text-[10px]" />}
        {submitLabel}
      </Button>
      {onCancel && (
        <Button type="button" size="sm" variant="ghost" className="h-9" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
      )}
    </form>
  );
}
