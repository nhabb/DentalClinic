"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FaArrowRight, FaChevronDown, FaClock, FaSignInAlt, FaUserMd } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import { usePermissions } from "@/lib/permissions";
import { fetchBranches, type Branch } from "@/lib/api/settings";
import { fetchFloor, moveVisit, type BoardVisit, type FloorBoard as Board } from "@/lib/api/floor";
import {
  ROOM_WARN_MINUTES,
  WAIT_WARN_MINUTES,
  clock,
  currentStep,
  dayFigures,
  durationWords,
  isOpenVisit,
  minutesBetween,
} from "@/lib/floor/flow";
import { CheckInModal } from "@/components/floor/CheckInModal";
import { MoveVisitModal, type PendingMove } from "@/components/floor/MoveVisitModal";
import { VisitDrawer } from "@/components/floor/VisitDrawer";
import {
  ROOM_KIND_ICON,
  VISIT_STATUS_TONE,
  VISIT_STATUS_WORD,
  WAITING_ICON,
  WAITING_WORD,
} from "@/components/floor/floor-words";

/** Other desks move patients too: the board reads again this often while open. */
const REFRESH_MS = 15_000;
/** Timers on the cards move this often. */
const TICK_MS = 30_000;

/**
 * The rooms board: today's patients by where they are, the waiting area and
 * each room, with the dentist and assistant and how long they have been
 * there. A card is dragged to another column (or moved with its arrow) and
 * opens to its visit's steps; finished visits fold away under "Done today".
 */
export function FloorBoard() {
  const { can } = usePermissions();
  const canEdit = can("rooms:move");

  const [branches, setBranches] = useState<Branch[]>([]);
  // "" lets the API pick: the user's own branch, else the clinic's default.
  const [branchId, setBranchId] = useState("");
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [loadedAt, setLoadedAt] = useState<string | null>(null);
  const [openVisitId, setOpenVisitId] = useState<string | null>(null);
  const [moving, setMoving] = useState<PendingMove | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Only the newest read may land: a slow one for another branch must not overwrite it.
  const latest = useRef(0);
  const load = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const next = await fetchFloor(branchId || undefined);
      if (mine !== latest.current) return;
      setBoard(next);
      setLoadedAt(new Date().toISOString());
      setError("");
    } catch (err) {
      if (mine === latest.current) setError(errorText(err, "Could not load the rooms board."));
    }
  }, [branchId]);

  useEffect(() => {
    void load();
    const refresh = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    const tick = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => {
      clearInterval(refresh);
      clearInterval(tick);
    };
  }, [load]);

  useEffect(() => {
    fetchBranches()
      .then((all) => setBranches(all.filter((b) => b.is_active)))
      .catch(() => setBranches([]));
  }, []);

  const columns = useMemo(() => {
    const byPlace = new Map<string, BoardVisit[]>();
    for (const v of board?.visits ?? []) {
      if (!isOpenVisit(v)) continue;
      const place = currentStep(v)?.room_id ?? "";
      byPlace.set(place, [...(byPlace.get(place) ?? []), v]);
    }
    return byPlace;
  }, [board]);

  if (!board) {
    return error ? (
      <p className="rounded-xl bg-brick-50 px-4 py-3 text-sm text-brick-700">{error}</p>
    ) : (
      <p className="py-16 text-center text-sm text-ink-400">Loading the rooms board…</p>
    );
  }

  const figures = dayFigures(board.visits, now);
  const finished = board.visits.filter((v) => !isOpenVisit(v));
  const openVisit = board.visits.find((v) => v.id === openVisitId) ?? null;

  /** A card dropped on a column: back to waiting at once; into a room, ask who is there. */
  const dropOn = async (place: string, visitId: string) => {
    const visit = board.visits.find((v) => v.id === visitId);
    if (!visit || (currentStep(visit)?.room_id ?? "") === place) return;
    if (place !== "") {
      setMoving({ visit, roomId: place });
      return;
    }
    try {
      await moveVisit(visit.id, { room_id: null });
      toast.success(`${visit.patient.name} → ${WAITING_WORD}`);
      void load();
    } catch (err) {
      toast.error(errorText(err, "Could not move the patient."));
    }
  };

  const column = (place: string, title: string, Icon: typeof WAITING_ICON, hint?: React.ReactNode) => {
    const visits = columns.get(place) ?? [];
    const isRoom = place !== "";
    return (
      <section
        key={place || "waiting"}
        aria-label={title}
        onDragOver={(e) => {
          if (!canEdit) return;
          e.preventDefault();
          setDropTarget(place);
        }}
        onDragLeave={() => setDropTarget((t) => (t === place ? null : t))}
        onDrop={(e) => {
          e.preventDefault();
          setDropTarget(null);
          void dropOn(place, e.dataTransfer.getData("text/plain"));
        }}
        className={cn(
          "flex w-64 shrink-0 flex-col rounded-2xl border p-2.5 transition-colors",
          dropTarget === place ? "border-brand-400 bg-brand-50/60" : "border-ink-100 bg-ink-50/60",
        )}
      >
        <header className="mb-2 flex items-center justify-between gap-2 px-1">
          <span className="flex min-w-0 items-center gap-2 text-sm font-semibold text-ink-900">
            <Icon className="shrink-0 text-ink-400" />
            <span className="truncate">{title}</span>
          </span>
          {isRoom ? (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                visits.length ? "bg-brand-100 text-brand-700" : "bg-leaf-50 text-leaf-700",
              )}
            >
              {visits.length ? "In use" : "Free"}
            </span>
          ) : (
            <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-ink-600">
              {visits.length}
            </span>
          )}
        </header>
        {hint}
        <div className="flex min-h-[120px] flex-col gap-2">
          {visits.map((v) => (
            <VisitCard
              key={v.id}
              visit={v}
              now={now}
              canEdit={canEdit}
              onOpen={() => setOpenVisitId(v.id)}
              onMove={() => setMoving({ visit: v })}
            />
          ))}
          {visits.length === 0 && (
            <p className="rounded-xl border border-dashed border-ink-200 px-3 py-6 text-center text-xs text-ink-400">
              {isRoom ? "Nobody here" : "Nobody waiting"}
            </p>
          )}
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        {branches.length > 1 && (
          <select
            value={branchId || board.branch_id}
            onChange={(e) => setBranchId(e.target.value)}
            aria-label="Branch"
            className={cn(inputClass, "h-10 w-auto min-w-40")}
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )}
        <dl className="flex flex-wrap items-center gap-2 text-xs">
          {(
            [
              ["Waiting", figures.waiting],
              ["In rooms", figures.inRooms],
              ["Done today", figures.done],
              ["Average wait", figures.averageWait === null ? "—" : durationWords(figures.averageWait)],
              ["Average visit", figures.averageStay === null ? "—" : durationWords(figures.averageStay)],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="rounded-xl border border-ink-100 bg-white px-3 py-1.5">
              <dt className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">{label}</dt>
              <dd className="font-semibold tabular-nums text-ink-900">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="ms-auto flex items-center gap-3">
          {loadedAt && <span className="text-xs text-ink-400">Updated {clock(loadedAt)}</span>}
          {canEdit && (
            <Button onClick={() => setCheckingIn(true)}>
              <FaSignInAlt /> Check in
            </Button>
          )}
        </div>
      </div>

      {error && <p className="rounded-xl bg-brick-50 px-4 py-3 text-sm text-brick-700">{error}</p>}

      {board.rooms.length === 0 && (
        <p className="rounded-xl bg-honey-50 px-4 py-3 text-sm text-honey-900">
          This branch has no rooms yet.{" "}
          <Link href="/admin/settings/lists?tab=rooms" className="font-semibold underline">
            Add rooms in Settings
          </Link>{" "}
          (Room 1, X-ray…), then move patients into them here.
        </p>
      )}

      <div className="flex gap-3 overflow-x-auto pb-3">
        {column(
          "",
          WAITING_WORD,
          WAITING_ICON,
          board.expected.length > 0 && canEdit ? (
            <button
              type="button"
              onClick={() => setCheckingIn(true)}
              className="mb-2 rounded-lg px-2 py-1 text-start text-xs font-medium text-brand-700 hover:bg-brand-50"
            >
              {board.expected.length} more expected today: check in
            </button>
          ) : undefined,
        )}
        {board.rooms.map((r) =>
          column(r.id, r.is_active === false ? `${r.name} (hidden)` : r.name, ROOM_KIND_ICON[r.kind]),
        )}
        {/* A patient in a room the board was not sent (it should not happen) still shows. */}
        {[...columns.keys()]
          .filter((place) => place !== "" && !board.rooms.some((r) => r.id === place))
          .map((place) =>
            column(place, currentStep(columns.get(place)![0])?.room_name ?? "Room", ROOM_KIND_ICON.other),
          )}
      </div>

      {finished.length > 0 && (
        <section className="rounded-2xl border border-ink-100 bg-white">
          <button
            type="button"
            onClick={() => setShowDone((v) => !v)}
            aria-expanded={showDone}
            className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-ink-800"
          >
            Done today ({finished.length})
            <FaChevronDown className={cn("text-xs text-ink-400 transition-transform", showDone && "rotate-180")} />
          </button>
          {showDone && (
            <ul className="divide-y divide-ink-100 border-t border-ink-100">
              {finished.map((v) => (
                <li key={v.id}>
                  <button
                    type="button"
                    onClick={() => setOpenVisitId(v.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-start hover:bg-ink-50"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-ink-900">{v.patient.name}</span>
                      <span className="block truncate text-xs text-ink-500">
                        {v.steps
                          .filter((s) => s.room_name)
                          .map((s) => [s.room_name, s.doctor_name].filter(Boolean).join(" · "))
                          .join(" → ") || "No room"}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span className="text-xs tabular-nums text-ink-500">
                        {durationWords(minutesBetween(v.checked_in_at, v.finished_at, now))}
                      </span>
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1", VISIT_STATUS_TONE[v.status])}>
                        {VISIT_STATUS_WORD[v.status]}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <CheckInModal
        open={checkingIn}
        board={board}
        canWalkIn={can("appointments:create")}
        onClose={() => setCheckingIn(false)}
        onCheckedIn={() => void load()}
      />
      <MoveVisitModal pending={moving} board={board} onClose={() => setMoving(null)} onMoved={() => void load()} />
      <VisitDrawer
        visit={openVisit}
        canEdit={canEdit}
        onClose={() => setOpenVisitId(null)}
        onMove={(v) => {
          setOpenVisitId(null);
          setMoving({ visit: v });
        }}
        onChanged={() => void load()}
      />
    </div>
  );
}

/** One patient on the board: who, why, with whom, and for how long. */
function VisitCard({
  visit,
  now,
  canEdit,
  onOpen,
  onMove,
}: {
  visit: BoardVisit;
  now: number;
  canEdit: boolean;
  onOpen: () => void;
  onMove: () => void;
}) {
  const step = currentStep(visit);
  const minutes = step ? minutesBetween(step.started_at, null, now) : 0;
  const long = step?.room_id ? minutes >= ROOM_WARN_MINUTES : minutes >= WAIT_WARN_MINUTES;
  return (
    <div
      role="button"
      tabIndex={0}
      draggable={canEdit}
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", visit.id);
        e.dataTransfer.effectAllowed = "move";
      }}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      title={canEdit ? "Drag to another room, or open for its steps" : undefined}
      className={cn(
        "rounded-xl border border-ink-100 bg-white p-3 shadow-sm transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400",
        canEdit && "cursor-grab active:cursor-grabbing",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink-900">{visit.patient.name}</p>
          <p className="truncate text-xs text-ink-500">
            {[visit.appointment.start, visit.appointment.reason || "Appointment", visit.walk_in ? "walk-in" : ""]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            aria-label={`Move ${visit.patient.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onMove();
            }}
            className="shrink-0 rounded-lg p-1.5 text-ink-400 hover:bg-brand-50 hover:text-brand-700"
          >
            <FaArrowRight className="text-xs rtl:rotate-180" />
          </button>
        )}
      </div>
      {step?.doctor_name && (
        <p className="mt-2 flex items-center gap-1.5 truncate text-xs text-ink-700">
          <FaUserMd className="shrink-0 text-ink-400" />
          {step.doctor_name}
          {step.assistant_name ? ` + ${step.assistant_name}` : ""}
        </p>
      )}
      <p
        className={cn(
          "mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums",
          long ? "bg-honey-50 text-honey-800" : "bg-ink-50 text-ink-600",
        )}
        title={step ? `Since ${clock(step.started_at)}` : undefined}
      >
        <FaClock className="text-[10px]" /> {durationWords(minutes)}
      </p>
    </div>
  );
}
