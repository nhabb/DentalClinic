"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FaArrowDown, FaArrowUp, FaPlus, FaTrash } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/FormField";
import { Switch } from "@/components/ui/Switch";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import { fetchBranches, type Branch } from "@/lib/api/settings";
import { useTranslation } from "@/lib/i18n";
import {
  ROOM_KIND_WORD,
  addRoom,
  deleteRoom,
  fetchRooms,
  reorderRooms,
  updateRoom,
  type Room,
  type RoomKind,
} from "@/lib/api/rooms";

const KINDS = Object.keys(ROOM_KIND_WORD) as RoomKind[];

/**
 * A branch's rooms, for the rooms board: name, kind, order, shown or
 * hidden. A room a visit has used can be hidden, not deleted, so past visits
 * keep it.
 */
export function RoomsEditor({ can }: { can: { create: boolean; edit: boolean; delete: boolean } }) {
  const { t } = useTranslation();
  const canEdit = can.edit;
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState("");
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<RoomKind>("treatment");

  useEffect(() => {
    fetchBranches()
      .then((all) => {
        const active = all.filter((b) => b.is_active);
        setBranches(active);
        setBranchId((current) => current || (active.find((b) => b.is_default) ?? active[0])?.id || "");
      })
      .catch(() => setBranches([]));
  }, []);

  const load = useCallback(async () => {
    if (!branchId) return;
    try {
      setRooms(await fetchRooms(branchId, true));
    } catch (err) {
      toast.error(errorText(err, t("deskLists.rooms.loadFailed")));
      setRooms([]);
    }
  }, [branchId, t]);

  useEffect(() => {
    setRooms(null);
    void load();
  }, [load]);

  const save = async (run: () => Promise<unknown>, said?: string) => {
    setBusy(true);
    try {
      await run();
      if (said) toast.success(said);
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
    if (!rooms) return;
    const ids = rooms.map((r) => r.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + by, 0, id);
    setRooms(ids.map((x) => rooms.find((r) => r.id === x)!));
    void save(() => reorderRooms(Number(branchId), ids));
  };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    if (await save(() => addRoom({ name: clean, kind, branch_id: Number(branchId) }), t("deskLists.rooms.added").replace("{name}", clean))) {
      setName("");
    }
  };

  return (
    <section className="rounded-lg border border-ink-200 bg-card">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 px-5 py-4">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-900">{t("nav.rooms")}</h3>
          <p className="mt-0.5 text-sm text-ink-500">{t("deskLists.rooms.help")}</p>
        </div>
        {branches.length > 1 && (
          <select
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            aria-label={t("deskFloor.branch")}
            className={cn(inputClass, "h-10 w-auto min-w-40")}
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
      </header>

      {rooms === null ? (
        <p className="px-5 py-4 text-sm text-ink-500">{t("common.loading")}</p>
      ) : rooms.length === 0 ? (
        <p className="px-5 py-4 text-sm text-ink-500">{t("deskLists.rooms.empty")}</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {rooms.map((room, index) => (
            <li key={room.id} className={cn("flex flex-wrap items-center gap-3 px-5 py-2.5", !room.is_active && "opacity-60")}>
              {canEdit && (
                <span className="flex flex-col">
                  <button
                    type="button"
                    aria-label={t("deskLists.moveUp").replace("{name}", room.name)}
                    disabled={busy || index === 0}
                    onClick={() => move(index, -1)}
                    className="text-[10px] text-ink-400 hover:text-ink-700 disabled:opacity-30"
                  >
                    <FaArrowUp />
                  </button>
                  <button
                    type="button"
                    aria-label={t("deskLists.moveDown").replace("{name}", room.name)}
                    disabled={busy || index === rooms.length - 1}
                    onClick={() => move(index, 1)}
                    className="text-[10px] text-ink-400 hover:text-ink-700 disabled:opacity-30"
                  >
                    <FaArrowDown />
                  </button>
                </span>
              )}
              {canEdit ? (
                <input
                  defaultValue={room.name}
                  maxLength={60}
                  aria-label={t("deskLists.rooms.nameLabel")}
                  onBlur={(e) => {
                    const field = e.target;
                    const next = field.value.trim();
                    if (!next || next === room.name) {
                      field.value = room.name;
                      return;
                    }
                    // A refused name goes back to the saved one.
                    void save(() => updateRoom(room.id, { name: next }), t("deskLists.rooms.renamed").replace("{name}", next)).then((ok) => {
                      if (!ok) field.value = room.name;
                    });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  }}
                  className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-sm font-medium text-ink-900 hover:border-ink-200 focus:border-brand-400 focus:outline-none"
                />
              ) : (
                <span className="min-w-0 flex-1 text-sm font-medium text-ink-900">{room.name}</span>
              )}
              {canEdit ? (
                <select
                  value={room.kind}
                  aria-label={t("deskLists.rooms.kindOf").replace("{name}", room.name)}
                  onChange={(e) => void save(() => updateRoom(room.id, { kind: e.target.value as RoomKind }))}
                  className="rounded-lg border border-ink-200 bg-card px-2 py-1 text-xs text-ink-700"
                >
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {t(`deskLists.roomKind.${k}`)}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs text-ink-500">{t(`deskLists.roomKind.${room.kind}`)}</span>
              )}
              {canEdit && (
                <Switch
                  checked={room.is_active}
                  onChange={(on) =>
                    void save(
                      () => updateRoom(room.id, { is_active: on }),
                      t(on ? "deskLists.onBoardAgain" : "deskLists.rooms.hidden").replace("{name}", room.name),
                    )
                  }
                  label={room.is_active ? t("deskLists.roomShown") : t("deskLists.roomHidden")}
                />
              )}
              {can.delete && (
                <button
                  type="button"
                  aria-label={t("deskLists.deleteName").replace("{name}", room.name)}
                  disabled={busy}
                  onClick={() => void save(() => deleteRoom(room.id), t("deskLists.rooms.deleted").replace("{name}", room.name))}
                  className="rounded-lg p-1.5 text-ink-400 hover:bg-brick-50 hover:text-brick-700"
                >
                  <FaTrash className="text-xs" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {can.create && rooms !== null && branchId && (
        <form onSubmit={add} className="flex flex-wrap items-center gap-2 border-t border-ink-100 px-5 py-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder={t("deskLists.rooms.newPlaceholder")}
            aria-label={t("deskLists.rooms.newName")}
            className={cn(inputClass, "h-10 min-w-0 flex-1")}
          />
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as RoomKind)}
            aria-label={t("deskLists.rooms.newKind")}
            className={cn(inputClass, "h-10 w-auto")}
          >
            {KINDS.map((k) => (
              <option key={k} value={k}>
                {t(`deskLists.roomKind.${k}`)}
              </option>
            ))}
          </select>
          <Button type="submit" disabled={busy || !name.trim()}>
            <FaPlus /> {t("deskLists.rooms.add")}
          </Button>
        </form>
      )}
      <p className="border-t border-ink-100 px-5 py-2.5 text-xs text-ink-400">{t("deskLists.rooms.hiddenHelp")}</p>
    </section>
  );
}
