"use client";
import { confirmPasswordHeaders } from "@/components/billing/PasswordConfirmModal";
import { Switch } from "@/components/ui/Switch";
import { apiFetch } from '@/lib/api/client';
import { toast } from 'sonner';

import Link from "next/link";
import { Fragment, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { safeStorage } from "@/lib/browser-compat";
import { useTranslation } from "@/lib/i18n";
import { usePermissions } from "@/lib/permissions";
import { PlanQuoteBand } from "@/components/chart/PlanQuoteBand";
import { WorkCasePanel, WorkCaseToggle } from "@/components/chart/WorkCasePanel";
import { useWorkCases } from "@/components/chart/useWorkCases";
import { labelsByKey, useClinicList, useTreatmentNames } from "@/lib/useClinicList";
import { PatientSourceFields } from "@/components/patients/PatientSourceFields";
import type { Plan } from "@/components/billing/quote-doc";
import AdminSidebar from "@/components/ui/AdminSidebar";
import { StatsCard } from "@/components/ui/StatsCard";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { Avatar } from "@/components/ui/Avatar";
import { getStoredPhoto } from "@/lib/profilePhoto";
import { cn } from "@/lib/utils";
import { ListToolbar, toolbarSelectClass, toolbarIconButtonClass, toolbarSegmentWrapClass } from "@/components/ui/ListToolbar";
import { AdminPageHeader } from "@/components/ui/AdminPageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Drawer } from "@/components/ui/Drawer";
import { Modal } from "@/components/ui/Modal";
import { BulkActionBar } from "@/components/ui/BulkActionBar";
import { useImportExport } from "@/components/ui/useImportExport";
import ToothChart, { type ToothState } from "@/components/dental/ToothChart";
import dynamic from "next/dynamic";

// WebGL viewer: client-only and loaded on demand so the patients page stays light.
const ToothModel3D = dynamic(() => import("@/components/dental/ToothModel3D"), {
  ssr: false,
  loading: () => (
    <div className="h-[440px] flex items-center justify-center rounded-xl bg-slate-100">
      <LoadingSpinner />
    </div>
  ),
});
import {
  FaTooth,
  FaCalendarAlt,
  FaUsers,
  FaPhone,
  FaEnvelope,
  FaMapMarkerAlt,
  FaCalendarPlus,
  FaTimes,
  FaAllergies,
  FaNotesMedical,
  FaCheckCircle,
  FaUndo,
  FaLock,
  FaEdit,
  FaIdCard,
  FaFileAlt,
  FaUpload,
  FaDownload,
  FaTrash,
  FaClock,
  FaThLarge,
  FaList,
  FaChevronRight,
  FaUserClock,
} from "react-icons/fa";
import { useSignOut } from "@/lib/auth/useSignOut";
import { deleteEach } from "@/lib/api/bulk";
import { ShowMore } from "@/components/ui/ShowMore";
import { useDebounced, usePagedList } from "@/lib/api/paged";
import { fetchAllPatients } from "@/lib/api/patients";
import { AddAppointmentModal } from "@/components/patients/AddAppointmentModal";


interface Patient {
  id: number;
  userId: number;
  name: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  address: string;
  bloodType: string;
  allergies: string[];
  insurance: string;
  registeredDate: string;
  lastVisit: string;
  totalVisits: number;
  status: string;
  notes: string;
  /** The administrative half of the file: work, emergency contacts, identity. */
  occupation: string;
  employer: string;
  workPhone: string;
  emergencyName: string;
  emergencyPhone: string;
  emergencyRelationship: string;
  emergency2Name: string;
  emergency2Phone: string;
  emergency2Relationship: string;
  nationalId: string;
  maritalStatus: string;
  nationality: string;
  preferredLanguage: string;
  /** How they found the clinic: a key of the clinic's patient sources, "" when not asked. */
  source: string;
  sourceDetail: string;
  /** The patient asked for no WhatsApp messages; reminders are skipped. */
  whatsappOptOut: boolean;
  /** The patient asked for no reminder emails. */
  emailOptOut: boolean;
  photoUrl?: string;
  /** Account was created by staff and the patient has not chosen a password yet. */
  mustSetPassword: boolean;
}

interface InviteResult {
  name: string;
  email: string | null;
  link: string;
  emailed: boolean;
}

interface PatientHistory {
  appointments: {
    date: string;
    /** "HH:MM", empty when unknown. */
    time: string;
    type: string;
    doctor: string;
    status: string;
  }[];
  treatments: {
    /** patient_records id; matches the dental chart history row. */
    recordId: number;
    tooth: string;
    /** FDI tooth number, empty when the record is not tied to a tooth. */
    toothFdi: string;
    treatment: string;
    date: string;
    doctor: string;
  }[];
}

// ── Dental chart / work ────────────────────────────────────────────────────────
// The treatments come from the clinic's own list (Settings, Lists): useTreatmentNames.

/** Marital status and language, matching the API's accepted values. */
const MARITAL_STATUSES = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married" },
  { value: "divorced", label: "Divorced" },
  { value: "widowed", label: "Widowed" },
  { value: "other", label: "Other" },
] as const;

const PATIENT_LANGUAGES = [
  { value: "en", label: "English" },
  { value: "ar", label: "العربية" },
  { value: "fr", label: "Français" },
] as const;

/** A titled block of related fields in the patient file. */
function FieldGroup({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3 border-t border-gray-100 pt-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {title}
      </h3>
      {children}
    </div>
  );
}

/** A labelled text input, the shape the patient file uses throughout. */
function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
      />
    </div>
  );
}

type WorkStatus = "completed" | "planned" | "missing";

/*
 * The chart plans and records clinical work: teeth, procedures and notes.
 * No money appears on this screen. Planned work is priced on the quotes page
 * and completed work is billed on the billing page.
 */
interface WorkItem {
  tooth: string;
  procedure: string;
  status: WorkStatus;
  notes: string;
}

interface ChartHistoryEntry {
  id: number;
  tooth: string;
  procedure: string;
  status: WorkStatus;
  date: string;
  doctor: string;
  notes: string;
  /**
   * Whether this work is already on an invoice. That — not any document's
   * status — is what locks a line: it can no longer be deleted or re-priced
   * on the Quote page, and the row says which bill holds it.
   */
  billed: boolean;
  invoiceId: number | null;
  invoiceNumber: string | null;
}

interface ChartData {
  teeth: Record<string, ToothState>;
  history: ChartHistoryEntry[];
  /** The estimate, computed from these same rows by the API. */
  plan: Plan | null;
}

/**
 * The note under a procedure, or null when it only repeats the row: the API
 * writes "Crown on tooth 26 (planned)" or "Tooth 31 recorded as missing"
 * when nobody typed a note, and the row already says all of that.
 */
function typedNote(h: ChartHistoryEntry): string | null {
  const note = h.notes.trim();
  if (!note) return null;
  const onTooth = h.tooth ? ` on tooth ${h.tooth}` : "";
  const automatic = [
    h.procedure,
    `${h.procedure}${onTooth}`,
    `${h.procedure}${onTooth} (planned)`,
    `Tooth ${h.tooth} recorded as missing`,
  ];
  return automatic.includes(note) ? null : note;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapChart(raw: any): ChartData {
  const teeth: Record<string, ToothState> = {};
  for (const [fdi, v] of Object.entries<any>(raw?.teeth ?? {})) {
    const count = Number(v.count) || 0;
    teeth[fdi] = {
      status: v.status,
      label:
        [v.last_procedure, v.last_date].filter(Boolean).join(" · ") + (count > 1 ? ` · ×${count}` : "") || undefined,
    };
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const history: ChartHistoryEntry[] = (raw?.history ?? []).map((r: any) => ({
    id: Number(r.id),
    tooth: String(r.tooth_number ?? ""),
    procedure: r.title ?? "",
    status:
      r.record_type === "treatment_plan" ? "planned" : r.record_type === "missing_tooth" ? "missing" : "completed",
    date: r.treatment_date ? String(r.treatment_date).split("T")[0] : "",
    doctor: r.users ? `Dr. ${r.users.first_name} ${r.users.last_name}` : "",
    notes: r.description ?? "",
    billed: r.invoice?.id != null,
    invoiceId: r.invoice?.id != null ? Number(r.invoice.id) : null,
    invoiceNumber: r.invoice?.invoice_number ?? null,
    // quoted_amount is deliberately not read: the chart shows no money.
  }));
  const plan: Plan | null = raw?.plan ?? null;
  // Every treatment per tooth (history is newest first) so hovering a tooth
  // can list all of them, not just the latest.
  for (const h of history) {
    if (!h.tooth) continue;
    const state = (teeth[h.tooth] ??= { status: "healthy" });
    (state.treatments ??= []).push({
      procedure: h.status === "missing" ? "Missing tooth" : h.procedure,
      date: h.date || undefined,
      status: h.status,
    });
  }
  return { teeth, history, plan };
}

const emptyNewPatient = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  gender: "",
  address: "",
  bloodType: "",
  allergies: "",
  insurance: "",
  notes: "",
  occupation: "",
  employer: "",
  workPhone: "",
  emergencyName: "",
  emergencyPhone: "",
  emergencyRelationship: "",
  emergency2Name: "",
  emergency2Phone: "",
  emergency2Relationship: "",
  nationalId: "",
  maritalStatus: "",
  nationality: "",
  preferredLanguage: "",
  source: "",
  sourceDetail: "",
  whatsappOptOut: false,
  emailOptOut: false,
};

/** One patient row, as every screen in this page expects it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
/** meta.counts of GET /api/patients?with_counts=true. */
type PatientCounts = {
  status: Record<"all" | "active" | "inactive", number>;
  /** Patients per source key; "none" for those with no source. */
  source?: Record<string, number>;
  clinic: { patients: number; active: number; visits: number };
};

/** Export is of every patient, not just the ten on screen. */
async function exportAllPatients(): Promise<Patient[]> {
  return (await fetchAllPatients()).map((p) => mapPatientRow(p));
}

/** An appointment's status chip in the patient file. */
const APPOINTMENT_STATUS_TONE: Record<string, string> = {
  scheduled: "bg-brand-50 text-brand-700",
  confirmed: "bg-brand-50 text-brand-700",
  completed: "bg-leaf-50 text-leaf-700",
  postponed: "bg-clay-50 text-clay-800",
  cancelled: "bg-ink-100 text-ink-500",
  no_show: "bg-brick-50 text-brick-700",
};

function mapPatientRow(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  p: any,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  users: any[] = [],
  visitsByPatient: Record<number, number> = {},
  lastVisitByPatient: Record<number, string> = {},
): Patient {
  // date_of_birth lives on users, returned as p.users.date_of_birth
  const userEmbed = p.users;
  const user = users.find((u) => u.id === p.user_id || u.id === String(p.user_id));
  const dob = userEmbed?.date_of_birth || user?.date_of_birth || "";
  const dobStr = dob ? (typeof dob === "string" ? dob.split("T")[0] : new Date(dob).toISOString().split("T")[0]) : "";
  const isActive = userEmbed ? userEmbed.is_active !== false : (user?.is_active !== false);
  return {
    id: Number(p.id),
    userId: userEmbed ? Number(userEmbed.id) : (user ? Number(user.id) : 0),
    name: userEmbed ? `${userEmbed.first_name} ${userEmbed.last_name}` : (user ? `${user.first_name} ${user.last_name}` : `Patient #${p.id}`),
    email: userEmbed?.email || user?.email || "",
    phone: userEmbed?.phone || user?.phone || "",
    dateOfBirth: dobStr,
    address: `${p.city || ""}, ${p.governate || ""}`.trim().replace(/^,\s*|,\s*$/, ""),
    bloodType: p.blood_type || "",
    allergies: p.allergies ? p.allergies.split(",").map((a: string) => a.trim()).filter(Boolean) : [],
    insurance: p.insurance_provider || "",
    registeredDate: (userEmbed?.created_at || user?.created_at || "").split("T")[0],
    lastVisit: p.last_visit ?? lastVisitByPatient[Number(p.id)] ?? "",
    totalVisits: p.completed_visits ?? visitsByPatient[Number(p.id)] ?? 0,
    status: isActive ? "active" : "inactive",
    notes: p.medical_notes || "",
    occupation: p.occupation || "",
    employer: p.employer || "",
    workPhone: p.work_phone || "",
    emergencyName: p.emergency_contact_name || "",
    emergencyPhone: p.emergency_contact_phone || "",
    emergencyRelationship: p.emergency_contact_relationship || "",
    emergency2Name: p.emergency_contact_2_name || "",
    emergency2Phone: p.emergency_contact_2_phone || "",
    emergency2Relationship: p.emergency_contact_2_relationship || "",
    nationalId: p.national_id || "",
    maritalStatus: p.marital_status || "",
    nationality: p.nationality || "",
    preferredLanguage: p.preferred_language || "",
    source: p.source || "",
    sourceDetail: p.source_detail || "",
    whatsappOptOut: p.whatsapp_opt_out === true,
    emailOptOut: p.email_opt_out === true,
    photoUrl: userEmbed?.avatar_url || user?.avatar_url || getStoredPhoto(userEmbed?.email || user?.email || ""),
    mustSetPassword: userEmbed?.must_set_password === true || user?.must_set_password === true,
  };
}

export default function PatientsPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "info" | "appointments" | "treatments" | "chart" | "documents"
  >("info");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [patientsView, setPatientsView] = useState<"grid" | "list">("grid");
  // A source key, "none" for patients with none recorded, "" for all.
  const [sourceFilter, setSourceFilter] = useState("");
  const patientSources = useClinicList("patient-sources", { includeHidden: true });
  const sourceLabel = labelsByKey(patientSources);
  const [patientsSort, setPatientsSort] = useState<"name" | "recent" | "visits">("name");

  // The API searches, filters, sorts and counts; the screen shows ten patients at a time.
  const pq = useDebounced(searchQuery.trim());
  const list = usePagedList<Patient, PatientCounts>({
    path: "/api/patients",
    params: {
      search: pq,
      status: statusFilter === "all" ? undefined : statusFilter,
      source: sourceFilter || undefined,
      sort: patientsSort,
      with_visits: true,
    },
    map: (p) => mapPatientRow(p),
    withCounts: true,
    // Twelve fills the card grid's 2, 3 or 4 columns with no ragged row.
    pageSize: 12,
  });
  const patients = list.rows;
  const fetchPatients = list.reload;
  useEffect(() => {
    const v = safeStorage.getItem("patientsView");
    if (v === "list" || v === "grid") setPatientsView(v);
  }, []);
  const changeView = (v: "grid" | "list") => {
    setPatientsView(v);
    safeStorage.setItem("patientsView", v);
  };

  // Role-based state
  const [userRole, setUserRole] = useState<string>("doctor");
  const [doctorId, setDoctorId] = useState<number | null>(null);
  const [assignedDoctorIds, setAssignedDoctorIds] = useState<number[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Data state
  const [patientHistory, setPatientHistory] = useState<PatientHistory | null>(null);

  // Add appointment: a visit that happened or an upcoming one, no free slot needed.
  const [addingAppointment, setAddingAppointment] = useState(false);

  // Documents state
  const [documents, setDocuments] = useState<any[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [deletingDocId, setDeletingDocId] = useState<number | null>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const [previewDoc, setPreviewDoc] = useState<any | null>(null);

  // Toggle active/inactive state
  const [togglingStatusId, setTogglingStatusId] = useState<number | null>(null);

  // Edit patient state
  const [showEditPatientModal, setShowEditPatientModal] = useState(false);
  const [editPatientForm, setEditPatientForm] = useState({
    phone: "",
    dateOfBirth: "",
    bloodType: "",
    allergies: "",
    insurance: "",
    notes: "",
    occupation: "",
    employer: "",
    workPhone: "",
    emergencyName: "",
    emergencyPhone: "",
    emergencyRelationship: "",
    emergency2Name: "",
    emergency2Phone: "",
    emergency2Relationship: "",
    nationalId: "",
    maritalStatus: "",
    nationality: "",
    preferredLanguage: "",
    source: "",
    sourceDetail: "",
    whatsappOptOut: false,
  emailOptOut: false,
  });
  const [editPatientSaving, setEditPatientSaving] = useState(false);

  // Add patient state
  const [showAddPatientModal, setShowAddPatientModal] = useState(false);
  const [quickViewPatient, setQuickViewPatient] = useState<Patient | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [newPatient, setNewPatient] = useState(emptyNewPatient);
  const [addPatientSaving, setAddPatientSaving] = useState(false);

  // Password setup link (invite) state
  const [inviteResult, setInviteResult] = useState<InviteResult | null>(null);
  const [sendingInvite, setSendingInvite] = useState(false);

  // Dental chart / work state
  const [chart, setChart] = useState<ChartData | null>(null);
  const [chartPatientId, setChartPatientId] = useState<number | null>(null);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartView, setChartView] = useState<"3d" | "2d">("3d");
  /** History row to scroll to and highlight after jumping from the Treatments tab. */
  const [focusHistoryId, setFocusHistoryId] = useState<number | null>(null);
  const [selectedTeeth, setSelectedTeeth] = useState<string[]>([]);
  const [workItems, setWorkItems] = useState<WorkItem[]>([]);
  const [workForm, setWorkForm] = useState<{ procedure: string; status: WorkStatus; notes: string }>({
    procedure: "Filling",
    status: "completed",
    notes: "",
  });
  const treatments = useTreatmentNames();
  // A clinic that renamed or hid "Filling" starts the form on its first treatment.
  useEffect(() => {
    if (!treatments.includes(workForm.procedure)) {
      setWorkForm((f) => ({ ...f, procedure: treatments[0] ?? "" }));
    }
  }, [treatments, workForm.procedure]);
  const [workDate, setWorkDate] = useState(new Date().toISOString().split("T")[0]);
  const [workNotes, setWorkNotes] = useState("");
  const [savingWork, setSavingWork] = useState(false);

  // Completing planned work from the history. The chart is clinical only:
  // quotes live on the quotes page and money on the billing page.
  const [completeSelection, setCompleteSelection] = useState<number[]>([]);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [completeItems, setCompleteItems] = useState<{ id: number; tooth: string; procedure: string }[]>([]);
  const [completeDate, setCompleteDate] = useState(new Date().toISOString().split("T")[0]);
  const [completing, setCompleting] = useState(false);
  const [removingRecordId, setRemovingRecordId] = useState<number | null>(null);
  const [reopeningRecordId, setReopeningRecordId] = useState<number | null>(null);
  /** Every status change is signed with the user's own password (X-Confirm-Password). */
  const [completePassword, setCompletePassword] = useState("");
  const [reopenTarget, setReopenTarget] = useState<ChartHistoryEntry | null>(null);
  const [reopenPassword, setReopenPassword] = useState("");
  const [reopenError, setReopenError] = useState("");
  const { can } = usePermissions();
  // Who did each piece of work and its lab cases: staff only, read with the
  // chart and shown under a row when it is opened. Never a cost.
  const workCases = useWorkCases(chartPatientId, {
    helpers: can("records:read"),
    outside: can("specialists:read"),
    lab: can("lab:read"),
  });
  const [openCaseId, setOpenCaseId] = useState<number | null>(null);

  // Bumped whenever the plan changed.
  const [planToken, setPlanToken] = useState(0);

  // Check auth and load user data (auth disabled)
  useEffect(() => {
    // Auth disabled - allow access
    // const isAuthenticated = safeStorage.getItem("adminAuth") === "true";
    // if (!isAuthenticated) {
    //   router.push("/admin/login");
    //   return;
    // }

    const role = safeStorage.getItem("userRole") || "doctor";
    const storedDoctorId = safeStorage.getItem("doctorId");
    const storedAssignedIds = safeStorage.getItem("assignedDoctorIds");
    const storedUser = safeStorage.getItem("adminUser");

    setUserRole(role);
    if (storedDoctorId) setDoctorId(parseInt(storedDoctorId));
    if (storedAssignedIds) setAssignedDoctorIds(JSON.parse(storedAssignedIds));
    if (storedUser) setCurrentUser(JSON.parse(storedUser));
  }, [router]);



  // Fetch patient history when patient is selected
  const fetchPatientHistory = async (patientId: number) => {
    try {
      // Asked for this patient only: the unfiltered lists were the whole
      // clinic's records and only the first page of its appointments, so
      // older visits went missing from the history.
      const [appointmentsRes, recordsRes, usersRes] = await Promise.all([
        apiFetch(`/api/appointments?patient_id=${patientId}&limit=500`),
        apiFetch(`/api/patient-records?patient_id=${patientId}&limit=500`),
        apiFetch(`/api/users`),
      ]);
      const appointmentsData = await appointmentsRes.json();
      const recordsData = await recordsRes.json();
      const users: any[] = await usersRes.json();

      const appointments = (appointmentsData.data || [])
        .filter((a: any) => Number(a.patient_id) === patientId)
        .map((a: any) => {
          // The appointment carries its doctor; appointments have no created_by.
          const doc = a.users_appointments_doctor_idTousers;
          return {
            date: a.appointment_date?.split("T")[0] || "",
            time: typeof a.start_time === "string" ? a.start_time.slice(11, 16) : "",
            type: a.reason || "",
            doctor: doc ? `Dr. ${doc.first_name} ${doc.last_name}` : "",
            status: a.status,
          };
        })
        // Newest first, the way a file is read.
        .sort((x: { date: string; time: string }, y: { date: string; time: string }) =>
          `${y.date} ${y.time}`.localeCompare(`${x.date} ${x.time}`),
        );

      const treatments = (recordsData.data || [])
        .filter((r: any) => Number(r.patient_id) === patientId)
        .map((r: any) => {
          const doctor = users.find((u) => u.id === r.created_by || u.id === String(r.created_by));
          return {
            recordId: Number(r.id),
            tooth: r.tooth_number ? `Tooth ${r.tooth_number}` : "",
            toothFdi: r.tooth_number ? String(r.tooth_number) : "",
            treatment: r.title || "",
            date: r.treatment_date?.split("T")[0] || "",
            doctor: doctor ? `Dr. ${doctor.first_name} ${doctor.last_name}` : "",
          };
        });

      setPatientHistory({ appointments, treatments });
    } catch (e) {
      console.error("Failed to fetch patient history", e);
      setPatientHistory(null);
    }
  };

  const handleAppointmentAdded = async (added: { status: "completed" | "confirmed"; date: string }) => {
    if (!selectedPatient) return;
    if (added.status === "completed") {
      setSelectedPatient((prev) =>
        prev && prev.id === selectedPatient.id
          ? { ...prev, totalVisits: prev.totalVisits + 1, lastVisit: !prev.lastVisit || added.date > prev.lastVisit ? added.date : prev.lastVisit }
          : prev,
      );
    }
    await fetchPatientHistory(selectedPatient.id);
    fetchPatients();
  };

  const fetchDocuments = async (patientId: number) => {
    setDocsLoading(true);
    try {
      const res = await apiFetch(`/api/patient-documents?patient_id=${patientId}&limit=50`);
      const data = await res.json();
      setDocuments(data.data || []);
    } catch {
      setDocuments([]);
    } finally {
      setDocsLoading(false);
    }
  };

  const handleDocumentUpload = async (file: File) => {
    if (!selectedPatient) return;
    setUploadingDoc(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("patient_id", String(selectedPatient.id));
      form.append("uploaded_by", String(doctorId ?? 1));
      const res = await apiFetch("/api/patient-documents", { method: "POST", body: form });
      if (res.ok) { toast.success("Document uploaded."); await fetchDocuments(selectedPatient.id); }
      else toast.error("Failed to upload document.");
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDeleteDocument = async (docId: number) => {
    if (!selectedPatient) return;
    setDeletingDocId(docId);
    try {
      const res = await apiFetch(`/api/patient-documents/${docId}`, { method: "DELETE" });
      if (res.ok) { toast.success("Document deleted."); setDocuments((prev) => prev.filter((d) => d.id !== docId)); }
      else toast.error("Failed to delete document.");
    } finally {
      setDeletingDocId(null);
    }
  };

  const handleToggleStatus = async (patient: Patient) => {
    setTogglingStatusId(patient.id);
    const newIsActive = patient.status !== "active";
    try {
      const res = await apiFetch(`/api/patients/${patient.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: newIsActive }),
      });
      if (res.ok) {
        const newStatusStr = newIsActive ? "active" : "inactive";
        list.setRows((prev) =>
          prev.map((p) => p.id === patient.id ? { ...p, status: newStatusStr } : p)
        );
        void fetchPatients();
        if (selectedPatient?.id === patient.id) {
          setSelectedPatient((prev) => prev ? { ...prev, status: newStatusStr } : prev);
        }
        toast.success(`Patient marked as ${newStatusStr}.`);
      } else {
        toast.error("Failed to update patient status.");
      }
    } catch {
      toast.error("Failed to update patient status.");
    } finally {
      setTogglingStatusId(null);
    }
  };

  const handleDeletePatient = async (patient: Patient) => {
    if (!window.confirm(`Delete ${patient.name}? This will permanently remove their account and all records.`)) return;
    try {
      const res = await apiFetch(`/api/patients/${patient.id}`, { method: "DELETE" });
      if (res.ok) {
        void fetchPatients();
        setShowPatientModal(false);
        toast.success("Patient deleted.");
      } else {
        // 409 = they have invoices or payments, which are never deleted.
        const body = await res.json().catch(() => null);
        toast.error(body?.message || "Failed to delete patient.");
      }
    } catch {
      toast.error("Failed to delete patient.");
    }
  };

  const openPatientQuickView = (patient: Patient) => setQuickViewPatient(patient);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkDeletePatients = async () => {
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    if (!window.confirm(`Delete ${ids.length} patient${ids.length === 1 ? "" : "s"}? This will permanently remove their accounts and all records.`)) return;
    try {
      const { done, failed } = await deleteEach(ids, (id) => `/api/patients/${id}`);
      if (done.length > 0) void fetchPatients();
      if (done.length > 0) toast.success(`${done.length} patient${done.length === 1 ? "" : "s"} deleted.`);
      if (failed.length > 0) {
        // Patients with invoices or payments are kept; the API says so.
        toast.error(`${failed.length} not deleted: ${failed[0].message}`);
      }
      setSelectedIds(new Set(failed.map((f) => f.id)));
    } catch {
      toast.error("Failed to delete selected patients.");
    }
  };

  const handleOpenEditPatient = (patient: Patient) => {
    setEditPatientForm({
      phone: patient.phone,
      dateOfBirth: patient.dateOfBirth,
      bloodType: patient.bloodType,
      allergies: patient.allergies.join(", "),
      insurance: patient.insurance,
      notes: patient.notes,
      occupation: patient.occupation,
      employer: patient.employer,
      workPhone: patient.workPhone,
      emergencyName: patient.emergencyName,
      emergencyPhone: patient.emergencyPhone,
      emergencyRelationship: patient.emergencyRelationship,
      emergency2Name: patient.emergency2Name,
      emergency2Phone: patient.emergency2Phone,
      emergency2Relationship: patient.emergency2Relationship,
      nationalId: patient.nationalId,
      maritalStatus: patient.maritalStatus,
      nationality: patient.nationality,
      preferredLanguage: patient.preferredLanguage,
      source: patient.source,
      sourceDetail: patient.sourceDetail,
      whatsappOptOut: patient.whatsappOptOut,
      emailOptOut: patient.emailOptOut,
    });
    setShowEditPatientModal(true);
  };

  const handleEditPatientSave = async () => {
    if (!selectedPatient) return;
    setEditPatientSaving(true);
    try {
      // The profile holds the file; the account holds name, phone and birth
      // date. Sending a field to the wrong one is refused (400), so each goes
      // to its own endpoint and both answers are checked: a silent failure
      // here used to show "Patient updated" while nothing was saved.
      const f = editPatientForm;
      const blank = (v: string) => v.trim() || null;
      const profile = await apiFetch(`/api/patients/${selectedPatient.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blood_type: blank(f.bloodType),
          allergies: blank(f.allergies),
          insurance_provider: blank(f.insurance),
          medical_notes: blank(f.notes),
          occupation: blank(f.occupation),
          employer: blank(f.employer),
          work_phone: blank(f.workPhone),
          emergency_contact_name: blank(f.emergencyName),
          emergency_contact_phone: blank(f.emergencyPhone),
          emergency_contact_relationship: blank(f.emergencyRelationship),
          emergency_contact_2_name: blank(f.emergency2Name),
          emergency_contact_2_phone: blank(f.emergency2Phone),
          emergency_contact_2_relationship: blank(f.emergency2Relationship),
          national_id: blank(f.nationalId),
          marital_status: blank(f.maritalStatus),
          nationality: blank(f.nationality),
          preferred_language: blank(f.preferredLanguage),
          source: blank(f.source),
          source_detail: blank(f.sourceDetail),
          whatsapp_opt_out: f.whatsappOptOut,
          email_opt_out: f.emailOptOut,
        }),
      });
      if (!profile.ok) {
        toast.error(await readApiError(profile, "Could not save the patient file."));
        return;
      }
      if (selectedPatient.userId) {
        const account = await apiFetch(`/api/users/${selectedPatient.userId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: f.phone.trim() || undefined,
            date_of_birth: f.dateOfBirth || undefined,
          }),
        });
        if (!account.ok) {
          toast.error(await readApiError(account, "Could not save the contact details."));
          return;
        }
      }
      const updatedPatient: Patient = {
        ...selectedPatient,
        phone: f.phone,
        dateOfBirth: f.dateOfBirth,
        bloodType: f.bloodType,
        allergies: f.allergies.split(",").map((a) => a.trim()).filter(Boolean),
        insurance: f.insurance,
        notes: f.notes,
        occupation: f.occupation,
        employer: f.employer,
        workPhone: f.workPhone,
        emergencyName: f.emergencyName,
        emergencyPhone: f.emergencyPhone,
        emergencyRelationship: f.emergencyRelationship,
        emergency2Name: f.emergency2Name,
        emergency2Phone: f.emergency2Phone,
        emergency2Relationship: f.emergency2Relationship,
        nationalId: f.nationalId,
        maritalStatus: f.maritalStatus,
        nationality: f.nationality,
        preferredLanguage: f.preferredLanguage,
        source: f.source,
        sourceDetail: f.sourceDetail.trim(),
        whatsappOptOut: f.whatsappOptOut,
        emailOptOut: f.emailOptOut,
      };
      setSelectedPatient(updatedPatient);
      list.setRows((prev) => prev.map((p) => p.id === selectedPatient.id ? updatedPatient : p));
      toast.success("Patient updated.");
      setShowEditPatientModal(false);
    } catch {
      toast.error("Failed to update patient.");
    } finally {
      setEditPatientSaving(false);
    }
  };

  const handleOpenAddPatient = () => {
    setNewPatient(emptyNewPatient);
    setShowAddPatientModal(true);
  };

  // Lets the command palette's "New patient" action land here and open the
  // modal directly, e.g. navigating to /admin/patients?new=1.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("new") === "1") {
      handleOpenAddPatient();
      router.replace("/admin/patients");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddPatient = async () => {
    const firstName = newPatient.firstName.trim();
    const lastName = newPatient.lastName.trim();
    const email = newPatient.email.trim();
    const phone = newPatient.phone.trim();
    if (!firstName || !lastName) {
      toast.error(t("patients.requiredFields"));
      return;
    }
    if (!email && !phone) {
      toast.error(t("patients.emailOrPhoneRequired"));
      return;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error(t("patients.invalidEmail"));
      return;
    }
    setAddPatientSaving(true);
    try {
      const res = await apiFetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          ...(email ? { email } : {}),
          ...(phone ? { phone } : {}),
          ...(newPatient.dateOfBirth ? { date_of_birth: newPatient.dateOfBirth } : {}),
          ...(newPatient.gender ? { gender: newPatient.gender } : {}),
          ...(newPatient.address.trim() ? { address: newPatient.address.trim() } : {}),
          ...(newPatient.bloodType ? { blood_type: newPatient.bloodType } : {}),
          ...(newPatient.allergies.trim() ? { allergies: newPatient.allergies.trim() } : {}),
          ...(newPatient.insurance.trim() ? { insurance_provider: newPatient.insurance.trim() } : {}),
          ...(newPatient.notes.trim() ? { medical_notes: newPatient.notes.trim() } : {}),
          ...(newPatient.occupation.trim() ? { occupation: newPatient.occupation.trim() } : {}),
          ...(newPatient.employer.trim() ? { employer: newPatient.employer.trim() } : {}),
          ...(newPatient.workPhone.trim() ? { work_phone: newPatient.workPhone.trim() } : {}),
          ...(newPatient.emergencyName.trim() ? { emergency_contact_name: newPatient.emergencyName.trim() } : {}),
          ...(newPatient.emergencyPhone.trim() ? { emergency_contact_phone: newPatient.emergencyPhone.trim() } : {}),
          ...(newPatient.emergencyRelationship.trim() ? { emergency_contact_relationship: newPatient.emergencyRelationship.trim() } : {}),
          ...(newPatient.emergency2Name.trim() ? { emergency_contact_2_name: newPatient.emergency2Name.trim() } : {}),
          ...(newPatient.emergency2Phone.trim() ? { emergency_contact_2_phone: newPatient.emergency2Phone.trim() } : {}),
          ...(newPatient.emergency2Relationship.trim() ? { emergency_contact_2_relationship: newPatient.emergency2Relationship.trim() } : {}),
          ...(newPatient.nationalId.trim() ? { national_id: newPatient.nationalId.trim() } : {}),
          ...(newPatient.maritalStatus ? { marital_status: newPatient.maritalStatus } : {}),
          ...(newPatient.nationality.trim() ? { nationality: newPatient.nationality.trim() } : {}),
          ...(newPatient.preferredLanguage ? { preferred_language: newPatient.preferredLanguage } : {}),
          ...(newPatient.source ? { source: newPatient.source } : {}),
          ...(newPatient.sourceDetail.trim() ? { source_detail: newPatient.sourceDetail.trim() } : {}),
          ...(newPatient.whatsappOptOut ? { whatsapp_opt_out: true } : {}),
          ...(newPatient.emailOptOut ? { email_opt_out: true } : {}),
        }),
      });
      if (!res.ok) {
        let message = t("patients.patientAddFailed");
        try {
          const body = await res.json();
          if (Array.isArray(body?.message)) message = body.message.join(", ");
          else if (typeof body?.message === "string" && body.message) message = body.message;
        } catch { /* keep fallback */ }
        toast.error(message);
        return;
      }
      const created = await res.json().catch(() => null);
      await fetchPatients();
      toast.success(t("patients.patientAdded"));
      setShowAddPatientModal(false);
      if (created?.invite?.link) {
        setInviteResult({
          name: `${firstName} ${lastName}`,
          email: created.invite.email ?? email,
          link: created.invite.link,
          emailed: created.invite.emailed === true,
        });
      }
    } catch {
      toast.error(t("patients.patientAddFailed"));
    } finally {
      setAddPatientSaving(false);
    }
  };

  const handleSendInvite = async (patient: Patient) => {
    if (!patient.email) {
      toast.error(t("patients.inviteNeedsEmail"));
      return;
    }
    setSendingInvite(true);
    try {
      const res = await apiFetch(`/api/patients/${patient.id}/invite`, { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
        toast.error(msg || t("patients.inviteFailed"));
        return;
      }
      setInviteResult({
        name: patient.name,
        email: data?.email ?? patient.email,
        link: data?.link ?? "",
        emailed: data?.emailed === true,
      });
      list.setRows((prev) => prev.map((p) => (p.id === patient.id ? { ...p, mustSetPassword: true } : p)));
      setSelectedPatient((prev) => (prev && prev.id === patient.id ? { ...prev, mustSetPassword: true } : prev));
    } catch {
      toast.error(t("patients.inviteFailed"));
    } finally {
      setSendingInvite(false);
    }
  };

  const handleCopyInviteLink = async () => {
    if (!inviteResult?.link) return;
    try {
      await navigator.clipboard.writeText(inviteResult.link);
      toast.success(t("patients.linkCopied"));
    } catch {
      toast.error(t("patients.copyFailed"));
    }
  };

  // ── Dental chart / work ─────────────────────────────────────────────────────

  /**
   * Deep link from the billing page, which no longer creates anything itself:
   * /admin/patients?patient=<profile id>&tab=chart opens that patient's chart.
   * The query is read from the URL rather than useSearchParams so the page
   * needs no Suspense boundary.
   */
  useEffect(() => {
    if (patients.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const wanted = Number(params.get("patient"));
    if (!wanted) return;
    const wantChart = params.get("tab") === "chart";
    window.history.replaceState(null, "", "/admin/patients");

    const open = (patient: Patient) =>
      wantChart ? openPatientChart(patient) : openPatientDetails(patient);

    const listed = patients.find((p) => p.id === wanted);
    if (listed) {
      open(listed);
      return;
    }

    // The list is one page of many, so not finding them here means
    // nothing about whether they exist. Ask for that one patient
    // rather than telling the user they are not in the clinic.
    void (async () => {
      try {
        const res = await apiFetch(`/api/patients/${wanted}`);
        if (!res.ok) throw new Error();
        open(mapPatientRow(await res.json()));
      } catch {
        toast.error("That patient could not be opened.");
      }
    })();
    // openPatient* are stable for this purpose; the link is read once per load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patients]);

  const fetchChart = async (patientId: number) => {
    setChartLoading(true);
    try {
      const res = await apiFetch(`/api/patient-work/chart/${patientId}`);
      if (!res.ok) throw new Error();
      setChart(mapChart(await res.json()));
      setChartPatientId(patientId);
    } catch {
      setChart({ teeth: {}, history: [], plan: null });
      setChartPatientId(patientId);
    } finally {
      setChartLoading(false);
    }
  };

  const toggleTooth = (fdi: string) => {
    setSelectedTeeth((prev) => (prev.includes(fdi) ? prev.filter((t) => t !== fdi) : [...prev, fdi]));
  };

  const handleWorkProcedureChange = (procedure: string) => {
    setWorkForm((f) => ({ ...f, procedure }));
  };

  /**
   * Adds the form to the pending list. With no tooth selected it can still add
   * one general charge, a consultation, a product or a fee, so the chart stays
   * the only place a bill is built.
   */
  const handleAddWorkItems = (wholeMouth = false) => {
    if (selectedTeeth.length === 0 && !wholeMouth) {
      toast.error(t("dentalChart.selectTeethFirst"));
      return;
    }
    const teeth = wholeMouth ? [""] : [...selectedTeeth].sort();
    // Append, never merge: the same tooth can receive several treatments,
    // including the same procedure more than once (e.g. two fillings).
    setWorkItems((prev) => [
      ...prev,
      ...teeth.map<WorkItem>((tooth) => ({
        tooth,
        procedure: workForm.procedure,
        status: workForm.status,
        notes: workForm.notes.trim(),
      })),
    ]);
    setSelectedTeeth([]);
    setWorkForm((f) => ({ ...f, notes: "" }));
  };

  const workStatusLabel = (status: WorkStatus) =>
    status === "planned"
      ? t("dentalChart.plannedStatus")
      : status === "missing"
        ? t("dentalChart.missingStatus")
        : t("dentalChart.completed");

  const procedureLabel = (status: WorkStatus, procedure: string) =>
    status === "missing" ? t("dentalChart.missingTooth") : procedure;

  const handleWorkStatusChange = (status: WorkStatus) => {
    setWorkForm((f) => ({ ...f, status }));
  };

  const handleRemoveWorkItem = (index: number) => {
    setWorkItems((prev) => prev.filter((_, i) => i !== index));
  };

  const readApiError = async (res: Response, fallback: string) => {
    const data = await res.json().catch(() => null);
    const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
    return (typeof msg === "string" && msg) || fallback;
  };

  const handleSaveWork = async () => {
    if (!selectedPatient || workItems.length === 0) return;
    setSavingWork(true);
    try {
      const res = await apiFetch("/api/patient-work", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: selectedPatient.id,
          treatment_date: workDate,
          ...(workNotes.trim() ? { notes: workNotes.trim() } : {}),
          items: workItems.map((i) => ({
            ...(i.tooth ? { tooth_number: i.tooth } : {}),
            // No price: the chart is clinical. The Quote page prices the plan.
            ...(i.status === "missing" ? {} : { procedure_name: i.procedure }),
            status: i.status,
            ...(i.notes ? { notes: i.notes } : {}),
          })),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = Array.isArray(data?.message) ? data.message.join(", ") : data?.message;
        toast.error(msg || t("dentalChart.saveFailed"));
        return;
      }
      if (data?.chart) setChart(mapChart(data.chart));
      setPlanToken((n) => n + 1);
      setWorkItems([]);
      setSelectedTeeth([]);
      setWorkNotes("");
      fetchPatientHistory(selectedPatient.id);
      toast.success(t("dentalChart.saved"));
    } catch {
      toast.error(t("dentalChart.saveFailed"));
    } finally {
      setSavingWork(false);
    }
  };

  // ── Complete planned work / remove ─────────────────────────────────────────

  /**
   * Planned work is what the chart can mark as done, on a bill or not: a
   * prepaid plan is billed first and finished later, and the bill holds the
   * price, not the progress. Completing a billed row leaves it on its bill.
   */
  const isCompletable = (h: ChartHistoryEntry) => h.status === "planned";
  /** Done work can go back on the plan: ticked by mistake, or to be redone. */
  const isReopenable = (h: ChartHistoryEntry) => h.status === "completed";

  const toggleCompleteSelection = (id: number) =>
    setCompleteSelection((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const openCompleteModal = (ids: number[]) => {
    if (!chart) return;
    const items = chart.history
      .filter((h) => ids.includes(h.id) && isCompletable(h))
      .map((h) => ({ id: h.id, tooth: h.tooth, procedure: h.procedure }));
    if (items.length === 0) return;
    setCompleteItems(items);
    setCompleteDate(new Date().toISOString().split("T")[0]);
    setCompletePassword("");
    setShowCompleteModal(true);
  };

  const handleCompleteConfirm = async () => {
    if (!selectedPatient || completeItems.length === 0) return;
    if (!completePassword) {
      toast.error(t("dentalChart.passwordNeeded"));
      return;
    }
    setCompleting(true);
    try {
      const res = await apiFetch("/api/patient-work/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...confirmPasswordHeaders(completePassword) },
        body: JSON.stringify({
          patient_id: selectedPatient.id,
          treatment_date: completeDate,
          items: completeItems.map((i) => ({ record_id: i.id })),
        }),
      });
      if (!res.ok) {
        toast.error(await readApiError(res, t("dentalChart.completeFailed")));
        return;
      }
      const data = await res.json();
      if (data?.chart) setChart(mapChart(data.chart));
      setPlanToken((n) => n + 1);
      setCompleteSelection([]);
      setShowCompleteModal(false);
      fetchPatientHistory(selectedPatient.id);
      toast.success(t("dentalChart.completedToast"));
    } catch {
      toast.error(t("dentalChart.completeFailed"));
    } finally {
      setCompleting(false);
    }
  };

  const handleReopenRecord = (h: ChartHistoryEntry) => {
    setReopenPassword("");
    setReopenError("");
    setReopenTarget(h);
  };

  const confirmReopen = async () => {
    const h = reopenTarget;
    if (!selectedPatient || !h) return;
    if (!reopenPassword) {
      setReopenError(t("dentalChart.passwordNeeded"));
      return;
    }
    setReopenError("");
    setReopeningRecordId(h.id);
    try {
      const res = await apiFetch("/api/patient-work/reopen", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...confirmPasswordHeaders(reopenPassword) },
        body: JSON.stringify({ patient_id: selectedPatient.id, items: [{ record_id: h.id }] }),
      });
      if (!res.ok) {
        setReopenError(await readApiError(res, t("dentalChart.reopenFailed")));
        return;
      }
      const data = await res.json();
      if (data?.chart) setChart(mapChart(data.chart));
      setPlanToken((n) => n + 1);
      fetchPatientHistory(selectedPatient.id);
      toast.success(t("dentalChart.reopenedToast"));
      setReopenTarget(null);
    } catch {
      setReopenError(t("dentalChart.reopenFailed"));
    } finally {
      setReopeningRecordId(null);
    }
  };

  const handleRemoveRecord = async (id: number) => {
    if (!window.confirm(t("dentalChart.removePlanConfirm"))) return;
    setRemovingRecordId(id);
    try {
      const res = await apiFetch(`/api/patient-work/records/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error(await readApiError(res, t("dentalChart.removeFailed")));
        return;
      }
      const data = await res.json();
      if (data?.chart) setChart(mapChart(data.chart));
      setPlanToken((n) => n + 1);
      setCompleteSelection((prev) => prev.filter((x) => x !== id));
      if (selectedPatient) fetchPatientHistory(selectedPatient.id);
      toast.success(t("dentalChart.removed"));
    } catch {
      toast.error(t("dentalChart.removeFailed"));
    } finally {
      setRemovingRecordId(null);
    }
  };

  const handleLogout = useSignOut();

  const calculateAge = (dateOfBirth: string): number | null => {
    if (!dateOfBirth) return null;
    const birthDate = new Date(dateOfBirth);
    if (isNaN(birthDate.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) age--;
    // Placeholder birth dates (today, epoch, year 0001) yield 0 or absurd ages; show those as unknown.
    if (age <= 0 || age > 120) return null;
    return age;
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
  };

  const filteredPatients = patients;
  const statusCounts: Record<"all" | "active" | "inactive", number> = list.counts?.status ?? { all: 0, active: 0, inactive: 0 };
  const allVisibleSelected = filteredPatients.length > 0 && filteredPatients.every((p) => selectedIds.has(p.id));
  const toggleSelectAll = () => {
    setSelectedIds(allVisibleSelected ? new Set() : new Set(filteredPatients.map((p) => p.id)));
  };
  const selectedPatientRows = patients.filter((p) => selectedIds.has(p.id));
  const bulkExport = useImportExport({ data: selectedPatientRows, filename: "patients-selected", onImport: () => {} });
  const hasPatientFilters = !!searchQuery.trim() || statusFilter !== "all" || !!sourceFilter;
  const clearPatientFilters = () => { setSearchQuery(""); setStatusFilter("all"); setSourceFilter(""); };
  const sourceCounts = list.counts?.source ?? {};
  const statusBadgeClass = (active: boolean) =>
    cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset",
      active ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-gray-50 text-gray-500 ring-gray-200");

  const openPatientDetails = (patient: Patient) => {
    setSelectedPatient(patient);
    setActiveTab("info");
    setShowPatientModal(true);
    setPatientHistory(null);
    setDocuments([]);
    fetchPatientHistory(patient.id);
  };

  /** Opens a patient straight on their chart, the one place bills are built. */
  const openPatientChart = (patient: Patient) => {
    setSelectedPatient(patient);
    setShowPatientModal(true);
    setPatientHistory(null);
    setDocuments([]);
    setSelectedTeeth([]);
    setWorkItems([]);
    setActiveTab("chart");
    fetchPatientHistory(patient.id);
    fetchChart(patient.id);
  };

  const handleTabChange = (tab: "info" | "appointments" | "treatments" | "chart" | "documents") => {
    setActiveTab(tab);
    if (tab === "documents" && selectedPatient && documents.length === 0) {
      fetchDocuments(selectedPatient.id);
    }
    if (tab === "chart" && selectedPatient && chartPatientId !== selectedPatient.id) {
      setSelectedTeeth([]);
      setWorkItems([]);
      fetchChart(selectedPatient.id);
    }
  };

  /** Jump from the Treatments tab to the same record in the Dental Chart tab. */
  const openTreatmentInChart = (treatment: { recordId: number; toothFdi: string }) => {
    if (!selectedPatient) return;
    setFocusHistoryId(treatment.recordId);
    setSelectedTeeth(treatment.toothFdi ? [treatment.toothFdi] : []);
    setActiveTab("chart");
    if (chartPatientId !== selectedPatient.id) {
      setWorkItems([]);
      fetchChart(selectedPatient.id);
    }
  };

  useEffect(() => {
    if (focusHistoryId === null || activeTab !== "chart" || !chart || chartLoading) return;
    const el = document.getElementById(`history-row-${focusHistoryId}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    const timer = setTimeout(() => setFocusHistoryId(null), 3000);
    return () => clearTimeout(timer);
  }, [focusHistoryId, activeTab, chart, chartLoading]);

  // Calculate stats
  const totalPatients = list.counts?.clinic.patients ?? 0;
  const activePatients = list.counts?.clinic.active ?? 0;
  const totalVisits = list.counts?.clinic.visits ?? 0;

  return (
    <div className="min-h-screen bg-white flex">
      <AdminSidebar activePage="patients" sidebarOpen={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} onLogout={handleLogout} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <AdminPageHeader
          title={t("patients.patients")}
          subtitle={`${currentUser ? `${currentUser.firstName} ${currentUser.lastName}'s` : t("common.manage")} ${t("patients.patientRecords")}`}
          data={exportAllPatients}
          filename="patients"
          onImport={async (rows) => {
            let ok = 0; let fail = 0;
            for (const row of rows as Record<string, unknown>[]) {
              try {
                const fullName = String(row.name ?? "");
                const parts = fullName.trim().split(/\s+/);
                const first_name = parts[0] || "Imported";
                const last_name = parts.slice(1).join(" ") || "Patient";
                const email = String(row.email ?? "");
                if (!email) { fail++; continue; }
                const res = await apiFetch("/api/users/register", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email, first_name, last_name, phone: String(row.phone ?? ""), role: "patient" }),
                });
                if (res.ok) ok++; else fail++;
              } catch { fail++; }
            }
            await fetchPatients();
            if (ok > 0) toast.success(`${ok} patient${ok > 1 ? "s" : ""} imported.`);
            if (fail > 0) toast.error(`${fail} row${fail > 1 ? "s" : ""} failed (missing email or duplicate).`);
          }}
          onAdd={can("patients:create") ? handleOpenAddPatient : undefined}
          addLabel={t("patients.addPatient")}
          actions={[{ key: "analytics", label: "View analytics", icon: <FaUsers />, href: "/admin/patients/analytics" }]}
        />

        <main className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8">
          {list.loading && !list.counts ? (
            <LoadingSpinner />
          ) : (
            <>
              {/* Stats */}
              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 md:gap-6 mb-6 md:mb-8">
                <StatsCard icon={FaUsers} iconBgClass="bg-blue-100" iconColorClass="text-blue-600" value={totalPatients} label={t("patients.totalPatients")} />
                <StatsCard icon={FaCheckCircle} iconBgClass="bg-green-100" iconColorClass="text-green-600" value={activePatients} label={t("patients.activePatients")} />
                <StatsCard icon={FaCalendarAlt} iconBgClass="bg-purple-100" iconColorClass="text-purple-600" value={totalVisits} label={t("patients.totalVisits")} />
              </div>

              <ListToolbar
                search={{ value: searchQuery, onChange: setSearchQuery, placeholder: t("patients.searchPlaceholder") }}
                shown={list.total}
                total={totalPatients}
                unitLabel={t("patients.patientsCount")}
                hasActiveFilters={hasPatientFilters}
                onClear={clearPatientFilters}
                clearLabel={t("common.clearFilters")}
                groups={[
                  {
                    key: "status",
                    variant: "segmented",
                    value: statusFilter,
                    onChange: (v) => setStatusFilter(v as "all" | "active" | "inactive"),
                    options: [
                      { value: "all", label: t("patients.all"), count: statusCounts.all },
                      { value: "active", label: t("patients.active"), count: statusCounts.active, dot: "bg-emerald-500" },
                      { value: "inactive", label: t("patients.inactive"), count: statusCounts.inactive, dot: "bg-gray-400" },
                    ],
                  },
                ]}
                trailing={
                  <>
                    <label className="flex items-center gap-2 text-sm text-gray-500">
                      <span className="hidden sm:inline text-[11px] font-semibold uppercase tracking-wide text-gray-400">From</span>
                      <select
                        value={sourceFilter}
                        onChange={(e) => setSourceFilter(e.target.value)}
                        aria-label="How they found the clinic"
                        className={toolbarSelectClass}
                      >
                        <option value="">All sources</option>
                        {(patientSources ?? [])
                          .filter((s) => s.is_active || sourceCounts[s.key])
                          .map((s) => (
                            <option key={s.key} value={s.key}>
                              {s.label}
                              {sourceCounts[s.key] ? ` (${sourceCounts[s.key]})` : ""}
                            </option>
                          ))}
                        <option value="none">Not asked{sourceCounts.none ? ` (${sourceCounts.none})` : ""}</option>
                      </select>
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-500">
                      <span className="hidden sm:inline text-[11px] font-semibold uppercase tracking-wide text-gray-400">{t("patients.sortBy")}</span>
                      <select
                        value={patientsSort}
                        onChange={(e) => setPatientsSort(e.target.value as "name" | "recent" | "visits")}
                        className={toolbarSelectClass}
                      >
                        <option value="name">{t("patients.sortName")}</option>
                        <option value="recent">{t("patients.sortRecent")}</option>
                        <option value="visits">{t("patients.sortVisits")}</option>
                      </select>
                    </label>
                    <div className={toolbarSegmentWrapClass} role="group" aria-label={t("patients.view")}>
                      <button type="button" onClick={() => changeView("grid")} aria-pressed={patientsView === "grid"} title={t("patients.gridView")} className={toolbarIconButtonClass(patientsView === "grid")}>
                        <FaThLarge className="text-sm" />
                      </button>
                      <button type="button" onClick={() => changeView("list")} aria-pressed={patientsView === "list"} title={t("patients.listView")} className={toolbarIconButtonClass(patientsView === "list")}>
                        <FaList className="text-sm" />
                      </button>
                    </div>
                  </>
                }
              />

              {filteredPatients.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
                  <EmptyState
                    icon={FaUsers}
                    title={t("patients.noPatientsFound")}
                    description={t("patients.noPatientsDesc")}
                  />
                  {hasPatientFilters && (
                    <div className="-mt-6 pb-10 text-center">
                      <button type="button" onClick={clearPatientFilters} className="text-sm font-medium text-brand hover:underline">
                        {t("common.clearFilters")}
                      </button>
                    </div>
                  )}
                </div>
              ) : patientsView === "grid" ? (
                /* Patient cards: compact, so a screen shows a dozen or more. Only
                   what is unusual stands out: an inactive file, a patient with
                   no visit yet. "Active" is the normal state and says nothing. */
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 stagger">
                  {filteredPatients.map((patient) => {
                    const age = calculateAge(patient.dateOfBirth);
                    const isActive = patient.status === "active";
                    const about = [age !== null ? `${age} ${t("patients.yearsOld")}` : null, patient.insurance || null].filter(Boolean).join(" · ");
                    return (
                      <div
                        key={patient.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => openPatientDetails(patient)}
                        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPatientDetails(patient); } }}
                        className={cn(
                          "group flex cursor-pointer flex-col rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                          !isActive && "opacity-70",
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <Avatar name={patient.name} size="md" src={patient.photoUrl} />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <h3 className="truncate font-semibold text-gray-900">{patient.name}</h3>
                              {patient.mustSetPassword && (
                                <span title={t("patients.noPortalAccess")} className="shrink-0 text-gray-300">
                                  <FaUserClock className="text-[11px]" aria-label={t("patients.noPortalAccess")} />
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-gray-500">{about || " "}</p>
                          </div>
                          {!isActive && <span className={statusBadgeClass(false)}>{t("patients.inactive")}</span>}
                        </div>

                        <div className="mt-3 flex-1 space-y-1">
                          {patient.phone && (
                            <p className="flex items-center gap-2 text-sm text-gray-700">
                              <FaPhone className="shrink-0 text-[11px] text-gray-300" />
                              <span className="truncate" dir="ltr">{patient.phone}</span>
                            </p>
                          )}
                          {patient.email && (
                            <p className="flex items-center gap-2 text-xs text-gray-500">
                              <FaEnvelope className="shrink-0 text-[11px] text-gray-300" />
                              <span className="truncate">{patient.email}</span>
                            </p>
                          )}
                          {!patient.phone && !patient.email && (
                            <p className="text-sm italic text-gray-400">{t("patients.noContact")}</p>
                          )}
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs">
                          {patient.lastVisit ? (
                            <span className="truncate text-gray-500">
                              {t("patients.lastVisit")} <span className="font-medium text-gray-800">{formatDate(patient.lastVisit)}</span>
                            </span>
                          ) : (
                            <span className="rounded-full bg-leaf-50 px-2 py-0.5 font-medium text-leaf-700">{t("patients.noVisitsYet")}</span>
                          )}
                          <span className="flex shrink-0 items-center gap-1.5 text-gray-500">
                            {patient.totalVisits > 0 && (
                              <span className="tabular-nums">
                                <span className="font-semibold text-gray-800">{patient.totalVisits}</span>{" "}
                                {patient.totalVisits === 1 ? t("patients.visit") : t("patients.visits").toLowerCase()}
                              </span>
                            )}
                            <FaChevronRight className="text-[10px] text-gray-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand rtl:rotate-180" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Patient list */
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="table-cards w-full table-fixed">
                      <colgroup>
                        <col className="w-[4%]" />
                        <col className="w-[34%]" />
                        <col className="w-[32%]" />
                        <col className="w-[14%]" />
                        <col className="w-[8%]" />
                        <col className="w-[8%]" />
                      </colgroup>
                      <thead className="bg-gray-50/80 border-b border-gray-200">
                        <tr>
                          <th className="py-3 pl-5 pr-2">
                            <input
                              type="checkbox"
                              aria-label="Select all"
                              checked={allVisibleSelected}
                              onChange={toggleSelectAll}
                              className="size-4 rounded border-gray-300 accent-accent-blue-500"
                            />
                          </th>
                          <th className="py-3 px-5 text-start text-[11px] font-semibold uppercase tracking-wide text-gray-500">{t("patients.patients")}</th>
                          <th className="py-3 px-5 text-start text-[11px] font-semibold uppercase tracking-wide text-gray-500">{t("patients.contact")}</th>
                          <th className="py-3 px-5 text-start text-[11px] font-semibold uppercase tracking-wide text-gray-500">{t("patients.lastVisit")}</th>
                          <th className="py-3 px-5 text-center text-[11px] font-semibold uppercase tracking-wide text-gray-500">{t("patients.visits")}</th>
                          <th className="py-3 px-5"><span className="sr-only">{t("patients.view")}</span></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 stagger">
                        {filteredPatients.map((patient) => {
                          const age = calculateAge(patient.dateOfBirth);
                          const isActive = patient.status === "active";
                          return (
                            <tr
                              key={patient.id}
                              onClick={() => openPatientQuickView(patient)}
                              className={cn(
                                "group cursor-pointer transition-colors hover:bg-gray-50/80",
                                selectedIds.has(patient.id) && "bg-accent-blue-50/40 hover:bg-accent-blue-50/60",
                              )}
                            >
                              <td className="py-3 pl-5 pr-2" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  aria-label={`Select ${patient.name}`}
                                  checked={selectedIds.has(patient.id)}
                                  onChange={() => toggleSelect(patient.id)}
                                  className="size-4 rounded border-gray-300 accent-accent-blue-500"
                                />
                              </td>
                              <td className="py-3 px-5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <Avatar name={patient.name} size="md" src={patient.photoUrl} />
                                  <div className="min-w-0">
                                    <p className="flex items-center gap-1.5">
                                      <span className={cn("truncate font-semibold", isActive ? "text-gray-900" : "text-gray-500")}>{patient.name}</span>
                                      {patient.mustSetPassword && (
                                        <span title={t("patients.noPortalAccess")} className="shrink-0 text-gray-300">
                                          <FaUserClock className="text-[11px]" aria-label={t("patients.noPortalAccess")} />
                                        </span>
                                      )}
                                      {!isActive && <span className={statusBadgeClass(false)}>{t("patients.inactive")}</span>}
                                    </p>
                                    {(age !== null || patient.insurance) && (
                                      <p className="text-xs text-gray-500 truncate">
                                        {[age !== null ? `${age} ${t("patients.yearsOld")}` : null, patient.insurance || null].filter(Boolean).join(" · ")}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-5">
                                <p className="text-sm text-gray-700 truncate" dir="ltr">{patient.phone || <span className="text-gray-300">—</span>}</p>
                                <p className="text-xs text-gray-500 truncate">{patient.email}</p>
                              </td>
                              <td className="py-3 px-5 text-sm">
                                {patient.lastVisit ? (
                                  <span className="text-gray-700">{formatDate(patient.lastVisit)}</span>
                                ) : (
                                  <span className="rounded-full bg-leaf-50 px-2 py-0.5 text-xs font-medium text-leaf-700">{t("patients.noVisitsYet")}</span>
                                )}
                              </td>
                              <td className="py-3 px-5 text-center text-sm font-semibold text-gray-900 tabular-nums">{patient.totalVisits}</td>
                              <td className="py-3 px-5 text-end">
                                <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-brand opacity-0 transition-opacity group-hover:opacity-100">
                                  {t("patients.view")} <FaChevronRight className="text-[10px] rtl:rotate-180" />
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              <ShowMore shown={patients.length} total={list.total} loading={list.loadingMore} onClick={list.loadMore} />
            </>
          )}
        </main>
      </div>

      {/* Patient Details Modal */}
      {showPatientModal && selectedPatient && (
        // The file fills the screen (a phone's whole screen), at one height whichever tab is open.
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 sm:p-3 animate-fade-in">
          <div className="bg-white sm:rounded-2xl shadow-2xl w-full max-w-[1600px] h-full sm:h-[calc(100vh-1.5rem)] overflow-hidden flex flex-col animate-scale-in">
            {/* Modal Header: identity row, then an actions row that wraps cleanly */}
            <div className="border-b border-gray-100">
              <div className="px-4 pt-4 pb-3 sm:px-6 sm:pt-5 flex items-start justify-between gap-3 sm:gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <span className="sm:hidden"><Avatar name={selectedPatient.name} size="lg" src={selectedPatient.photoUrl} /></span>
                  <span className="hidden sm:block"><Avatar name={selectedPatient.name} size="xl" src={selectedPatient.photoUrl} /></span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-2xl font-bold text-gray-900 leading-tight truncate">
                        {selectedPatient.name}
                      </h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          selectedPatient.status === "active" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {selectedPatient.status === "active" ? t("patients.active") : t("patients.inactive")}
                      </span>
                      {selectedPatient.mustSetPassword && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">
                          <FaClock className="text-[10px]" /> {t("patients.noPortalAccess")}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-gray-500 truncate">
                      {t("patients.patientSince")} {formatDate(selectedPatient.registeredDate)}
                      {calculateAge(selectedPatient.dateOfBirth) !== null && (
                        <> · {calculateAge(selectedPatient.dateOfBirth)} {t("patients.yearsOld")}</>
                      )}
                      {selectedPatient.phone && <> · {selectedPatient.phone}</>}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowPatientModal(false)}
                  className="shrink-0 p-2 -mr-2 hover:bg-gray-100 rounded-lg"
                  aria-label={t("common.close")}
                >
                  <FaTimes className="text-gray-500" />
                </button>
              </div>

              {/* Booked with a name and phone only: what is still missing, to fill in when they come. */}
              {(() => {
                const missing = [
                  !selectedPatient.dateOfBirth && "date of birth",
                  !selectedPatient.address && "address",
                  !selectedPatient.emergencyName && !selectedPatient.emergencyPhone && "emergency contact",
                ].filter(Boolean) as string[];
                if (missing.length < 2) return null;
                return (
                  <div className="mx-4 sm:mx-6 mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-honey-50 px-3.5 py-2 text-sm text-honey-800">
                    <span>
                      <strong className="font-semibold">File to complete:</strong> no {missing.join(", ")} yet.
                      Fill them in when the patient comes in.
                    </span>
                    {can("patients:edit") && (
                      <button
                        type="button"
                        onClick={() => handleOpenEditPatient(selectedPatient)}
                        className="shrink-0 font-semibold text-brand-700 hover:underline"
                      >
                        Complete the file
                      </button>
                    )}
                  </div>
                );
              })()}

              <div className="px-4 sm:px-6 pb-3 sm:pb-4 flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto [scrollbar-width:none]">
                {can("appointments:create") && (
                <Button
                  size="sm"
                  className="bg-brand hover:bg-brand/90 whitespace-nowrap"
                  onClick={() => setAddingAppointment(true)}
                >
                  <FaCalendarPlus className="mr-2 rtl:mr-0 rtl:ml-2" /> {t("patients.addAppointment")}
                </Button>
                )}
                {can("patients:edit") && (
                <Button variant="outline" size="sm" className="whitespace-nowrap" onClick={() => handleOpenEditPatient(selectedPatient)}>
                  <FaEdit className="mr-2 rtl:mr-0 rtl:ml-2" /> {t("common.edit")}
                </Button>
                )}
                {selectedPatient.email && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="whitespace-nowrap"
                    disabled={sendingInvite}
                    onClick={() => handleSendInvite(selectedPatient)}
                    title={t("patients.sendSetupLinkHint")}
                  >
                    {sendingInvite ? (
                      <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                    ) : (
                      <FaEnvelope className="mr-2 rtl:mr-0 rtl:ml-2" />
                    )}
                    {t("patients.sendSetupLink")}
                  </Button>
                )}
                {can("patients:edit") && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={togglingStatusId === selectedPatient.id}
                  onClick={() => handleToggleStatus(selectedPatient)}
                  className={`whitespace-nowrap ${selectedPatient.status === "active" ? "text-gray-600" : "text-green-700 border-green-300"}`}
                >
                  {togglingStatusId === selectedPatient.id ? (
                    <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                  ) : null}
                  {selectedPatient.status === "active" ? "Set Inactive" : "Set Active"}
                </Button>
                )}
                <div className="flex-1" />
                {can("patients:delete") && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="whitespace-nowrap text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => handleDeletePatient(selectedPatient)}
                >
                  <FaTrash className="mr-2 rtl:mr-0 rtl:ml-2" /> Delete
                </Button>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex overflow-x-auto border-b border-gray-100 px-2 sm:px-6 [scrollbar-width:none]">
              {(["info", "appointments", "treatments", "chart", "documents"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => handleTabChange(tab)}
                  className={`shrink-0 whitespace-nowrap px-3 py-3 sm:px-5 sm:py-4 font-medium transition-colors relative text-sm ${
                    activeTab === tab ? "text-brand" : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {tab === "info" && <><FaIdCard className="inline mr-2" />{t("patients.info")}</>}
                  {tab === "appointments" && <><FaCalendarAlt className="inline mr-2" />{t("appointments.appointments")}</>}
                  {tab === "treatments" && <><FaNotesMedical className="inline mr-2" />{t("patients.treatmentsTab")}</>}
                  {tab === "chart" && <><FaTooth className="inline mr-2" />{t("dentalChart.tab")}</>}
                  {tab === "documents" && <><FaFileAlt className="inline mr-2" />Documents</>}
                  {activeTab === tab && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand" />}
                </button>
              ))}
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-auto p-3 sm:p-6">
              {/* Info Tab */}
              {activeTab === "info" && (
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-6">
                    <div className="bg-gray-50 rounded-xl p-4">
                      <h3 className="font-semibold text-gray-900 mb-4">
                        {t("patients.contactInformation")}
                      </h3>
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <FaPhone className="text-brand" />
                          <span className="text-gray-700">
                            {selectedPatient.phone}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <FaEnvelope className="text-brand" />
                          <span className="text-gray-700">
                            {selectedPatient.email}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <FaMapMarkerAlt className="text-brand" />
                          <span className="text-gray-700">
                            {selectedPatient.address}
                          </span>
                        </div>
                        {selectedPatient.workPhone && (
                          <div className="flex items-center gap-3">
                            <FaPhone className="text-gray-400" />
                            <span className="text-gray-700">
                              {selectedPatient.workPhone}
                              <span className="ml-2 text-xs text-gray-400">work</span>
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Who to call if something happens in the chair. */}
                    {(selectedPatient.emergencyName || selectedPatient.emergency2Name) && (
                      <div className="rounded-xl border border-red-100 bg-red-50/60 p-4">
                        <h3 className="mb-3 font-semibold text-gray-900">
                          In an emergency, call
                        </h3>
                        <div className="space-y-2 text-sm">
                          {[
                            {
                              name: selectedPatient.emergencyName,
                              phone: selectedPatient.emergencyPhone,
                              rel: selectedPatient.emergencyRelationship,
                            },
                            {
                              name: selectedPatient.emergency2Name,
                              phone: selectedPatient.emergency2Phone,
                              rel: selectedPatient.emergency2Relationship,
                            },
                          ]
                            .filter((c) => c.name || c.phone)
                            .map((c, i) => (
                              <div key={i} className="flex flex-wrap items-baseline gap-2">
                                <span className="font-medium text-gray-900">{c.name || "—"}</span>
                                {c.rel && <span className="text-xs text-gray-500">({c.rel})</span>}
                                <span className="ml-auto font-mono text-gray-700">{c.phone || "—"}</span>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}

                    <div className="bg-gray-50 rounded-xl p-4">
                      <h3 className="font-semibold text-gray-900 mb-4">
                        {t("patients.personalDetails")}
                      </h3>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span className="text-gray-500">{t("patients.dateOfBirth")}</span>
                          <span className="font-medium text-gray-900">
                            {formatDate(selectedPatient.dateOfBirth)}
                            {calculateAge(selectedPatient.dateOfBirth) !== null && ` (${calculateAge(selectedPatient.dateOfBirth)} years)`}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">{t("patients.bloodType")}</span>
                          <span className="font-medium text-gray-900">
                            {selectedPatient.bloodType}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">{t("patients.insurance")}</span>
                          <span className="font-medium text-gray-900">
                            {selectedPatient.insurance}
                          </span>
                        </div>
                        {/* Only what the clinic actually recorded. */}
                        {(
                          [
                            ["Occupation", selectedPatient.occupation],
                            ["Employer", selectedPatient.employer],
                            [
                              "Marital status",
                              MARITAL_STATUSES.find((m) => m.value === selectedPatient.maritalStatus)?.label,
                            ],
                            [
                              "Found us through",
                              selectedPatient.source
                                ? [sourceLabel(selectedPatient.source), selectedPatient.sourceDetail].filter(Boolean).join(" · ")
                                : selectedPatient.sourceDetail || undefined,
                            ],
                            ["Nationality", selectedPatient.nationality],
                            ["National ID", selectedPatient.nationalId],
                            [
                              "Speaks",
                              PATIENT_LANGUAGES.find((l) => l.value === selectedPatient.preferredLanguage)?.label,
                            ],
                            ["WhatsApp", selectedPatient.whatsappOptOut ? t("patients.whatsappOff") : selectedPatient.phone ? t("patients.whatsappOn") : undefined],
                            ["Email", selectedPatient.emailOptOut ? t("patients.emailOff") : selectedPatient.email ? t("patients.emailOn") : undefined],
                          ] as [string, string | undefined][]
                        )
                          .filter(([, value]) => !!value)
                          .map(([label, value]) => (
                            <div key={label} className="flex justify-between">
                              <span className="text-gray-500">{label}</span>
                              <span className="font-medium text-gray-900">{value}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="bg-red-50 rounded-xl p-4">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <FaAllergies className="text-red-500" /> {t("patients.allergies")}
                      </h3>
                      {selectedPatient.allergies.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {selectedPatient.allergies.map((allergy) => (
                            <span
                              key={allergy}
                              className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium"
                            >
                              {allergy}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gray-500">{t("patients.noKnownAllergies")}</p>
                      )}
                    </div>

                    <div className="bg-blue-50 rounded-xl p-4">
                      <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <FaNotesMedical className="text-blue-500" /> {t("patients.notesSection")}
                      </h3>
                      <p className="text-gray-700">
                        {selectedPatient.notes || t("patients.noNotes")}
                      </p>
                    </div>

                    <div className="bg-green-50 rounded-xl p-4">
                      <h3 className="font-semibold text-gray-900 mb-4">
                        {t("patients.statistics")}
                      </h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-3 bg-white rounded-lg">
                          <p className="text-2xl font-bold text-gray-900">
                            {selectedPatient.totalVisits}
                          </p>
                          <p className="text-xs text-gray-500">{t("patients.totalVisits")}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Appointments Tab */}
              {activeTab === "appointments" && patientHistory && (
                <div className="space-y-3">
                  {can("appointments:create") && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-gray-200 px-4 py-3">
                      <p className="text-sm text-gray-500">{t("patients.appointmentsHint")}</p>
                      <Button size="sm" variant="outline" className="whitespace-nowrap" onClick={() => setAddingAppointment(true)}>
                        <FaCalendarPlus className="mr-2 rtl:mr-0 rtl:ml-2" /> {t("patients.addAppointment")}
                      </Button>
                    </div>
                  )}
                  {patientHistory.appointments.length > 0 ? (
                    patientHistory.appointments.map((apt, index) => (
                      <div key={index} className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 p-4">
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm">
                            <FaCalendarAlt className={apt.status === "completed" ? "text-leaf-600" : "text-brand"} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-gray-900">{apt.type || t("patients.appointment")}</p>
                            <p className="text-sm text-gray-500">
                              {[formatDate(apt.date), apt.time, apt.doctor].filter(Boolean).join(" · ")}
                            </p>
                          </div>
                        </div>
                        <span className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-medium", APPOINTMENT_STATUS_TONE[apt.status] ?? "bg-gray-100 text-gray-600")}>
                          {APPOINTMENT_STATUS_TONE[apt.status] ? t(`patients.appointmentStatus.${apt.status}`) : apt.status}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="py-8 text-center text-gray-500">{t("patients.noAppointmentsFound")}</div>
                  )}
                </div>
              )}

              {/* Treatments Tab */}
              {activeTab === "treatments" && patientHistory && (
                <div className="space-y-4">
                  {patientHistory.treatments.length > 0 ? (
                    patientHistory.treatments.map((treatment, index) => (
                      <button
                        key={treatment.recordId || index}
                        type="button"
                        data-treatment-row
                        onClick={() => openTreatmentInChart(treatment)}
                        title={t("patients.openInChart")}
                        className="group w-full flex items-center justify-between gap-4 p-4 bg-gray-50 rounded-xl text-start rtl:text-right border border-transparent transition-all hover:bg-white hover:border-brand/30 hover:shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-12 h-12 shrink-0 bg-purple-100 rounded-lg flex items-center justify-center transition-colors group-hover:bg-brand/10">
                            <FaTooth className="text-purple-600 transition-colors group-hover:text-brand" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-gray-900 truncate">
                              {treatment.treatment}
                            </p>
                            <p className="text-sm text-gray-500 truncate">
                              {treatment.tooth ? `${t("patients.tooth")} ${treatment.tooth}` : ""}{treatment.tooth && treatment.doctor ? " • " : ""}{treatment.doctor}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-gray-500 text-sm">
                            {treatment.date ? new Date(`${treatment.date}T12:00:00`).toLocaleDateString() : "—"}
                          </span>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-brand opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                            {t("patients.openInChart")} <FaChevronRight className="text-[10px] rtl:rotate-180" />
                          </span>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      {t("patients.noTreatmentsFound")}
                    </div>
                  )}
                </div>
              )}

              {/* Dental Chart Tab */}
              {activeTab === "chart" && (
                <div className="space-y-6">
                  {chartLoading || !chart ? (
                    <LoadingSpinner />
                  ) : (
                    <>
                      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
                        {/* Chart: 3D model or 2D diagram, same selection and data */}
                        <div className="bg-gray-50 rounded-xl p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div className="inline-flex rounded-lg bg-white border border-gray-200 p-0.5">
                              {(["3d", "2d"] as const).map((v) => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() => setChartView(v)}
                                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                    chartView === v ? "bg-brand text-white shadow-sm" : "text-gray-600 hover:bg-gray-100"
                                  }`}
                                >
                                  {v === "3d" ? t("dentalChart.view3d") : t("dentalChart.view2d")}
                                </button>
                              ))}
                            </div>
                            {selectedTeeth.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setSelectedTeeth([])}
                                className="text-xs font-medium text-gray-500 hover:text-gray-800"
                              >
                                {t("dentalChart.clearSelection")} ({selectedTeeth.length})
                              </button>
                            )}
                          </div>
                          {chartView === "3d" ? (
                            <ToothModel3D
                              teeth={chart.teeth}
                              selected={selectedTeeth}
                              onToggle={toggleTooth}
                              labels={{
                                healthy: t("dentalChart.healthy"),
                                treated: t("dentalChart.treated"),
                                planned: t("dentalChart.planned"),
                                missing: t("dentalChart.missing"),
                                selected: t("dentalChart.selected"),
                                front: t("dentalChart.viewFront"),
                                upper: t("dentalChart.viewUpper"),
                                lower: t("dentalChart.viewLower"),
                                hint: t("dentalChart.dragHint"),
                                credit: t("dentalChart.modelCredit"),
                              }}
                            />
                          ) : (
                            <ToothChart
                              teeth={chart.teeth}
                              selected={selectedTeeth}
                              onToggle={toggleTooth}
                              labels={{
                                healthy: t("dentalChart.healthy"),
                                treated: t("dentalChart.treated"),
                                planned: t("dentalChart.planned"),
                                missing: t("dentalChart.missing"),
                                selected: t("dentalChart.selected"),
                                upper: t("dentalChart.upper"),
                                lower: t("dentalChart.lower"),
                              }}
                            />
                          )}
                        </div>

                        {/* Work panel */}
                        <div className="space-y-4">
                          <div className="border border-gray-100 rounded-xl p-4 space-y-3">
                            <h3 className="font-semibold text-gray-900">{t("dentalChart.addWork")}</h3>
                            {selectedTeeth.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {[...selectedTeeth].sort().map((tooth) => (
                                  <button
                                    key={tooth}
                                    type="button"
                                    onClick={() => toggleTooth(tooth)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand text-white text-xs font-semibold"
                                    title={t("common.remove")}
                                  >
                                    {tooth} <FaTimes className="text-[9px]" />
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-gray-500">{t("dentalChart.selectTeethHint")}</p>
                            )}
                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">{t("dentalChart.procedure")}</label>
                              <select
                                value={workForm.procedure}
                                onChange={(e) => handleWorkProcedureChange(e.target.value)}
                                disabled={workForm.status === "missing"}
                                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:bg-gray-100 disabled:text-gray-400"
                              >
                                {treatments.map((p) => <option key={p} value={p}>{p}</option>)}
                              </select>
                              {workForm.status === "missing" && (
                                <p className="mt-1 text-xs text-gray-500">{t("dentalChart.missingHint")}</p>
                              )}
                            </div>
                            {/* No price here: the chart is clinical. The plan is
                                priced on the Quote page, once the work is listed. */}
                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">{t("common.status")}</label>
                              <select
                                value={workForm.status}
                                onChange={(e) => handleWorkStatusChange(e.target.value as WorkStatus)}
                                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                              >
                                <option value="completed">{t("dentalChart.completed")}</option>
                                <option value="planned">{t("dentalChart.plannedStatus")}</option>
                                <option value="missing">{t("dentalChart.missingStatus")}</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-gray-700 mb-1">{t("patients.notesSection")}</label>
                              <input
                                type="text"
                                value={workForm.notes}
                                onChange={(e) => setWorkForm((f) => ({ ...f, notes: e.target.value }))}
                                placeholder={t("dentalChart.notesPlaceholder")}
                                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                              />
                            </div>
                            <Button
                              size="sm"
                              className="w-full bg-brand hover:bg-brand/90"
                              disabled={selectedTeeth.length === 0}
                              onClick={() => handleAddWorkItems()}
                            >
                              {t("dentalChart.addToList")}
                              {selectedTeeth.length > 0 ? ` (${selectedTeeth.length})` : ""}
                            </Button>
                            {/* A charge that is not about one tooth: a consultation,
                                a product, a missed appointment fee. */}
                            {selectedTeeth.length === 0 && workForm.status !== "missing" && (
                              <button
                                type="button"
                                onClick={() => handleAddWorkItems(true)}
                                className="w-full text-xs font-medium text-brand hover:underline"
                              >
                                Add as a general charge, no tooth
                              </button>
                            )}
                          </div>

                          {workItems.length > 0 && (
                            <div className="border border-brand/30 bg-blue-50/40 rounded-xl p-4 space-y-3">
                              <h3 className="font-semibold text-gray-900">
                                {t("dentalChart.pendingWork")} ({workItems.length})
                              </h3>
                              <ul className="divide-y divide-gray-100 rounded-lg bg-white border border-gray-100 max-h-48 overflow-y-auto">
                                {workItems.map((item, index) => (
                                  <li key={`${item.tooth}-${item.procedure}-${index}`} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                                    <div className="min-w-0">
                                      <p className="font-medium text-gray-900 truncate">
                                        <span className="inline-block w-8 text-brand font-bold">{item.tooth || "—"}</span>
                                        {procedureLabel(item.status, item.procedure)}
                                      </p>
                                      <p className="text-xs text-gray-500">
                                        {workStatusLabel(item.status)}
                                        {item.notes ? ` · ${item.notes}` : ""}
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveWorkItem(index)}
                                        className="p-1 rounded text-gray-400 hover:text-red-500 hover:bg-gray-100"
                                      >
                                        <FaTrash className="text-xs" />
                                      </button>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-1">{t("common.date")}</label>
                                  <input
                                    type="date"
                                    value={workDate}
                                    onChange={(e) => setWorkDate(e.target.value)}
                                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-1">{t("dentalChart.visitNotes")}</label>
                                  <input
                                    type="text"
                                    value={workNotes}
                                    onChange={(e) => setWorkNotes(e.target.value)}
                                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                                  />
                                </div>
                              </div>
                              {can("records:create") && (
                              <Button
                                className="w-full bg-brand hover:bg-brand/90"
                                disabled={savingWork}
                                onClick={handleSaveWork}
                              >
                                {savingWork ? (
                                  <><span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />Saving...</>
                                ) : t("dentalChart.saveWork")}
                              </Button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* The plan IS the chart rows above; this says how far
                          it has got and leads to the Quote page, which is
                          where it is priced. No amount appears on the chart. */}
                      {can("billing:read") && (
                        <PlanQuoteBand
                          patientId={selectedPatient.id}
                          plan={chart?.plan ?? null}
                        />
                      )}

                      {/* History */}
                      <div>
                        <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
                          <h3 className="font-semibold text-gray-900">{t("dentalChart.history")}</h3>
                          {chart.history.some(isCompletable) && (
                            <div className="flex items-center gap-3 text-xs text-gray-500">
                              {completeSelection.length > 0 ? (
                                <>
                                  <button type="button" onClick={() => setCompleteSelection([])} className="hover:text-gray-800">
                                    {t("dentalChart.clearSelection")}
                                  </button>
                                  {can("records:edit") && (
                                  <Button size="sm" className="bg-green-600 hover:bg-green-700 whitespace-nowrap" onClick={() => openCompleteModal(completeSelection)}>
                                    <FaCheckCircle className="mr-2 rtl:mr-0 rtl:ml-2" />
                                    {t("dentalChart.markCompleted")} ({completeSelection.length})
                                  </Button>
                                  )}
                                </>
                              ) : (
                                <span>{t("dentalChart.selectPlannedHint")}</span>
                              )}
                            </div>
                          )}
                        </div>
                        {chart.history.length === 0 ? (
                          <p className="text-sm text-gray-500">{t("dentalChart.noHistory")}</p>
                        ) : (
                          <div className="overflow-x-auto rounded-xl border border-gray-100">
                            <table className="w-full text-sm">
                              <thead className="bg-gray-50 text-left rtl:text-right text-xs font-semibold text-gray-600">
                                <tr>
                                  <th className="py-2.5 pl-4 pr-1 w-8">
                                    {chart.history.some(isCompletable) && (
                                      <input
                                        type="checkbox"
                                        aria-label={t("dentalChart.selectAllPlanned")}
                                        checked={
                                          completeSelection.length > 0 &&
                                          chart.history.filter(isCompletable).every((h) => completeSelection.includes(h.id))
                                        }
                                        onChange={(e) =>
                                          setCompleteSelection(e.target.checked ? chart.history.filter(isCompletable).map((h) => h.id) : [])
                                        }
                                      />
                                    )}
                                  </th>
                                  <th className="py-2.5 px-3">{t("common.date")}</th>
                                  <th className="py-2.5 px-3">{t("dentalChart.toothCol")}</th>
                                  <th className="py-2.5 px-3">{t("dentalChart.procedure")}</th>
                                  <th className="py-2.5 px-3">{t("common.status")}</th>
                                  <th className="py-2.5 px-3">{t("dentalChart.doctor")}</th>
                                  <th className="py-2.5 px-3">Invoice</th>
                                  <th className="py-2.5 px-3 text-right rtl:text-left">{t("common.actions")}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {chart.history.map((h) => (
                                  <Fragment key={h.id}>
                                  <tr
                                    id={`history-row-${h.id}`}
                                    className={`transition-colors hover:bg-gray-50 ${openCaseId === h.id ? "bg-brand-50/40" : ""} ${completeSelection.includes(h.id) ? "bg-green-50/60" : ""} ${focusHistoryId === h.id ? "bg-amber-50 ring-2 ring-inset ring-amber-300" : ""}`}
                                  >
                                    <td className="py-2.5 pl-4 pr-1">
                                      {isCompletable(h) && (
                                        <input
                                          type="checkbox"
                                          checked={completeSelection.includes(h.id)}
                                          onChange={() => toggleCompleteSelection(h.id)}
                                          aria-label={`${h.tooth} ${h.procedure}`}
                                        />
                                      )}
                                    </td>
                                    <td className="py-2.5 px-3 text-gray-600 whitespace-nowrap">{h.date ? new Date(`${h.date}T12:00:00`).toLocaleDateString() : "—"}</td>
                                    <td className="py-2.5 px-3 font-bold text-brand">{h.tooth}</td>
                                    <td className="py-2.5 px-3 text-gray-900">
                                      {procedureLabel(h.status, h.procedure)}
                                      {typedNote(h) && (
                                        <span className="block text-xs text-gray-500 truncate max-w-[240px]" title={typedNote(h) ?? undefined}>
                                          {typedNote(h)}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-2.5 px-3">
                                      {h.status === "planned" ? (
                                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-medium">{t("dentalChart.plannedStatus")}</span>
                                      ) : h.status === "missing" ? (
                                        <span className="px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 text-xs font-medium">{t("dentalChart.missingStatus")}</span>
                                      ) : (
                                        <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-medium">{t("dentalChart.completed")}</span>
                                      )}
                                    </td>
                                    <td className="py-2.5 px-3 text-gray-600">
                                      <span className="whitespace-nowrap">{h.doctor || "—"}</span>
                                      {h.status !== "missing" && (
                                        <WorkCaseToggle
                                          work={workCases.forRecord(h.id)}
                                          open={openCaseId === h.id}
                                          onToggle={() => setOpenCaseId((id) => (id === h.id ? null : h.id))}
                                        />
                                      )}
                                    </td>
                                    {/*
                                      No money on the chart. This column only
                                      says whether the work is on a bill, which
                                      is what locks the price: a billed row can
                                      be neither deleted here nor re-priced on
                                      the Quote page until that bill is replaced.
                                      Its progress (planned / done) stays free.
                                    */}
                                    <td className="py-2.5 px-3 text-gray-600 whitespace-nowrap">
                                      {h.billed ? (
                                        <span
                                          className="inline-flex items-center gap-1.5 font-mono text-xs text-gray-700"
                                          title={`On ${h.invoiceNumber ?? "an invoice"} — priced on the Quote page; replace that invoice on the Billing page to change it`}
                                        >
                                          <FaLock className="text-[10px] text-gray-400" aria-hidden />
                                          {h.invoiceNumber ?? "On an invoice"}
                                        </span>
                                      ) : h.status === "missing" ? (
                                        "—"
                                      ) : (
                                        <span className="text-xs text-gray-400">Not invoiced</span>
                                      )}
                                    </td>
                                    <td className="py-2.5 px-3">
                                      {/* Fixed slots: the status action, then the bin (or its
                                          empty place), so every row lines up. */}
                                      <div className="flex items-center justify-end gap-1.5">
                                        {can("records:edit") && isCompletable(h) && (
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-7 min-w-[8.5rem] justify-center px-2 text-xs text-green-700 border-green-300 hover:bg-green-50 whitespace-nowrap"
                                            onClick={() => openCompleteModal([h.id])}
                                          >
                                            <FaCheckCircle className="mr-1" /> {t("dentalChart.complete")}
                                          </Button>
                                        )}
                                        {can("records:edit") && isReopenable(h) && (
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-7 min-w-[8.5rem] justify-center px-2 text-xs text-amber-700 border-amber-300 hover:bg-amber-50 whitespace-nowrap"
                                            disabled={reopeningRecordId === h.id}
                                            title={t("dentalChart.reopenHint")}
                                            onClick={() => handleReopenRecord(h)}
                                          >
                                            {reopeningRecordId === h.id ? (
                                              <span className="mr-1 inline-block w-3 h-3 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                                            ) : (
                                              <FaUndo className="mr-1" />
                                            )}
                                            {t("dentalChart.reopen")}
                                          </Button>
                                        )}
                                        {can("records:delete") && (h.status === "planned" || h.status === "missing") && !h.billed ? (
                                          <button
                                            type="button"
                                            onClick={() => handleRemoveRecord(h.id)}
                                            disabled={removingRecordId === h.id}
                                            title={t("dentalChart.removePlan")}
                                            aria-label={t("dentalChart.removePlan")}
                                            className="inline-flex size-7 shrink-0 items-center justify-center rounded text-gray-400 hover:text-red-500 hover:bg-gray-100 disabled:opacity-40"
                                          >
                                            {removingRecordId === h.id ? (
                                              <span className="block w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                                            ) : (
                                              <FaTrash className="text-xs" />
                                            )}
                                          </button>
                                        ) : (
                                          <span aria-hidden className="size-7 shrink-0" />
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                  {openCaseId === h.id && h.status !== "missing" && chartPatientId != null && (
                                    <tr>
                                      <td colSpan={8} className="p-0">
                                        <WorkCasePanel
                                          patientId={chartPatientId}
                                          record={h}
                                          work={workCases.forRecord(h.id)}
                                          can={can}
                                          onChanged={workCases.reload}
                                          onClose={() => setOpenCaseId(null)}
                                        />
                                      </td>
                                    </tr>
                                  )}
                                  </Fragment>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Documents Tab */}
              {activeTab === "documents" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-gray-900">Patient Documents</h3>
                    <div>
                      <input
                        ref={docInputRef}
                        type="file"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleDocumentUpload(file);
                          e.target.value = "";
                        }}
                      />
                      {can("documents:create") && (
                      <Button
                        size="sm"
                        className="bg-brand hover:bg-brand/90"
                        onClick={() => docInputRef.current?.click()}
                        disabled={uploadingDoc}
                      >
                        <FaUpload className="mr-2" />
                        {uploadingDoc ? "Uploading..." : "Upload Document"}
                      </Button>
                      )}
                    </div>
                  </div>

                  {docsLoading ? (
                    <div className="text-center py-12"><LoadingSpinner /></div>
                  ) : documents.length > 0 ? (
                    <div className="space-y-3">
                      {documents.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                              <FaFileAlt className="text-blue-600" />
                            </div>
                            <div>
                              <p className="font-medium text-gray-900 text-sm">{doc.file_name || doc.original_name || "Document"}</p>
                              <p className="text-xs text-gray-500 flex items-center gap-1">
                                <FaClock className="text-xs" />
                                {doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : "—"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {doc.url && (
                              <button
                                onClick={() => setPreviewDoc(doc)}
                                className="p-2 text-brand hover:bg-blue-50 rounded-lg transition-colors"
                                title="View"
                              >
                                <FaFileAlt />
                              </button>
                            )}
                            {doc.url && (
                              <a
                                href={doc.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Download"
                              >
                                <FaDownload />
                              </a>
                            )}
                            {can("documents:delete") && (
                            <button
                              onClick={() => handleDeleteDocument(doc.id)}
                              disabled={deletingDocId === doc.id}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-40"
                              title="Delete"
                            >
                              {deletingDocId === doc.id ? (
                                <span className="block w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                              ) : (
                                <FaTrash />
                              )}
                            </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-12 text-gray-500">
                      <FaFileAlt className="mx-auto text-3xl mb-3 text-gray-300" />
                      <p>No documents uploaded yet</p>
                    </div>
                  )}
                </div>
              )}

              {/* Loading state for history */}
              {(activeTab === "appointments" || activeTab === "treatments") && !patientHistory && (
                <div className="text-center py-12">
                  <LoadingSpinner />
                  <p className="text-gray-500 mt-4">{t("patients.loadingHistory")}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add appointment: no free slot needed */}
      {selectedPatient && (
        <AddAppointmentModal
          patient={{ id: selectedPatient.id, name: selectedPatient.name }}
          open={addingAppointment}
          initialMode="past"
          onClose={() => setAddingAppointment(false)}
          onAdded={handleAppointmentAdded}
        />
      )}

      {/* Back to planned: one record, signed with the user's password */}
      {reopenTarget && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4 animate-fade-in"
          onClick={(e) => { if (e.target === e.currentTarget && reopeningRecordId === null) setReopenTarget(null); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-scale-in">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">{t("dentalChart.reopenTitle")}</h2>
              <button onClick={() => setReopenTarget(null)} className="p-2 hover:bg-gray-100 rounded-lg" disabled={reopeningRecordId !== null}>
                <FaTimes className="text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3 rounded-xl border border-gray-100 px-4 py-2.5">
                <span className="inline-block w-8 shrink-0 text-brand font-bold">{reopenTarget.tooth || "—"}</span>
                <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">{reopenTarget.procedure}</p>
                <span className="shrink-0 text-xs text-gray-500">
                  {t("dentalChart.completed")} → {t("dentalChart.plannedStatus")}
                </span>
              </div>
              <p className="text-sm text-gray-600">{t("dentalChart.reopenConfirm")}</p>
              <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3">
                <p className="flex items-start gap-2 text-xs text-gray-700">
                  <FaLock className="mt-0.5 shrink-0 text-gray-400" aria-hidden />
                  <span>{t("dentalChart.signedNote")}</span>
                </p>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{t("dentalChart.yourPassword")}</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    autoFocus
                    value={reopenPassword}
                    onChange={(e) => setReopenPassword(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && reopeningRecordId === null) void confirmReopen(); }}
                    placeholder={t("dentalChart.passwordPlaceholder")}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
              </div>
              {reopenError && (
                <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{reopenError}</p>
              )}
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setReopenTarget(null)} disabled={reopeningRecordId !== null}>
                {t("common.cancel")}
              </Button>
              <Button
                className="bg-amber-600 hover:bg-amber-700"
                disabled={reopeningRecordId !== null || !reopenPassword}
                onClick={() => void confirmReopen()}
              >
                {reopeningRecordId !== null ? (
                  <><span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />Saving...</>
                ) : (
                  <>
                    <FaUndo className="mr-2 rtl:mr-0 rtl:ml-2" />
                    {t("dentalChart.reopen")}
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Complete Planned Work Modal */}
      {showCompleteModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4 animate-fade-in"
          onClick={(e) => { if (e.target === e.currentTarget && !completing) setShowCompleteModal(false); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-scale-in">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {t("dentalChart.completeTitle")}
              </h2>
              <button onClick={() => setShowCompleteModal(false)} className="p-2 hover:bg-gray-100 rounded-lg" disabled={completing}>
                <FaTimes className="text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600">{t("dentalChart.completeHint")}</p>
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 max-h-60 overflow-y-auto">
                {completeItems.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="inline-block w-8 shrink-0 text-brand font-bold">{item.tooth || "—"}</span>
                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">{item.procedure}</p>
                    <span className="shrink-0 text-xs text-gray-500">
                      {t("dentalChart.plannedStatus")} → {t("dentalChart.completed")}
                    </span>
                  </li>
                ))}
              </ul>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">{t("common.date")}</label>
                <input
                  type="date"
                  value={completeDate}
                  max={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setCompleteDate(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>
              <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-3">
                <p className="flex items-start gap-2 text-xs text-gray-700">
                  <FaLock className="mt-0.5 shrink-0 text-gray-400" aria-hidden />
                  <span>{t("dentalChart.signedNote")}</span>
                </p>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">{t("dentalChart.yourPassword")}</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={completePassword}
                    onChange={(e) => setCompletePassword(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !completing) void handleCompleteConfirm(); }}
                    placeholder={t("dentalChart.passwordPlaceholder")}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowCompleteModal(false)} disabled={completing}>
                {t("common.cancel")}
              </Button>
              <Button className="bg-green-600 hover:bg-green-700" disabled={completing || !completePassword} onClick={handleCompleteConfirm}>
                {completing ? (
                  <><span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />Saving...</>
                ) : (
                  <>
                    <FaCheckCircle className="mr-2 rtl:mr-0 rtl:ml-2" />
                    {t("dentalChart.markCompleted")} ({completeItems.length})
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Password Setup Link Modal */}
      {inviteResult && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[70] p-4 animate-fade-in"
          onClick={(e) => { if (e.target === e.currentTarget) setInviteResult(null); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-scale-in">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">{t("patients.setupLink")}</h2>
              <button onClick={() => setInviteResult(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <FaTimes className="text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-700">
                <span className="font-semibold">{inviteResult.name}</span>
                {inviteResult.email ? <span className="text-gray-500"> · {inviteResult.email}</span> : null}
              </p>
              {inviteResult.emailed ? (
                <div className="flex items-start gap-2 rounded-xl bg-green-50 border border-green-100 px-4 py-3 text-sm text-green-800">
                  <FaCheckCircle className="mt-0.5 shrink-0" />
                  <span>{t("patients.setupLinkEmailed")}</span>
                </div>
              ) : (
                <div className="rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-800">
                  {inviteResult.link ? t("patients.setupLinkNotEmailed") : t("patients.setupLinkNotSent")}
                </div>
              )}
              {/* No link for an account already in use: it only goes to the owner's inbox. */}
              {inviteResult.link && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.setupLink")}</label>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={inviteResult.link}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-xs text-gray-700 bg-gray-50 focus:outline-none"
                  />
                  <Button variant="outline" size="sm" onClick={handleCopyInviteLink}>
                    {t("patients.copyLink")}
                  </Button>
                </div>
                <p className="mt-1 text-xs text-gray-500">{t("patients.setupLinkExpiry")}</p>
              </div>
              )}
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end">
              <Button className="bg-brand hover:bg-brand/90" onClick={() => setInviteResult(null)}>
                {t("common.close")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Patient Modal */}
      {showAddPatientModal && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4 animate-fade-in"
          onClick={(e) => { if (e.target === e.currentTarget && !addPatientSaving) setShowAddPatientModal(false); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl animate-scale-in">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">{t("patients.addNewPatient")}</h2>
              <button
                onClick={() => setShowAddPatientModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
                disabled={addPatientSaving}
              >
                <FaTimes className="text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto max-h-[65vh]">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.firstName")} *</label>
                  <input
                    type="text"
                    value={newPatient.firstName}
                    onChange={(e) => setNewPatient((f) => ({ ...f, firstName: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.lastName")} *</label>
                  <input
                    type="text"
                    value={newPatient.lastName}
                    onChange={(e) => setNewPatient((f) => ({ ...f, lastName: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.email")}</label>
                  <input
                    type="email"
                    value={newPatient.email}
                    onChange={(e) => setNewPatient((f) => ({ ...f, email: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.phone")}</label>
                  <input
                    type="tel"
                    value={newPatient.phone}
                    onChange={(e) => setNewPatient((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500 -mt-2">{t("patients.emailOrPhoneHint")}</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.dateOfBirth")}</label>
                  <input
                    type="date"
                    value={newPatient.dateOfBirth}
                    max={new Date().toISOString().split("T")[0]}
                    onChange={(e) => setNewPatient((f) => ({ ...f, dateOfBirth: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.gender")}</label>
                  <select
                    value={newPatient.gender}
                    onChange={(e) => setNewPatient((f) => ({ ...f, gender: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  >
                    <option value="">{t("patients.selectGender")}</option>
                    <option value="male">{t("patients.male")}</option>
                    <option value="female">{t("patients.female")}</option>
                    <option value="other">{t("patients.otherGender")}</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.address")}</label>
                <input
                  type="text"
                  value={newPatient.address}
                  onChange={(e) => setNewPatient((f) => ({ ...f, address: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.bloodType")}</label>
                  <select
                    value={newPatient.bloodType}
                    onChange={(e) => setNewPatient((f) => ({ ...f, bloodType: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  >
                    <option value="">{t("patients.unknown")}</option>
                    {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bt) => (
                      <option key={bt} value={bt}>{bt}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.insurance")}</label>
                  <input
                    type="text"
                    value={newPatient.insurance}
                    onChange={(e) => setNewPatient((f) => ({ ...f, insurance: e.target.value }))}
                    placeholder="e.g. AXA, BUPA, Self-pay"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.allergies")}</label>
                <input
                  type="text"
                  value={newPatient.allergies}
                  onChange={(e) => setNewPatient((f) => ({ ...f, allergies: e.target.value }))}
                  placeholder="Comma-separated, e.g. Penicillin, Latex"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.notesSection")}</label>
                <textarea
                  value={newPatient.notes}
                  onChange={(e) => setNewPatient((f) => ({ ...f, notes: e.target.value }))}
                  rows={3}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 resize-none"
                />
              </div>

              {/* ── Work ─────────────────────────────────────────────────── */}
              <FieldGroup title="Work">
                <div className="grid grid-cols-2 gap-4">
                  <TextField
                    label="Occupation"
                    value={newPatient.occupation}
                    onChange={(v) => setNewPatient((f) => ({ ...f, occupation: v }))}
                    placeholder="e.g. Teacher"
                  />
                  <TextField
                    label="Employer"
                    value={newPatient.employer}
                    onChange={(v) => setNewPatient((f) => ({ ...f, employer: v }))}
                  />
                </div>
                <TextField
                  label="Work phone"
                  type="tel"
                  value={newPatient.workPhone}
                  onChange={(v) => setNewPatient((f) => ({ ...f, workPhone: v }))}
                  placeholder="+961 1 000 000"
                />
              </FieldGroup>

              {/* ── Emergency contacts ───────────────────────────────────── */}
              <FieldGroup title="In an emergency, call">
                <div className="grid grid-cols-3 gap-3">
                  <TextField
                    label="Name"
                    value={newPatient.emergencyName}
                    onChange={(v) => setNewPatient((f) => ({ ...f, emergencyName: v }))}
                  />
                  <TextField
                    label="Phone"
                    type="tel"
                    value={newPatient.emergencyPhone}
                    onChange={(v) => setNewPatient((f) => ({ ...f, emergencyPhone: v }))}
                  />
                  <TextField
                    label="Relationship"
                    value={newPatient.emergencyRelationship}
                    onChange={(v) => setNewPatient((f) => ({ ...f, emergencyRelationship: v }))}
                    placeholder="e.g. Spouse"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <TextField
                    label="Second name"
                    value={newPatient.emergency2Name}
                    onChange={(v) => setNewPatient((f) => ({ ...f, emergency2Name: v }))}
                  />
                  <TextField
                    label="Phone"
                    type="tel"
                    value={newPatient.emergency2Phone}
                    onChange={(v) => setNewPatient((f) => ({ ...f, emergency2Phone: v }))}
                  />
                  <TextField
                    label="Relationship"
                    value={newPatient.emergency2Relationship}
                    onChange={(v) => setNewPatient((f) => ({ ...f, emergency2Relationship: v }))}
                    placeholder="e.g. Son"
                  />
                </div>
              </FieldGroup>

              {/* ── How they found us ─────────────────────────────────────── */}
              <FieldGroup title="How they found us">
                <PatientSourceFields
                  source={newPatient.source}
                  detail={newPatient.sourceDetail}
                  onSource={(source) => setNewPatient((f) => ({ ...f, source }))}
                  onDetail={(sourceDetail) => setNewPatient((f) => ({ ...f, sourceDetail }))}
                />
              </FieldGroup>

              {/* ── Identity ─────────────────────────────────────────────── */}
              <FieldGroup title="Identity">
                <div className="grid grid-cols-2 gap-4">
                  <TextField
                    label="National ID / civil record"
                    value={newPatient.nationalId}
                    onChange={(v) => setNewPatient((f) => ({ ...f, nationalId: v }))}
                  />
                  <TextField
                    label="Nationality"
                    value={newPatient.nationality}
                    onChange={(v) => setNewPatient((f) => ({ ...f, nationality: v }))}
                    placeholder="e.g. Lebanese"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Marital status</label>
                    <select
                      value={newPatient.maritalStatus}
                      onChange={(e) => setNewPatient((f) => ({ ...f, maritalStatus: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                    >
                      <option value="">Not recorded</option>
                      {MARITAL_STATUSES.map((m) => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Speaks</label>
                    <select
                      value={newPatient.preferredLanguage}
                      onChange={(e) => setNewPatient((f) => ({ ...f, preferredLanguage: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                    >
                      <option value="">Not recorded</option>
                      {PATIENT_LANGUAGES.map((l) => (
                        <option key={l.value} value={l.value}>{l.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <Switch
                      checked={!newPatient.whatsappOptOut}
                      onChange={(on) => setNewPatient((f) => ({ ...f, whatsappOptOut: !on }))}
                      label={t("patients.whatsappMessages")}
                      description={t("patients.whatsappMessagesHint")}
                    />
                    <div className="mt-3">
                      <Switch
                        checked={!newPatient.emailOptOut}
                        onChange={(on) => setNewPatient((f) => ({ ...f, emailOptOut: !on }))}
                        label={t("patients.emailReminders")}
                        description={t("patients.emailRemindersHint")}
                      />
                    </div>
                  </div>
                </div>
              </FieldGroup>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowAddPatientModal(false)} disabled={addPatientSaving}>
                {t("common.cancel")}
              </Button>
              <Button
                className="bg-brand hover:bg-brand/90"
                disabled={addPatientSaving}
                onClick={handleAddPatient}
              >
                {addPatientSaving ? (
                  <><span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />Saving...</>
                ) : t("patients.addPatient")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Patient Modal */}
      {showEditPatientModal && selectedPatient && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-scale-in">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Edit Patient</h2>
              <button
                onClick={() => setShowEditPatientModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <FaTimes className="text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto max-h-[65vh]">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={editPatientForm.phone}
                    onChange={(e) => setEditPatientForm((f) => ({ ...f, phone: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.dateOfBirth")}</label>
                  <input
                    type="date"
                    value={editPatientForm.dateOfBirth}
                    onChange={(e) => setEditPatientForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.bloodType")}</label>
                  <select
                    value={editPatientForm.bloodType}
                    onChange={(e) => setEditPatientForm((f) => ({ ...f, bloodType: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  >
                    <option value="">Unknown</option>
                    {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bt) => (
                      <option key={bt} value={bt}>{bt}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.insurance")}</label>
                  <input
                    type="text"
                    value={editPatientForm.insurance}
                    onChange={(e) => setEditPatientForm((f) => ({ ...f, insurance: e.target.value }))}
                    placeholder="e.g. AXA, BUPA, Self-pay"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.allergies")}</label>
                <input
                  type="text"
                  value={editPatientForm.allergies}
                  onChange={(e) => setEditPatientForm((f) => ({ ...f, allergies: e.target.value }))}
                  placeholder="Comma-separated, e.g. Penicillin, Latex"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t("patients.notesSection")}</label>
                <textarea
                  value={editPatientForm.notes}
                  onChange={(e) => setEditPatientForm((f) => ({ ...f, notes: e.target.value }))}
                  rows={3}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 resize-none"
                />
              </div>

              {/* ── Work ─────────────────────────────────────────────────── */}
              <FieldGroup title="Work">
                <div className="grid grid-cols-2 gap-4">
                  <TextField
                    label="Occupation"
                    value={editPatientForm.occupation}
                    onChange={(v) => setEditPatientForm((f) => ({ ...f, occupation: v }))}
                    placeholder="e.g. Teacher"
                  />
                  <TextField
                    label="Employer"
                    value={editPatientForm.employer}
                    onChange={(v) => setEditPatientForm((f) => ({ ...f, employer: v }))}
                  />
                </div>
                <TextField
                  label="Work phone"
                  type="tel"
                  value={editPatientForm.workPhone}
                  onChange={(v) => setEditPatientForm((f) => ({ ...f, workPhone: v }))}
                  placeholder="+961 1 000 000"
                />
              </FieldGroup>

              {/* ── Emergency contacts ───────────────────────────────────── */}
              <FieldGroup title="In an emergency, call">
                <div className="grid grid-cols-3 gap-3">
                  <TextField
                    label="Name"
                    value={editPatientForm.emergencyName}
                    onChange={(v) => setEditPatientForm((f) => ({ ...f, emergencyName: v }))}
                  />
                  <TextField
                    label="Phone"
                    type="tel"
                    value={editPatientForm.emergencyPhone}
                    onChange={(v) => setEditPatientForm((f) => ({ ...f, emergencyPhone: v }))}
                  />
                  <TextField
                    label="Relationship"
                    value={editPatientForm.emergencyRelationship}
                    onChange={(v) => setEditPatientForm((f) => ({ ...f, emergencyRelationship: v }))}
                    placeholder="e.g. Spouse"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <TextField
                    label="Second name"
                    value={editPatientForm.emergency2Name}
                    onChange={(v) => setEditPatientForm((f) => ({ ...f, emergency2Name: v }))}
                  />
                  <TextField
                    label="Phone"
                    type="tel"
                    value={editPatientForm.emergency2Phone}
                    onChange={(v) => setEditPatientForm((f) => ({ ...f, emergency2Phone: v }))}
                  />
                  <TextField
                    label="Relationship"
                    value={editPatientForm.emergency2Relationship}
                    onChange={(v) => setEditPatientForm((f) => ({ ...f, emergency2Relationship: v }))}
                    placeholder="e.g. Son"
                  />
                </div>
              </FieldGroup>

              {/* ── How they found us ─────────────────────────────────────── */}
              <FieldGroup title="How they found us">
                <PatientSourceFields
                  source={editPatientForm.source}
                  detail={editPatientForm.sourceDetail}
                  onSource={(source) => setEditPatientForm((f) => ({ ...f, source }))}
                  onDetail={(sourceDetail) => setEditPatientForm((f) => ({ ...f, sourceDetail }))}
                />
              </FieldGroup>

              {/* ── Identity ─────────────────────────────────────────────── */}
              <FieldGroup title="Identity">
                <div className="grid grid-cols-2 gap-4">
                  <TextField
                    label="National ID / civil record"
                    value={editPatientForm.nationalId}
                    onChange={(v) => setEditPatientForm((f) => ({ ...f, nationalId: v }))}
                  />
                  <TextField
                    label="Nationality"
                    value={editPatientForm.nationality}
                    onChange={(v) => setEditPatientForm((f) => ({ ...f, nationality: v }))}
                    placeholder="e.g. Lebanese"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Marital status</label>
                    <select
                      value={editPatientForm.maritalStatus}
                      onChange={(e) => setEditPatientForm((f) => ({ ...f, maritalStatus: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                    >
                      <option value="">Not recorded</option>
                      {MARITAL_STATUSES.map((m) => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Speaks</label>
                    <select
                      value={editPatientForm.preferredLanguage}
                      onChange={(e) => setEditPatientForm((f) => ({ ...f, preferredLanguage: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30"
                    >
                      <option value="">Not recorded</option>
                      {PATIENT_LANGUAGES.map((l) => (
                        <option key={l.value} value={l.value}>{l.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <Switch
                      checked={!editPatientForm.whatsappOptOut}
                      onChange={(on) => setEditPatientForm((f) => ({ ...f, whatsappOptOut: !on }))}
                      label={t("patients.whatsappMessages")}
                      description={t("patients.whatsappMessagesHint")}
                    />
                    <div className="mt-3">
                      <Switch
                        checked={!editPatientForm.emailOptOut}
                        onChange={(on) => setEditPatientForm((f) => ({ ...f, emailOptOut: !on }))}
                        label={t("patients.emailReminders")}
                        description={t("patients.emailRemindersHint")}
                      />
                    </div>
                  </div>
                </div>
              </FieldGroup>
            </div>
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setShowEditPatientModal(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                className="bg-brand hover:bg-brand/90"
                disabled={editPatientSaving}
                onClick={handleEditPatientSave}
              >
                {editPatientSaving ? (
                  <><span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />Saving...</>
                ) : t("common.save")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[70] p-4 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col animate-scale-in">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <p className="font-semibold text-gray-900 truncate">{previewDoc.file_name || "Document"}</p>
              <div className="flex items-center gap-2 ml-4 shrink-0">
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-brand border border-brand/30 rounded-lg hover:bg-blue-50 transition-colors"
                >
                  <FaDownload className="text-xs" /> Download
                </a>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <FaTimes className="text-gray-500" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-2 bg-gray-100">
              {/\.(png|jpe?g|gif|webp|svg)$/i.test(previewDoc.file_name || "") ? (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.file_name || "document"}
                  className="max-w-full max-h-[75vh] mx-auto rounded-lg object-contain"
                />
              ) : (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.file_name || "document"}
                  className="w-full rounded-lg bg-white"
                  style={{ height: "75vh" }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      <Drawer
        isOpen={!!quickViewPatient}
        onClose={() => setQuickViewPatient(null)}
        title={quickViewPatient?.name ?? "Patient"}
        description="Quick view"
        footer={
          quickViewPatient && (
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setQuickViewPatient(null)}
              >
                {t("common.close")}
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  const patient = quickViewPatient;
                  setQuickViewPatient(null);
                  if (patient) openPatientDetails(patient);
                }}
              >
                Open full record
              </Button>
            </div>
          )
        }
      >
        {quickViewPatient && (
          <div className="space-y-5">
            <div className="flex items-center gap-3.5">
              <Avatar name={quickViewPatient.name} size="lg" src={quickViewPatient.photoUrl} />
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink-900">{quickViewPatient.name}</p>
                <span className={statusBadgeClass(quickViewPatient.status === "active")}>
                  <span className={cn("h-1.5 w-1.5 rounded-full", quickViewPatient.status === "active" ? "bg-emerald-500" : "bg-gray-400")} />
                  {quickViewPatient.status === "active" ? t("patients.active") : t("patients.inactive")}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {quickViewPatient.phone && (
                <p className="flex items-center gap-2 text-sm text-ink-700">
                  <FaPhone className="shrink-0 text-xs text-ink-300" />
                  <span dir="ltr">{quickViewPatient.phone}</span>
                </p>
              )}
              {quickViewPatient.email && (
                <p className="flex items-center gap-2 text-sm text-ink-700">
                  <FaEnvelope className="shrink-0 text-xs text-ink-300" />
                  <span className="truncate">{quickViewPatient.email}</span>
                </p>
              )}
              {quickViewPatient.insurance && (
                <p className="flex items-center gap-2 text-sm text-ink-700">
                  <FaIdCard className="shrink-0 text-xs text-ink-300" />
                  {quickViewPatient.insurance}
                </p>
              )}
              {quickViewPatient.allergies.length > 0 && (
                <p className="flex items-start gap-2 text-sm text-ink-700">
                  <FaAllergies className="mt-0.5 shrink-0 text-xs text-ink-300" />
                  {quickViewPatient.allergies.join(", ")}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-ink-50 px-3 py-2">
                <p className="text-[11px] uppercase tracking-wide text-ink-400">{t("patients.lastVisit")}</p>
                <p className={cn("text-sm font-semibold", quickViewPatient.lastVisit ? "text-ink-900" : "text-ink-400")}>
                  {quickViewPatient.lastVisit ? formatDate(quickViewPatient.lastVisit) : t("patients.noVisitsYet")}
                </p>
              </div>
              <div className="rounded-xl bg-ink-50 px-3 py-2">
                <p className="text-[11px] uppercase tracking-wide text-ink-400">{t("patients.totalVisits")}</p>
                <p className="text-sm font-semibold text-ink-900 tabular-nums">{quickViewPatient.totalVisits}</p>
              </div>
            </div>

            {quickViewPatient.notes && (
              <div>
                <p className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-ink-400">
                  <FaNotesMedical className="text-ink-300" /> {t("common.notes")}
                </p>
                <p className="whitespace-pre-wrap text-sm text-ink-600">{quickViewPatient.notes}</p>
              </div>
            )}
          </div>
        )}
      </Drawer>

      <BulkActionBar
        count={selectedIds.size}
        onClear={() => setSelectedIds(new Set())}
        itemLabel="patient"
        actions={[
          { key: "export", label: "Export", icon: <FaDownload className="h-3 w-3" />, onClick: bulkExport.exportExcel },
          { key: "delete", label: "Delete", icon: <FaTrash className="h-3 w-3" />, onClick: handleBulkDeletePatients, tone: "danger" },
        ]}
      />
    </div>
  );
}
