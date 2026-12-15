"use client";

import { useEffect, useRef, useState, type ComponentType, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import {
  FaCube,
  FaFileArchive,
  FaFilePdf,
  FaFlask,
  FaImage,
  FaLock,
  FaPaperclip,
  FaPaperPlane,
  FaPlus,
  FaTimes,
  FaUserFriends,
} from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { inputClass } from "@/components/ui/FormField";
import { clinicToday } from "@/components/billing/quote-doc";
import { cn, formatDateBeirut } from "@/lib/utils";
import { errorText } from "@/lib/api/request";
import {
  addHelpingDoctor,
  CONSULTATION_DIRECTIONS,
  CONSULTATION_STATUSES,
  createConsultation,
  createLab,
  createLabCase,
  createSpecialist,
  deleteConsultation,
  deleteLabCase,
  deleteLabFile,
  downloadLabFile,
  fetchTeam,
  fetchLabs,
  fetchSpecialists,
  LAB_FILE_ACCEPT,
  LAB_FILE_MAX_BYTES,
  labFileKind,
  removeHelpingDoctor,
  updateConsultation,
  updateLabCase,
  uploadLabFile,
  type TeamMember,
  type Consultation,
  type ConsultationDirection,
  type ConsultationStatus,
  type Lab,
  type LabCase,
  type LabCaseStatus,
  type LabFile,
  type LabFileKind,
  type Specialist,
} from "@/lib/api/work-case";
import type { WorkCase } from "./useWorkCases";
import { SendToLabModal } from "./SendToLabModal";
import { labelsByKey, useClinicList } from "@/lib/useClinicList";
import type { ListItem } from "@/lib/api/clinic-lists";
import {
  CONSULTATION_STATUS_WORD,
  DIRECTION_WORD,
  LAB_FILE_HINT,
  LAB_STATUS_WORD,
  NEXT_LAB_STEP,
  STAFF_ONLY_NOTE,
  workTypeFor,
} from "./work-case-words";

/*
 * "Team & lab" under one row of the chart history: the doctor who recorded
 * the work, the clinic and outside doctors who helped, and the lab cases made
 * for it. Staff only, and no cost or fee anywhere: the clinic records what it
 * pays labs and outside doctors as expenses.
 */

/** The chart row this panel is about. */
export interface WorkRecord {
  id: number;
  tooth: string;
  procedure: string;
  status: "completed" | "planned" | "missing";
  /** YYYY-MM-DD, or empty. */
  date: string;
  /** "Dr. First Last" of whoever recorded it, or empty. */
  doctor: string;
}

interface WorkCasePanelProps {
  patientId: number;
  record: WorkRecord;
  work: WorkCase;
  can: (permission: string) => boolean;
  /** Called after any change, to re-read the patient's team and lab cases. */
  onChanged: () => Promise<void> | void;
  /** Closes the section. */
  onClose?: () => void;
}

const field = cn(inputClass, "h-9 rounded-lg px-2.5 text-sm");
const TEETH = /^\d{1,2}(\s*,\s*\d{1,2})*$/;

/** A date column (date-only, sent as midnight UTC) as the clinic reads it. */
const day = (iso: string | null | undefined) => (iso ? formatDateBeirut(iso.slice(0, 10)) : "");

const CONSULTATION_TONE: Record<ConsultationStatus, BadgeTone> = {
  requested: "honey",
  scheduled: "brand",
  completed: "leaf",
  cancelled: "neutral",
};

const LAB_TONE: Record<LabCaseStatus, BadgeTone> = {
  ordered: "honey",
  sent: "brand",
  received: "clay",
  fitted: "leaf",
  cancelled: "neutral",
};

export function WorkCasePanel({ patientId, record, work, can, onChanged, onClose }: WorkCasePanelProps) {
  const [adding, setAdding] = useState<"outside" | "lab" | null>(null);
  const seesOutside = can("specialists:read");
  const seesLab = can("lab:read");
  // The clinic's lab lists, hidden items too: a case keeps showing the work
  // type and material it was made with after they are hidden.
  const workTypes = useClinicList("lab-work-types", { includeHidden: true, enabled: seesLab });
  const materials = useClinicList("lab-materials", { includeHidden: true, enabled: seesLab });

  /** Runs one change, says what went wrong in the API's words, and re-reads on success. */
  const act = async (run: () => Promise<unknown>, done: string, failed: string) => {
    try {
      await run();
      toast.success(done);
      await onChanged();
      return true;
    } catch (err) {
      toast.error(errorText(err, failed));
      return false;
    }
  };

  return (
    <div className="space-y-3 border-t border-ink-200 bg-ink-50/50 px-4 py-4">
      <div className="flex items-center gap-2">
        <p className="text-sm font-semibold text-gray-900">
          {record.procedure}
          {record.tooth && <span className="font-normal text-gray-500"> · tooth {record.tooth}</span>}
        </p>
        <span className="text-xs text-gray-400">{seesLab ? "Team and lab case" : "Team"}</span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ms-auto inline-flex size-7 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <FaTimes className="text-xs" />
          </button>
        )}
      </div>
      <div className={cn("grid gap-3", seesLab && "lg:grid-cols-2")}>
        <Section icon={FaUserFriends} title="Who did this work">
          <ul className="divide-y divide-gray-100">
            <li className="flex flex-wrap items-center gap-2 py-2 text-sm">
              <span className="font-medium text-gray-900">{record.doctor || "—"}</span>
              <Badge tone="brand">Main doctor</Badge>
            </li>
            {work.helpers.map((h) => (
              <li key={`clinic-${h.user_id}`} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <span className="text-gray-900">{h.name}</span>
                <Badge tone="neutral">{h.role_name}</Badge>
                {can("records:edit") && (
                  <RemoveButton
                    label={`Take ${h.name} off this work`}
                    onConfirm={() =>
                      act(() => removeHelpingDoctor(record.id, h.user_id), `${h.name} taken off.`, "Could not take them off.")
                    }
                  />
                )}
              </li>
            ))}
            {seesOutside &&
              work.outside.map((c) => (
                <OutsideDoctorRow key={`outside-${c.id}`} consultation={c} can={can} act={act} />
              ))}
          </ul>

          {(can("records:edit") || (seesOutside && can("specialists:create"))) && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {can("records:edit") && (
                <AddTeamMember
                  excludeNames={[record.doctor]}
                  excludeIds={work.helpers.map((h) => h.user_id)}
                  onPick={(doctor) =>
                    act(
                      () => addHelpingDoctor(record.id, doctor.user_id),
                      `${doctor.name} added.`,
                      "Could not add that doctor.",
                    )
                  }
                />
              )}
              {seesOutside && can("specialists:create") && adding !== "outside" && (
                <Button size="sm" variant="outline" className="h-9" onClick={() => setAdding("outside")}>
                  <FaPlus className="me-1.5 text-[10px]" /> Outside doctor
                </Button>
              )}
            </div>
          )}
          {adding === "outside" && (
            <OutsideDoctorForm
              patientId={patientId}
              record={record}
              onCancel={() => setAdding(null)}
              onSaved={async () => {
                setAdding(null);
                await onChanged();
              }}
            />
          )}
        </Section>

        {seesLab && (
          <Section icon={FaFlask} title="Lab case">
            {work.lab.length === 0 && adding !== "lab" && (
              <p className="py-2 text-sm text-gray-500">No lab case for this work.</p>
            )}
            <ul className="divide-y divide-gray-100">
              {work.lab.map((l) => (
                <LabCaseRow
                  key={l.id}
                  labCase={l}
                  can={can}
                  act={act}
                  onChanged={onChanged}
                  workTypeLabel={labelsByKey(workTypes)}
                  materialLabel={labelsByKey(materials)}
                />
              ))}
            </ul>
            {can("lab:create") && adding !== "lab" && (
              <Button size="sm" variant="outline" className="mt-2 h-9" onClick={() => setAdding("lab")}>
                <FaPlus className="me-1.5 text-[10px]" /> {work.lab.length ? "Another lab case" : "New lab case"}
              </Button>
            )}
            {adding === "lab" && (
              <LabCaseForm
                patientId={patientId}
                record={record}
                workTypes={(workTypes ?? []).filter((i) => i.is_active)}
                materials={(materials ?? []).filter((i) => i.is_active)}
                onCancel={() => setAdding(null)}
                onSaved={async () => {
                  setAdding(null);
                  await onChanged();
                }}
              />
            )}
          </Section>
        )}
      </div>
      <p className="flex items-center gap-1.5 text-xs text-gray-500">
        <FaLock className="text-[10px]" aria-hidden /> {STAFF_ONLY_NOTE}
      </p>
    </div>
  );
}

/** The lab flask is tinted by the case's state; the words stay quiet. */
const FLASK_TONE: Record<BadgeTone, string> = {
  brand: "text-brand-600",
  clay: "text-clay-600",
  honey: "text-honey-600",
  leaf: "text-leaf-600",
  brick: "text-brick-600",
  neutral: "text-ink-400",
};

/**
 * Under the doctor's name on the chart row: one quiet line, "with Dr. Karim
 * +1 · ⚗ At the lab · due Dec 15", the flask tinted by the lab case's state.
 * With nobody and no lab case yet it is a faint "+ Team & lab" (two dashed
 * chips on every row read as clutter). It opens the work's team and lab
 * section under the row.
 */
export function WorkCaseToggle({
  work,
  open,
  onToggle,
  seesLab = true,
}: {
  work: WorkCase;
  open: boolean;
  onToggle: () => void;
  /** False without lab:read (a role, or a plan with no lab cases): nothing here offers a lab. */
  seesLab?: boolean;
}) {
  const helped = [
    ...work.helpers.map((h) => h.name),
    ...work.outside.filter((c) => c.status !== "cancelled").map((c) => c.specialist?.name ?? "Outside doctor"),
  ];
  const lab = work.lab.find((l) => l.status !== "cancelled") ?? null;
  const late = !!lab && lab.status === "sent" && !!lab.due_at && lab.due_at.slice(0, 10) < clinicToday();
  const labWhen =
    lab?.status === "sent" && lab.due_at
      ? ` · due ${day(lab.due_at)}`
      : lab?.status === "fitted" && lab.fitted_at
        ? ` · ${day(lab.fitted_at)}`
        : "";

  const empty = helped.length === 0 && !lab;
  const title =
    [helped.length ? `Helped by ${helped.join(", ")}` : null, lab ? `${lab.lab?.name ?? "Lab"}: ${LAB_STATUS_WORD[lab.status]}` : null]
      .filter(Boolean)
      .join(" · ") || (seesLab ? "Add who helped, or send this work to a lab" : "Add who helped");

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      title={title}
      className={cn(
        "mt-0.5 flex max-w-[260px] flex-wrap items-center gap-x-1.5 gap-y-0.5 rounded text-start text-xs transition-colors",
        open ? "text-brand-700" : empty ? "text-ink-400 hover:text-brand-700" : "text-ink-500 hover:text-ink-900",
      )}
    >
      {empty ? (
        <span className="inline-flex items-center gap-1">
          <FaPlus aria-hidden className="text-[9px]" />
          {seesLab ? "Team & lab" : "Team"}
        </span>
      ) : (
        <>
          {helped.length > 0 && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <FaUserFriends aria-hidden className="shrink-0 text-[10px] opacity-60" />
              <span className="truncate">with {helped[0]}</span>
              {helped.length > 1 && <span className="shrink-0 tabular-nums opacity-70">+{helped.length - 1}</span>}
            </span>
          )}
          {helped.length > 0 && lab && (
            <span aria-hidden className="opacity-40">
              ·
            </span>
          )}
          {lab && (
            <span className={cn("inline-flex items-center gap-1 whitespace-nowrap", late && "text-brick-700")}>
              <FaFlask aria-hidden className={cn("shrink-0 text-[10px]", FLASK_TONE[late ? "brick" : LAB_TONE[lab.status]])} />
              {late ? `Late${labWhen}` : `${LAB_STATUS_WORD[lab.status]}${labWhen}`}
              {!!lab.files?.length && <FaPaperclip className="shrink-0 text-[9px] opacity-60" aria-label="Has files" />}
            </span>
          )}
        </>
      )}
    </button>
  );
}

type Act = (run: () => Promise<unknown>, done: string, failed: string) => Promise<boolean>;

function Section({
  icon: Icon,
  title,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white px-4 py-3">
      <h4 className="flex items-center gap-2 text-sm font-semibold text-gray-900">
        <Icon className="text-brand" /> {title}
      </h4>
      {children}
    </section>
  );
}

/** A remove button that asks once more in place, instead of a browser dialog. */
function RemoveButton({ label, onConfirm }: { label: string; onConfirm: () => Promise<unknown> }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!asking) {
    return (
      <button
        type="button"
        title={label}
        aria-label={label}
        onClick={() => setAsking(true)}
        className="ms-auto rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-red-500"
      >
        <FaTimes className="text-xs" />
      </button>
    );
  }
  return (
    <span className="ms-auto inline-flex items-center gap-1.5 text-xs">
      <span className="text-gray-600">Remove?</span>
      <button
        type="button"
        disabled={busy}
        className="rounded px-1.5 py-0.5 font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
        onClick={async () => {
          setBusy(true);
          await onConfirm();
          setBusy(false);
          setAsking(false);
        }}
      >
        Yes
      </button>
      <button type="button" className="rounded px-1.5 py-0.5 text-gray-500 hover:bg-gray-100" onClick={() => setAsking(false)}>
        No
      </button>
    </span>
  );
}

/** The clinic's team, grouped by role (doctors, assistants, the rest), to list one on this work. */
function AddTeamMember({
  excludeNames,
  excludeIds,
  onPick,
}: {
  excludeNames: string[];
  excludeIds: string[];
  onPick: (m: TeamMember) => Promise<unknown>;
}) {
  const [team, setTeam] = useState<TeamMember[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchTeam()
      .then(setTeam)
      .catch(() => setTeam([]));
  }, []);

  const choices = (team ?? []).filter((m) => !excludeIds.includes(m.user_id) && !excludeNames.includes(m.name));
  // The API sends them in role order; group them under their role's name.
  const groups = choices.reduce<{ role: string; members: TeamMember[] }[]>((acc, m) => {
    const last = acc[acc.length - 1];
    if (last?.role === m.role_name) last.members.push(m);
    else acc.push({ role: m.role_name, members: [m] });
    return acc;
  }, []);
  return (
    <select
      aria-label="Add a clinic doctor or assistant who helped"
      className={cn(field, "w-auto min-w-[220px]")}
      value=""
      disabled={busy || team === null || choices.length === 0}
      onChange={async (e) => {
        const member = choices.find((m) => m.user_id === e.target.value);
        if (!member) return;
        setBusy(true);
        await onPick(member);
        setBusy(false);
      }}
    >
      <option value="">
        {team === null ? "Loading the team…" : choices.length ? "+ Doctor or assistant who helped" : "No one else on the team"}
      </option>
      {groups.map((g) => (
        <optgroup key={g.role} label={g.role}>
          {g.members.map((m) => (
            <option key={m.user_id} value={m.user_id}>
              {m.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

function OutsideDoctorRow({ consultation: c, can, act }: { consultation: Consultation; can: WorkCasePanelProps["can"]; act: Act }) {
  const name = c.specialist?.name ?? "Outside doctor";
  return (
    <li className="py-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-gray-900">
          {name}
          {c.specialist?.specialty && <span className="text-gray-500">, {c.specialist.specialty}</span>}
        </span>
        <Badge tone="clay">Outside</Badge>
        {can("specialists:edit") ? (
          <select
            aria-label={`Status of ${name}'s part`}
            className={cn(field, "h-7 w-auto px-2 text-xs")}
            value={c.status}
            onChange={(e) =>
              act(
                () => updateConsultation(c.id, { status: e.target.value as ConsultationStatus }),
                "Status saved.",
                "Could not save the status.",
              )
            }
          >
            {CONSULTATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {CONSULTATION_STATUS_WORD[s]}
              </option>
            ))}
          </select>
        ) : (
          <Badge tone={CONSULTATION_TONE[c.status]}>{CONSULTATION_STATUS_WORD[c.status]}</Badge>
        )}
        {can("specialists:delete") && (
          <RemoveButton
            label={`Remove ${name} from this work`}
            onConfirm={() => act(() => deleteConsultation(c.id), `${name} removed.`, "Could not remove them.")}
          />
        )}
      </div>
      <p className="mt-0.5 text-xs text-gray-500">
        {DIRECTION_WORD[c.direction]}
        {c.consultation_date && ` · ${day(c.consultation_date)}`}
        {c.reason && ` · ${c.reason}`}
      </p>
    </li>
  );
}

function OutsideDoctorForm({
  patientId,
  record,
  onCancel,
  onSaved,
}: {
  patientId: number;
  record: WorkRecord;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const [specialists, setSpecialists] = useState<Specialist[] | null>(null);
  const [specialistId, setSpecialistId] = useState("");
  const [newName, setNewName] = useState("");
  const [newSpecialty, setNewSpecialty] = useState("");
  const [direction, setDirection] = useState<ConsultationDirection>("visiting");
  const [status, setStatus] = useState<ConsultationStatus>(record.status === "completed" ? "completed" : "scheduled");
  const [date, setDate] = useState(record.date || clinicToday());
  const [reason, setReason] = useState(`${record.procedure}${record.tooth ? ` on tooth ${record.tooth}` : ""}`);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSpecialists()
      .then((list) => {
        const active = list.filter((s) => s.is_active !== false);
        setSpecialists(active);
        setSpecialistId(active.length ? "" : "new");
      })
      .catch(() => {
        setSpecialists([]);
        setSpecialistId("new");
      });
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!specialistId) return toast.error("Choose the outside doctor.");
    if (specialistId === "new" && (!newName.trim() || !newSpecialty.trim()))
      return toast.error("Give the outside doctor's name and specialty.");
    if (!reason.trim()) return toast.error("Say what they did.");
    setSaving(true);
    try {
      const id =
        specialistId === "new"
          ? (await createSpecialist({ name: newName.trim(), specialty: newSpecialty.trim() })).id
          : specialistId;
      await createConsultation({
        patient_id: patientId,
        specialist_id: Number(id),
        record_id: record.id,
        direction,
        status,
        consultation_date: date || undefined,
        reason: reason.trim(),
      });
      toast.success("Outside doctor added.");
      await onSaved();
    } catch (err) {
      toast.error(errorText(err, "Could not add the outside doctor."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs text-gray-600">
          Outside doctor
          <select className={field} value={specialistId} onChange={(e) => setSpecialistId(e.target.value)} disabled={specialists === null}>
            <option value="">{specialists === null ? "Loading…" : "Choose…"}</option>
            {(specialists ?? []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.specialty ? `, ${s.specialty}` : ""}
              </option>
            ))}
            <option value="new">+ Someone new</option>
          </select>
        </label>
        <label className="text-xs text-gray-600">
          Their part
          <select className={field} value={direction} onChange={(e) => setDirection(e.target.value as ConsultationDirection)}>
            {CONSULTATION_DIRECTIONS.map((d) => (
              <option key={d} value={d}>
                {DIRECTION_WORD[d]}
              </option>
            ))}
          </select>
        </label>
        {specialistId === "new" && (
          <>
            <label className="text-xs text-gray-600">
              Name
              <input className={field} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Dr. Rami Saad" maxLength={255} />
            </label>
            <label className="text-xs text-gray-600">
              Specialty
              <input className={field} value={newSpecialty} onChange={(e) => setNewSpecialty(e.target.value)} placeholder="Oral surgeon" maxLength={255} />
            </label>
          </>
        )}
        <label className="text-xs text-gray-600">
          Date
          <input type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label className="text-xs text-gray-600">
          Status
          <select className={field} value={status} onChange={(e) => setStatus(e.target.value as ConsultationStatus)}>
            {CONSULTATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {CONSULTATION_STATUS_WORD[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-gray-600 sm:col-span-2">
          What they did
          <input className={field} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
        </label>
      </div>
      <FormButtons saving={saving} onCancel={onCancel} label="Add outside doctor" />
    </form>
  );
}

function LabCaseRow({
  labCase: l,
  can,
  act,
  onChanged,
  workTypeLabel,
  materialLabel,
}: {
  labCase: LabCase;
  can: WorkCasePanelProps["can"];
  act: Act;
  onChanged: WorkCasePanelProps["onChanged"];
  workTypeLabel: (key: string | null | undefined) => string;
  materialLabel: (key: string | null | undefined) => string;
}) {
  const next = NEXT_LAB_STEP[l.status];
  const [sending, setSending] = useState(false);
  const late = l.status === "sent" && !!l.due_at && l.due_at.slice(0, 10) < clinicToday();
  const what = [
    workTypeLabel(l.work_type),
    l.material && materialLabel(l.material),
    l.shade && `shade ${l.shade}`,
    l.units && l.units > 1 && `${l.units} units`,
    l.tooth_numbers && `teeth ${l.tooth_numbers}`,
  ].filter(Boolean);
  const when =
    l.status === "fitted"
      ? day(l.fitted_at)
      : l.status === "received"
        ? day(l.received_at)
        : l.status === "sent"
          ? [l.sent_at && `sent ${day(l.sent_at)}`, l.due_at && `due ${day(l.due_at)}`].filter(Boolean).join(" · ")
          : l.due_at
            ? `due ${day(l.due_at)}`
            : "";
  return (
    <li className="py-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-gray-900">{l.lab?.name ?? "Lab"}</span>
        <Badge tone={LAB_TONE[l.status]}>{LAB_STATUS_WORD[l.status]}</Badge>
        {late && <Badge tone="brick">Late</Badge>}
        {when && <span className="text-xs text-gray-500">{when}</span>}
        {can("lab:delete") && (
          <RemoveButton
            label="Delete this lab case"
            onConfirm={() => act(() => deleteLabCase(l.id), "Lab case deleted.", "Could not delete the lab case.")}
          />
        )}
      </div>
      <p className="mt-0.5 text-xs text-gray-500">
        {what.join(" · ")}
        {l.lab?.phone && ` · lab ${l.lab.phone}`}
      </p>
      {l.description && <p className="mt-0.5 text-xs text-gray-500">{l.description}</p>}
      <LabFiles labCase={l} can={can} act={act} onChanged={onChanged}>
        {can("lab:edit") && l.status !== "cancelled" && (
          <Button size="sm" className="h-7 px-2.5 text-xs" onClick={() => setSending(true)}>
            <FaPaperPlane className="me-1 text-[10px]" /> Send to lab
          </Button>
        )}
        {next && can("lab:edit") && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs"
            onClick={() =>
              act(
                () => updateLabCase(l.id, { status: next.status }),
                `${LAB_STATUS_WORD[next.status]}.`,
                "Could not update the lab case.",
              )
            }
          >
            {next.label}
          </Button>
        )}
      </LabFiles>
      <SendToLabModal labCase={l} open={sending} onClose={() => setSending(false)} onSent={onChanged} />
    </li>
  );
}

function LabCaseForm({
  patientId,
  record,
  workTypes,
  materials,
  onCancel,
  onSaved,
}: {
  patientId: number;
  record: WorkRecord;
  /** The clinic's shown work types and materials (Settings, Lists). */
  workTypes: ListItem[];
  materials: ListItem[];
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const [labs, setLabs] = useState<Lab[] | null>(null);
  const [labId, setLabId] = useState("");
  const [newLab, setNewLab] = useState("");
  const [workType, setWorkType] = useState("");
  const [material, setMaterial] = useState("");
  // The likeliest work type for this treatment, once the clinic's list is in.
  useEffect(() => {
    if (!workType && workTypes.length) {
      setWorkType(workTypeFor(record.procedure, workTypes.map((w) => w.key)));
    }
  }, [workType, workTypes, record.procedure]);
  const [shade, setShade] = useState("");
  const [units, setUnits] = useState("1");
  const [teeth, setTeeth] = useState(record.tooth);
  const [due, setDue] = useState("");
  const [note, setNote] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<string | null>(null);

  useEffect(() => {
    fetchLabs()
      .then((list) => {
        const active = list.filter((l) => l.is_active !== false);
        setLabs(active);
        setLabId(active.length === 1 ? active[0].id : active.length ? "" : "new");
      })
      .catch(() => {
        setLabs([]);
        setLabId("new");
      });
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!labId) return toast.error("Choose the lab.");
    if (!workType) return toast.error("Choose the work the lab is making.");
    if (labId === "new" && !newLab.trim()) return toast.error("Give the lab's name.");
    if (teeth.trim() && !TEETH.test(teeth.trim())) return toast.error("Teeth are numbers separated by commas, e.g. 14,15.");
    const count = Number(units);
    if (!Number.isInteger(count) || count < 1) return toast.error("Units is a whole number, 1 or more.");
    setSaving(true);
    try {
      const id = labId === "new" ? (await createLab({ name: newLab.trim() })).id : labId;
      const created = await createLabCase({
        patient_id: patientId,
        lab_id: Number(id),
        record_id: record.id,
        work_type: workType,
        material: material || undefined,
        shade: shade.trim() || undefined,
        units: count,
        tooth_numbers: teeth.trim() || undefined,
        due_at: due || undefined,
        description: note.trim() || undefined,
      });
      const sent = files.length ? await uploadAll(created.id, files, setUploading) : 0;
      toast.success(sent ? `Lab case added with ${sent} file${sent > 1 ? "s" : ""}.` : "Lab case added.");
      await onSaved();
    } catch (err) {
      toast.error(errorText(err, "Could not add the lab case."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3 space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs text-gray-600">
          Lab
          <select className={field} value={labId} onChange={(e) => setLabId(e.target.value)} disabled={labs === null}>
            <option value="">{labs === null ? "Loading…" : "Choose…"}</option>
            {(labs ?? []).map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
            <option value="new">+ A new lab</option>
          </select>
        </label>
        {labId === "new" ? (
          <label className="text-xs text-gray-600">
            Lab name
            <input className={field} value={newLab} onChange={(e) => setNewLab(e.target.value)} placeholder="Dental Art Lab" maxLength={255} />
          </label>
        ) : (
          <span className="hidden sm:block" />
        )}
        <label className="text-xs text-gray-600">
          Work
          <select className={field} value={workType} onChange={(e) => setWorkType(e.target.value)}>
            {!workType && <option value="">{workTypes.length ? "Choose…" : "Loading…"}</option>}
            {workTypes.map((w) => (
              <option key={w.key} value={w.key}>
                {w.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-gray-600">
          Material
          <select className={field} value={material} onChange={(e) => setMaterial(e.target.value)}>
            <option value="">Not said</option>
            {materials.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-gray-600">
          Shade
          <input className={field} value={shade} onChange={(e) => setShade(e.target.value)} placeholder="A2" maxLength={20} />
        </label>
        <label className="text-xs text-gray-600">
          Units
          <input type="number" min={1} step={1} className={field} value={units} onChange={(e) => setUnits(e.target.value)} />
        </label>
        <label className="text-xs text-gray-600">
          Teeth
          <input className={field} value={teeth} onChange={(e) => setTeeth(e.target.value)} placeholder="14,15" />
        </label>
        <label className="text-xs text-gray-600">
          Due back
          <input type="date" className={field} value={due} onChange={(e) => setDue(e.target.value)} />
        </label>
        <label className="text-xs text-gray-600 sm:col-span-2">
          Note for the lab
          <input className={field} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </label>
        <label className="text-xs text-gray-600 sm:col-span-2">
          Scans, photos and PDFs
          <input
            type="file"
            multiple
            accept={LAB_FILE_ACCEPT}
            className="mt-1 block w-full text-xs text-gray-600 file:me-3 file:rounded-lg file:border file:border-gray-200 file:bg-white file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-gray-700 hover:file:bg-gray-50"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
          <span className="mt-1 block text-[11px] text-gray-400">{LAB_FILE_HINT}</span>
        </label>
      </div>
      {uploading && <p className="text-xs text-gray-600">Uploading {uploading}…</p>}
      <FormButtons saving={saving} onCancel={onCancel} label="Add lab case" />
    </form>
  );
}

const FILE_ICON: Record<LabFileKind, ComponentType<{ className?: string }>> = {
  scan: FaCube,
  photo: FaImage,
  document: FaFilePdf,
  archive: FaFileArchive,
};

const sizeWord = (bytes: string | number) => {
  const n = Number(bytes);
  return n >= 1024 * 1024 ? `${(n / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
};

/**
 * Uploads the chosen files one after the other and says how many made it.
 * A file the lab case does not keep is refused here, in words, before any
 * upload starts; the API checks the same rules again.
 */
async function uploadAll(labCaseId: string, files: File[], onProgress: (what: string | null) => void): Promise<number> {
  let sent = 0;
  for (const file of files) {
    if (!labFileKind(file.name)) {
      toast.error(`${file.name}: ${LAB_FILE_HINT}`);
      continue;
    }
    if (file.size > LAB_FILE_MAX_BYTES) {
      toast.error(`${file.name} is over 50 MB; zip it or export a lighter scan.`);
      continue;
    }
    onProgress(`${file.name} (${sizeWord(file.size)})`);
    try {
      await uploadLabFile(labCaseId, file);
      sent++;
    } catch (err) {
      toast.error(errorText(err, `Could not upload ${file.name}.`));
    }
  }
  onProgress(null);
  return sent;
}

/**
 * A lab case's files: click one to download it, remove one, attach more.
 * `children` are the case's other actions, kept on one row with Attach.
 */
function LabFiles({
  labCase,
  can,
  act,
  onChanged,
  children,
}: {
  labCase: LabCase;
  can: WorkCasePanelProps["can"];
  act: Act;
  onChanged: WorkCasePanelProps["onChanged"];
  children?: ReactNode;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const files = labCase.files ?? [];
  const canEdit = can("lab:edit");
  if (files.length === 0 && !canEdit) return null;

  const download = async (file: LabFile) => {
    try {
      await downloadLabFile(labCase.id, file);
    } catch (err) {
      toast.error(errorText(err, `Could not download ${file.file_name}.`));
    }
  };

  const attach = async (chosen: File[]) => {
    const sent = await uploadAll(labCase.id, chosen, setUploading);
    if (sent) {
      toast.success(`${sent} file${sent > 1 ? "s" : ""} attached.`);
      await onChanged();
    }
  };

  return (
    <div className="mt-1.5 space-y-1">
      {files.map((f) => {
        const Icon = FILE_ICON[labFileKind(f.file_name) ?? "document"];
        return (
          <div key={f.id} className="flex items-center gap-2 text-xs">
            <Icon className="shrink-0 text-gray-400" />
            <button
              type="button"
              onClick={() => download(f)}
              title={`Download ${f.file_name}`}
              className="max-w-[260px] truncate text-brand hover:underline"
            >
              {f.file_name}
            </button>
            <span className="text-gray-400">{sizeWord(f.size_bytes)}</span>
            {canEdit && (
              <RemoveButton
                label={`Remove ${f.file_name}`}
                onConfirm={() => act(() => deleteLabFile(labCase.id, f.id), `${f.file_name} removed.`, "Could not remove the file.")}
              />
            )}
          </div>
        );
      })}
      {canEdit && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {children}
          <input
            ref={picker}
            type="file"
            multiple
            accept={LAB_FILE_ACCEPT}
            className="hidden"
            onChange={(e) => {
              const chosen = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (chosen.length) void attach(chosen);
            }}
          />
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs"
            disabled={!!uploading}
            title={LAB_FILE_HINT}
            onClick={() => picker.current?.click()}
          >
            <FaPaperclip className="me-1 text-[10px]" />
            {uploading ? `Uploading ${uploading}…` : "Attach scan, photo or PDF"}
          </Button>
        </div>
      )}
    </div>
  );
}

function FormButtons({ saving, onCancel, label }: { saving: boolean; onCancel: () => void; label: string }) {
  return (
    <div className="flex justify-end gap-2 pt-1">
      <Button type="button" size="sm" variant="ghost" onClick={onCancel} disabled={saving}>
        Cancel
      </Button>
      <Button type="submit" size="sm" disabled={saving}>
        {saving ? "Saving…" : label}
      </Button>
    </div>
  );
}
