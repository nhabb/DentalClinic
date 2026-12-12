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
import { HIDDEN_WORD, HIDE_HELP, LIST_WORDS, TOOTH_EFFECT_HELP, TOOTH_EFFECT_WORD } from "./lists-words";

const field = cn(inputClass, "h-9 rounded-lg px-2.5 text-sm");

/**
 * One of the clinic's lists (treatments, lab work types, lab materials):
 * add, rename, put in order, hide or show, delete what nothing uses. Every
 * change is saved at once and the other screens read the new list on their
 * next load. Read-only without clinic:settings.
 */
export function ListEditor({ list, canEdit }: { list: ClinicListPath; canEdit: boolean }) {
  const words = LIST_WORDS[list];
  const withEffect = list === "procedures";
  const [items, setItems] = useState<ListItem[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await fetchList(list, true));
    } catch (err) {
      toast.error(errorText(err, `Could not load the ${words.item}s.`));
      setItems([]);
    }
  }, [list, words.item]);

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
      toast.error(errorText(err, "Could not save the change."));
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
    <section className="rounded-2xl border border-gray-200 bg-white">
      <header className="border-b border-gray-100 px-5 py-4">
        <h3 className="font-semibold text-gray-900">{words.title}</h3>
        <p className="mt-0.5 text-sm text-gray-500">{words.help}</p>
        {withEffect && <p className="mt-1 text-xs text-gray-400">{TOOTH_EFFECT_HELP}</p>}
      </header>

      {items === null ? (
        <p className="px-5 py-4 text-sm text-gray-500">Loading…</p>
      ) : (
        <ul className="divide-y divide-gray-100">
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
              onRename={(label) => save(() => updateListItem(list, item.id, { label }), `Renamed to "${label}".`)}
              onEffect={(tooth_effect) => save(() => updateListItem(list, item.id, { tooth_effect }))}
              onShown={(is_active) =>
                save(
                  () => updateListItem(list, item.id, { is_active }),
                  is_active ? `"${item.label}" is offered again.` : `"${item.label}" is hidden.`,
                )
              }
              onDelete={() => save(() => deleteListItem(list, item.id), `"${item.label}" deleted.`)}
            />
          ))}
        </ul>
      )}

      {canEdit && items !== null && (
        <AddRow
          placeholder={words.placeholder}
          item={words.item}
          withEffect={withEffect}
          busy={busy}
          onAdd={(label, tooth_effect) => save(() => addListItem(list, { label, tooth_effect }), `"${label}" added.`)}
        />
      )}
      {items !== null && <p className="border-t border-gray-100 px-5 py-2.5 text-xs text-gray-400">{HIDE_HELP}</p>}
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
    <li className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-2.5", !item.is_active && "bg-gray-50/70")}>
      {canEdit && (
        <span className="flex flex-col">
          <button
            type="button"
            aria-label={`Move ${item.label} up`}
            disabled={first || busy}
            onClick={() => onMove(-1)}
            className="rounded p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-25"
          >
            <FaArrowUp className="text-[10px]" />
          </button>
          <button
            type="button"
            aria-label={`Move ${item.label} down`}
            disabled={last || busy}
            onClick={() => onMove(1)}
            className="rounded p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-25"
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
          <Button type="submit" size="sm" className="h-9" disabled={busy} aria-label="Save the name">
            <FaCheck className="text-xs" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-9"
            aria-label="Cancel"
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
          <span className={cn("text-sm", item.is_active ? "text-gray-900" : "text-gray-500")}>{item.label}</span>
          {!item.is_active && <Badge tone="neutral">{HIDDEN_WORD}</Badge>}
          {canEdit && (
            <button
              type="button"
              aria-label={`Rename ${item.label}`}
              onClick={() => setEditing(true)}
              className="rounded p-1 text-gray-300 hover:bg-gray-100 hover:text-gray-600"
            >
              <FaPen className="text-[10px]" />
            </button>
          )}
        </span>
      )}

      {withEffect &&
        (canEdit ? (
          <select
            aria-label={`What ${item.label} does to the tooth`}
            className={cn(field, "w-auto text-xs")}
            value={item.tooth_effect ?? "none"}
            disabled={busy}
            onChange={(e) => void onEffect(e.target.value === "none" ? null : (e.target.value as ToothEffect))}
          >
            {(["none", "removes", "restores"] as const).map((v) => (
              <option key={v} value={v}>
                {TOOTH_EFFECT_WORD[v]}
              </option>
            ))}
          </select>
        ) : (
          item.tooth_effect && <span className="text-xs text-gray-500">{TOOTH_EFFECT_WORD[item.tooth_effect]}</span>
        ))}

      {canEdit && (
        <span className="ms-auto flex items-center gap-3">
          <Switch
            size="sm"
            checked={item.is_active}
            disabled={busy}
            onChange={(shown) => void onShown(shown)}
            label={item.is_active ? "Shown" : "Hidden"}
          />
          {asking ? (
            <span className="inline-flex items-center gap-1.5 text-xs">
              <span className="text-gray-600">Delete?</span>
              <button
                type="button"
                className="rounded px-1.5 py-0.5 font-semibold text-red-600 hover:bg-red-50"
                onClick={async () => {
                  await onDelete();
                  setAsking(false);
                }}
              >
                Yes
              </button>
              <button
                type="button"
                className="rounded px-1.5 py-0.5 text-gray-500 hover:bg-gray-100"
                onClick={() => setAsking(false)}
              >
                No
              </button>
            </span>
          ) : (
            <button
              type="button"
              aria-label={`Delete ${item.label}`}
              title="Delete (only when nothing uses it; otherwise hide it)"
              onClick={() => setAsking(true)}
              className="inline-flex size-7 items-center justify-center rounded text-gray-400 hover:bg-gray-100 hover:text-red-500"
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
  item,
  withEffect,
  busy,
  onAdd,
}: {
  placeholder: string;
  item: string;
  withEffect: boolean;
  busy: boolean;
  onAdd: (label: string, effect: ToothEffect | null) => Promise<boolean>;
}) {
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
      className="flex flex-wrap items-center gap-2 border-t border-gray-100 bg-gray-50/50 px-5 py-3"
    >
      <input
        className={cn(field, "min-w-[200px] flex-1")}
        value={label}
        maxLength={100}
        placeholder={placeholder}
        aria-label={`New ${item}`}
        onChange={(e) => setLabel(e.target.value)}
      />
      {withEffect && (
        <select
          aria-label="What it does to the tooth"
          className={cn(field, "w-auto text-xs")}
          value={effect}
          onChange={(e) => setEffect(e.target.value as ToothEffect | "none")}
        >
          {(["none", "removes", "restores"] as const).map((v) => (
            <option key={v} value={v}>
              {TOOTH_EFFECT_WORD[v]}
            </option>
          ))}
        </select>
      )}
      <Button type="submit" size="sm" className="h-9" disabled={busy || !label.trim()}>
        <FaPlus className="me-1.5 text-[10px]" /> Add {item}
      </Button>
    </form>
  );
}
