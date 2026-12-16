"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FaArrowDown, FaArrowUp, FaCheck, FaPen, FaPlus, FaTimes, FaTrash } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/Badge";
import { Switch } from "@/components/ui/Switch";
import { inputClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import {
  addListItem,
  deleteListItem,
  fetchList,
  reorderList,
  updateListItem,
  type ClinicListPath,
  type ListItem,
  type ToothEffect,
} from "@/lib/api/clinic-lists";
import { invalidateClinicList } from "@/lib/useClinicList";
import { useTranslation } from "@/lib/i18n";
import { HIDDEN_WORD, HIDE_HELP, LIST_WORDS, TOOTH_EFFECT_HELP, TOOTH_EFFECT_WORD } from "./lists-words";

const field = cn(inputClass, "h-9 rounded-lg px-2.5 text-sm");

/**
 * One of the clinic's lists (treatments, lab work types, lab materials):
 * add, rename, put in order, hide or show, delete what nothing uses. Every
 * change is saved at once and the other screens read the new list on their
 * next load. Read-only without clinic:settings.
 */
export function ListEditor({ list, canEdit }: { list: ClinicListPath; canEdit: boolean }) {
  const { t } = useTranslation();
  const words = LIST_WORDS[list];
  const withEffect = list === "procedures";
  const [items, setItems] = useState<ListItem[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await fetchList(list, true));
    } catch (err) {
      toast.error(errorText(err, t(words.loadFailed)));
      setItems([]);
    }
  }, [list, words.loadFailed, t]);

  useEffect(() => {
    void load();
  }, [load]);

  /** Saves one change, says what went wrong in the API's words, and re-reads the list. */
  const save = async (run: () => Promise<unknown>, done?: string) => {
    setBusy(true);
    try {
      await run();
      invalidateClinicList(list);
      if (done) toast.success(done);
      await load();
      return true;
    } catch (err) {
      toast.error(errorText(err, t("deskLists.saveFailed")));
      await load();
      return false;
    } finally {
      setBusy(false);
    }
  };

  const move = (index: number, by: -1 | 1) => {
    if (!items) return;
    const ids = items.map((i) => i.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + by, 0, id);
    // Shown at once, saved behind.
    setItems(ids.map((x) => items.find((i) => i.id === x)!));
    void save(() => reorderList(list, ids));
  };

  return (
    <section className="rounded-lg border border-ink-200 bg-card">
      <header className="border-b border-ink-100 px-5 py-4">
        <h3 className="text-[15px] font-semibold text-ink-900">{t(words.title)}</h3>
        <p className="mt-0.5 text-sm text-ink-500">{t(words.help)}</p>
        {withEffect && <p className="mt-1 text-xs text-ink-400">{t(TOOTH_EFFECT_HELP)}</p>}
      </header>

      {items === null ? (
        <p className="px-5 py-4 text-sm text-ink-500">{t("common.loading")}</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {items.map((item, index) => (
            <ItemRow
              key={item.id}
              item={item}
              withEffect={withEffect}
              canEdit={canEdit}
              busy={busy}
              first={index === 0}
              last={index === items.length - 1}
              onMove={(by) => move(index, by)}
              onRename={(label) => save(() => updateListItem(list, item.id, { label }), t("deskLists.renamed").replace("{name}", label))}
              onEffect={(tooth_effect) => save(() => updateListItem(list, item.id, { tooth_effect }))}
              onShown={(is_active) =>
                save(
                  () => updateListItem(list, item.id, { is_active }),
                  t(is_active ? "deskLists.offeredAgainQuoted" : "deskLists.hiddenQuoted").replace("{name}", item.label),
                )
              }
              onDelete={() => save(() => deleteListItem(list, item.id), t("deskLists.deletedQuoted").replace("{name}", item.label))}
            />
          ))}
        </ul>
      )}

      {canEdit && items !== null && (
        <AddRow
          placeholder={t(words.placeholder)}
          addLabel={t(words.add)}
          newLabel={t(words.newItem)}
          withEffect={withEffect}
          busy={busy}
          onAdd={(label, tooth_effect) => save(() => addListItem(list, { label, tooth_effect }), t("deskLists.addedQuoted").replace("{name}", label))}
        />
      )}
      {items !== null && <p className="border-t border-ink-100 px-5 py-2.5 text-xs text-ink-400">{t(HIDE_HELP)}</p>}
    </section>
  );
}

function ItemRow({
  item,
  withEffect,
  canEdit,
  busy,
  first,
  last,
  onMove,
  onRename,
  onEffect,
  onShown,
  onDelete,
}: {
  item: ListItem;
  withEffect: boolean;
  canEdit: boolean;
  busy: boolean;
  first: boolean;
  last: boolean;
  onMove: (by: -1 | 1) => void;
  onRename: (label: string) => Promise<boolean>;
  onEffect: (effect: ToothEffect | null) => Promise<boolean>;
  onShown: (shown: boolean) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(item.label);
  const [asking, setAsking] = useState(false);

  const rename = async (e: FormEvent) => {
    e.preventDefault();
    const next = label.trim();
    if (!next || next === item.label) {
      setEditing(false);
      setLabel(item.label);
      return;
    }
    if (await onRename(next)) setEditing(false);
  };

  return (
    <li className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-2.5", !item.is_active && "bg-ink-50/70")}>
      {canEdit && (
        <span className="flex flex-col">
          <button
            type="button"
            aria-label={t("deskLists.moveUp").replace("{name}", item.label)}
            disabled={first || busy}
            onClick={() => onMove(-1)}
            className="rounded p-0.5 text-ink-400 hover:text-ink-700 disabled:opacity-25"
          >
            <FaArrowUp className="text-[10px]" />
          </button>
          <button
            type="button"
            aria-label={t("deskLists.moveDown").replace("{name}", item.label)}
            disabled={last || busy}
            onClick={() => onMove(1)}
            className="rounded p-0.5 text-ink-400 hover:text-ink-700 disabled:opacity-25"
          >
            <FaArrowDown className="text-[10px]" />
          </button>
        </span>
      )}

      {editing ? (
        <form onSubmit={rename} className="flex min-w-[220px] flex-1 items-center gap-1.5">
          <input
            autoFocus
            className={cn(field, "flex-1")}
            value={label}
            maxLength={100}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setEditing(false);
                setLabel(item.label);
              }
            }}
          />
          <Button type="submit" size="sm" className="h-9" disabled={busy} aria-label={t("deskLists.saveName")}>
            <FaCheck className="text-xs" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-9"
            aria-label={t("common.cancel")}
            onClick={() => {
              setEditing(false);
              setLabel(item.label);
            }}
          >
            <FaTimes className="text-xs" />
          </Button>
        </form>
      ) : (
        <span className="flex min-w-[160px] flex-1 items-center gap-2">
          <span className={cn("text-sm", item.is_active ? "text-ink-900" : "text-ink-500")}>{item.label}</span>
          {!item.is_active && <Badge tone="neutral">{t(HIDDEN_WORD)}</Badge>}
          {canEdit && (
            <button
              type="button"
              aria-label={t("deskLists.rename").replace("{name}", item.label)}
              onClick={() => setEditing(true)}
              className="rounded p-1 text-ink-300 hover:bg-ink-100 hover:text-ink-600"
            >
              <FaPen className="text-[10px]" />
            </button>
          )}
        </span>
      )}

      {withEffect &&
        (canEdit ? (
          <select
            aria-label={t("deskLists.toothEffectOf").replace("{name}", item.label)}
            className={cn(field, "w-auto text-xs")}
            value={item.tooth_effect ?? "none"}
            disabled={busy}
            onChange={(e) => void onEffect(e.target.value === "none" ? null : (e.target.value as ToothEffect))}
          >
            {(["none", "removes", "restores"] as const).map((v) => (
              <option key={v} value={v}>
                {t(TOOTH_EFFECT_WORD[v])}
              </option>
            ))}
          </select>
        ) : (
          item.tooth_effect && <span className="text-xs text-ink-500">{t(TOOTH_EFFECT_WORD[item.tooth_effect])}</span>
        ))}

      {canEdit && (
        <span className="ms-auto flex items-center gap-3">
          <Switch
            size="sm"
            checked={item.is_active}
            disabled={busy}
            onChange={(shown) => void onShown(shown)}
            label={item.is_active ? t("deskLists.shown") : t("deskLists.hidden")}
          />
          {asking ? (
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
              aria-label={t("deskLists.deleteName").replace("{name}", item.label)}
              title={t("deskLists.deleteUnusedHint")}
              onClick={() => setAsking(true)}
              className="inline-flex size-7 items-center justify-center rounded text-ink-400 hover:bg-ink-100 hover:text-brick-500"
            >
              <FaTrash className="text-xs" />
            </button>
          )}
        </span>
      )}
    </li>
  );
}

function AddRow({
  placeholder,
  addLabel,
  newLabel,
  withEffect,
  busy,
  onAdd,
}: {
  placeholder: string;
  /** "Add treatment", in the page's language. */
  addLabel: string;
  /** "New treatment", the field's accessible name. */
  newLabel: string;
  withEffect: boolean;
  busy: boolean;
  onAdd: (label: string, effect: ToothEffect | null) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const [label, setLabel] = useState("");
  const [effect, setEffect] = useState<ToothEffect | "none">("none");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = label.trim();
    if (!next) return;
    if (await onAdd(next, effect === "none" ? null : effect)) {
      setLabel("");
      setEffect("none");
    }
  };

  return (
    <form
      onSubmit={submit}
      className="flex flex-wrap items-center gap-2 border-t border-ink-100 bg-ink-50/50 px-5 py-3"
    >
      <input
        className={cn(field, "min-w-[200px] flex-1")}
        value={label}
        maxLength={100}
        placeholder={placeholder}
        aria-label={newLabel}
        onChange={(e) => setLabel(e.target.value)}
      />
      {withEffect && (
        <select
          aria-label={t("deskLists.toothEffectNew")}
          className={cn(field, "w-auto text-xs")}
          value={effect}
          onChange={(e) => setEffect(e.target.value as ToothEffect | "none")}
        >
          {(["none", "removes", "restores"] as const).map((v) => (
            <option key={v} value={v}>
              {t(TOOTH_EFFECT_WORD[v])}
            </option>
          ))}
        </select>
      )}
      <Button type="submit" size="sm" className="h-9" disabled={busy || !label.trim()}>
        <FaPlus className="me-1.5 text-[10px]" /> {addLabel}
      </Button>
    </form>
  );
}
