"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FaChevronDown, FaTimes } from "react-icons/fa";
import { apiFetch } from "@/lib/api/client";
import { ensureSession } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/SearchInput";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { PatientHeader } from "@/components/patient-portal/PatientHeader";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Visit = {
  id: number;
  date: string;
  type: string;
  /** The dentist's name; "Dr." is added when shown (drName). */
  doctor: string;
  notes: string;
  treatments: string[];
  cost: string;
  _source?: string;
};

type PatientDocument = {
  id: number;
  name: string;
  date: string;
  type: string;
  size: string;
  url?: string;
};

/** The patient's own record: who they are medically, their visits and their documents. */
export default function MedicalRecords() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const w = (key: string) => t(`patientPortal.records.${key}`);
  const locale = language === "ar" ? "ar-LB" : language === "fr" ? "fr-FR" : "en-US";
  /** A date as the patient reads it, or a dash when there is none (never "Invalid Date"). */
  const dateText = (iso: string, opts: Intl.DateTimeFormatOptions = { year: "numeric", month: "long", day: "numeric" }) => {
    const d = iso ? new Date(iso) : null;
    return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString(locale, opts) : "—";
  };
  const drName = (name: string) => (name ? t("uiPatientPages.doctorName").replace("{name}", name) : "");
  const docType = (type: string) => {
    const key = `patientPortal.records.docTypes.${type}`;
    const text = t(key);
    return text === key ? type : text;
  };

  const [patientInfo, setPatientInfo] = useState({
    name: "",
    dateOfBirth: "",
    bloodType: "",
    allergies: [] as string[],
    conditions: [] as string[],
    medications: [] as string[],
    lastVisit: "",
    nextAppointment: "",
  });
  const [visitHistory, setVisitHistory] = useState<Visit[]>([]);
  const [documents, setDocuments] = useState<PatientDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      const session = await ensureSession();
      if (session?.role !== "patient") {
        router.push("/login");
        return;
      }
      try {
        // A new tab's ensureSession already asked /auth/me; ask only once.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let me: any = session.me;
        if (!me) {
          const meRes = await apiFetch(`/api/auth/me`);
          if (!meRes.ok) {
            router.push("/login");
            return;
          }
          me = await meRes.json();
        }
        if (!me) {
          router.push("/login");
          return;
        }

        setPatientInfo((prev) => ({
          ...prev,
          name: `${me.first_name || ""} ${me.last_name || ""}`.trim(),
          dateOfBirth: me.date_of_birth || "",
          allergies: me.allergies ? me.allergies.split(",").map((s: string) => s.trim()).filter(Boolean) : [],
          medications: me.current_medications ? me.current_medications.split(",").map((s: string) => s.trim()).filter(Boolean) : [],
        }));

        const [recordsRes, profileRes, historyRes, invoicesRes] = await Promise.all([
          apiFetch(`/api/patient/patient-records?user_id=${me.id}&limit=50`),
          apiFetch(`/api/patients/by-user/${me.id}`),
          apiFetch(`/api/patient/appointments/history?user_id=${me.id}&limit=50`),
          apiFetch(`/api/patient/billing/invoices?user_id=${me.id}&limit=100`),
        ]);

        // Match invoice to a visit only when date + procedure name + patient
        // all match exactly. Since invoices are already scoped to this patient
        // (fetched by user_id), patient is implicitly matched.
        const invoicesData = invoicesRes.ok ? await invoicesRes.json() : { data: [] };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const allInvoices: any[] = invoicesData.data || [];

        const costFor = (dateStr: string, visitType: string) => {
          const d = (dateStr || "").split("T")[0];
          const type = visitType.toLowerCase().trim();
          const matched = allInvoices.filter((inv) => {
            const sameDate = (inv.procedure_date || "").split("T")[0] === d;
            const sameProc = (inv.line_items || []).some(
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              (li: any) => li.procedure_name.toLowerCase().trim() === type,
            );
            return sameDate && sameProc;
          });
          if (matched.length === 1) return `$${Number(matched[0].total_amount).toFixed(2)}`;
          return "—";
        };

        // Build visit history from patient records first
        const recordsData = recordsRes.ok ? await recordsRes.json() : { data: [] };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const fromRecords: Visit[] = (recordsData.data || []).map((r: any) => ({
          id: Number(r.id),
          date: r.treatment_date || r.created_at,
          type: r.title || r.record_type || "",
          doctor: r.users ? `${r.users.first_name} ${r.users.last_name}` : "",
          notes: r.description || "",
          treatments: r.title ? [r.title] : [],
          cost: costFor(r.treatment_date || r.created_at, r.title || r.record_type || ""),
          _source: "record",
        }));

        // Supplement with completed appointments if no records exist
        const historyData = historyRes.ok ? await historyRes.json() : { data: [] };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const fromAppointments: Visit[] = (historyData.data || []).map((a: any) => ({
          id: Number(a.id) + 1000000, // avoid id collision with records
          date: a.appointment_date || a.created_at,
          type: a.reason || "",
          doctor: a.users_appointments_doctor_idTousers
            ? `${a.users_appointments_doctor_idTousers.first_name} ${a.users_appointments_doctor_idTousers.last_name}`
            : "",
          notes: a.notes || "",
          treatments: a.reason ? [a.reason] : [],
          cost: costFor(a.appointment_date || a.created_at, a.reason || ""),
          _source: "appointment",
        }));

        const mapped = fromRecords.length > 0 ? fromRecords : fromAppointments;

        if (mapped.length > 0) {
          setPatientInfo((prev) => ({
            ...prev,
            lastVisit: mapped[0].date,
          }));
        }

        setVisitHistory(mapped);

        if (profileRes.ok) {
          const profile = await profileRes.json();
          setPatientInfo((prev) => ({
            ...prev,
            bloodType: profile.blood_type || prev.bloodType,
            conditions: profile.medical_notes
              ? profile.medical_notes.split(",").map((s: string) => s.trim()).filter(Boolean)
              : prev.conditions,
            allergies: profile.allergies
              ? profile.allergies.split(",").map((s: string) => s.trim()).filter(Boolean)
              : prev.allergies,
            medications: profile.current_medications
              ? profile.current_medications.split(",").map((s: string) => s.trim()).filter(Boolean)
              : prev.medications,
          }));
          const docsRes = await apiFetch(`/api/patient-documents?patient_id=${profile.id}&limit=50`);
          if (docsRes.ok) {
            const docsData = await docsRes.json();
            setDocuments(
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              (docsData.data || []).map((d: any) => ({
                id: Number(d.id),
                name: d.file_name,
                date: d.uploaded_at,
                type: d.document_type,
                url: d.url,
                size: "",
              })),
            );
          }
        }
      } catch (e) {
        console.error("Failed to fetch medical records", e);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [expandedVisit, setExpandedVisit] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"history" | "documents">("history");
  const [previewDoc, setPreviewDoc] = useState<{ name: string; url: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");

  const uniqueTypes = Array.from(new Set(visitHistory.map((v) => v.type).filter(Boolean)));

  const filteredVisits = visitHistory.filter((visit) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = visit.type.toLowerCase().includes(q) || visit.doctor.toLowerCase().includes(q) || visit.notes.toLowerCase().includes(q);
    const matchesType = filterType === "all" || visit.type === filterType;
    return matchesSearch && matchesType;
  });

  const listOrNone = (items: string[]) => items.join(", ") || w("none");

  const handleDownloadReport = (visit: Visit) => {
    const lines = [
      w("report.title"),
      "==========================================",
      "",
      `${w("report.patient")}: ${patientInfo.name}`,
      `${w("bloodType")}: ${patientInfo.bloodType || "—"}`,
      `${w("allergies")}: ${listOrNone(patientInfo.allergies)}`,
      `${w("medications")}: ${listOrNone(patientInfo.medications)}`,
      "",
      "------------------------------------------",
      "",
      `${w("report.date")}: ${dateText(visit.date)}`,
      `${w("report.visit")}: ${visit.type}`,
      `${w("report.doctor")}: ${drName(visit.doctor)}`,
      `${w("cost")}: ${visit.cost}`,
      "",
      `${w("notes")}:`,
      visit.notes || `(${w("none")})`,
      "",
      `${w("treatments")}:`,
      ...(visit.treatments.length ? visit.treatments.map((tr) => `  - ${tr}`) : [`  (${w("none")})`]),
      "",
      "==========================================",
      `${w("report.generated")}: ${new Date().toLocaleString(locale)}`,
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `visit-report-${(visit.date || "").split("T")[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background">
      <PatientHeader />

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-semibold text-ink-900">{w("title")}</h1>
          <p className="mt-1 text-sm text-ink-500">{w("subtitle")}</p>
        </div>

        {loading ? (
          <LoadingSpinner label={t("common.loading")} />
        ) : (
          <>
            {/* The medical facts, read as a plain list. */}
            <section>
              <h2 className="border-b border-ink-200 pb-2 text-[15px] font-semibold text-ink-900">{patientInfo.name}</h2>
              <dl className="grid gap-x-8 gap-y-3 pt-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-[13px] text-ink-500">{w("dob")}</dt>
                  <dd className="mt-0.5 tabular-nums text-ink-900">{dateText(patientInfo.dateOfBirth)}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-500">{w("bloodType")}</dt>
                  <dd className="mt-0.5 text-ink-900">{patientInfo.bloodType || "—"}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-500">{w("lastVisit")}</dt>
                  <dd className="mt-0.5 tabular-nums text-ink-900">{dateText(patientInfo.lastVisit)}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-500">{w("allergies")}</dt>
                  <dd className={cn("mt-0.5", patientInfo.allergies.length ? "font-medium text-brick-700" : "text-ink-900")}>
                    {listOrNone(patientInfo.allergies)}
                  </dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-500">{w("medications")}</dt>
                  <dd className="mt-0.5 text-ink-900">{listOrNone(patientInfo.medications)}</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-ink-500">{w("conditions")}</dt>
                  <dd className="mt-0.5 text-ink-900">{listOrNone(patientInfo.conditions)}</dd>
                </div>
              </dl>
            </section>

            <section className="space-y-4">
              <Tabs
                label={w("title")}
                variant="underline"
                value={activeTab}
                onChange={setActiveTab}
                items={[
                  { id: "history", label: w("tabVisits") },
                  { id: "documents", label: w("tabDocuments") },
                ]}
              />

              {activeTab === "history" && (
                <div role="tabpanel" id="panel-history" aria-labelledby="tab-history" className="space-y-4">
                  {visitHistory.length === 0 ? (
                    <p className="text-sm text-ink-500">{w("noVisits")}</p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <SearchInput value={searchQuery} onChange={setSearchQuery} placeholder={w("search")} className="min-w-0 flex-1" />
                        {uniqueTypes.length > 1 && (
                          <select
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                            aria-label={w("filterType")}
                            className="h-11 rounded-lg border border-ink-200 bg-card px-3 text-sm text-ink-700"
                          >
                            <option value="all">{w("allTypes")}</option>
                            {uniqueTypes.map((type) => (
                              <option key={type} value={type}>
                                {type}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      {filteredVisits.length === 0 ? (
                        <p className="text-sm text-ink-500">{w("noMatch")}</p>
                      ) : (
                        <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-card">
                          {filteredVisits.map((visit) => {
                            const open = expandedVisit === visit.id;
                            return (
                              <li key={visit.id}>
                                <button
                                  type="button"
                                  onClick={() => setExpandedVisit(open ? null : visit.id)}
                                  aria-expanded={open}
                                  className="flex w-full items-center gap-3 px-4 py-3.5 text-start hover:bg-ink-50"
                                >
                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-medium text-ink-900">{visit.type || "—"}</span>
                                    <span className="block text-[13px] tabular-nums text-ink-500">
                                      {[dateText(visit.date), drName(visit.doctor)].filter(Boolean).join(" · ")}
                                    </span>
                                  </span>
                                  <span className="hidden text-sm tabular-nums text-ink-700 sm:block">{visit.cost}</span>
                                  <FaChevronDown className={cn("shrink-0 text-xs text-ink-400", open && "rotate-180")} aria-hidden />
                                </button>

                                {open && (
                                  <div className="space-y-4 border-t border-ink-100 px-4 py-4">
                                    <div className="grid gap-4 md:grid-cols-2">
                                      <div>
                                        <h3 className="mb-1 text-[13px] font-medium text-ink-500">{w("notes")}</h3>
                                        <p className="text-sm leading-relaxed text-ink-800">{visit.notes || "—"}</p>
                                      </div>
                                      <div>
                                        <h3 className="mb-1 text-[13px] font-medium text-ink-500">{w("treatments")}</h3>
                                        <p className="text-sm text-ink-800">{visit.treatments.join(", ") || "—"}</p>
                                      </div>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 pt-3">
                                      <span className="text-sm text-ink-500">
                                        {w("cost")}: <span className="font-medium tabular-nums text-ink-900">{visit.cost}</span>
                                      </span>
                                      <Button variant="outline" size="sm" onClick={() => handleDownloadReport(visit)}>
                                        {w("downloadReport")}
                                      </Button>
                                    </div>
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </>
                  )}
                </div>
              )}

              {activeTab === "documents" && (
                <div role="tabpanel" id="panel-documents" aria-labelledby="tab-documents">
                  {documents.length === 0 ? (
                    <p className="text-sm text-ink-500">{w("noDocuments")}</p>
                  ) : (
                    <ul className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-card">
                      {documents.map((doc) => (
                        <li key={doc.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink-900">{doc.name}</p>
                            <p className="text-[13px] tabular-nums text-ink-500">
                              {dateText(doc.date, { year: "numeric", month: "short", day: "numeric" })} · {docType(doc.type)}
                            </p>
                          </div>
                          {doc.url && (
                            <div className="flex shrink-0 gap-2">
                              <Button variant="outline" size="sm" onClick={() => setPreviewDoc({ name: doc.name, url: doc.url! })}>
                                {w("view")}
                              </Button>
                              <a
                                href={doc.url}
                                download={doc.name}
                                className="inline-flex h-8 items-center rounded-lg px-3 text-xs font-medium text-ink-700 hover:bg-ink-100 hover:text-ink-900"
                              >
                                {w("download")}
                              </a>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Document preview: an overlay, the one place a shadow belongs. */}
      {previewDoc && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink-950/60 p-4" role="dialog" aria-modal="true" aria-label={previewDoc.name}>
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-lg bg-card shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-ink-200 px-4 py-3">
              <p className="truncate text-sm font-medium text-ink-900">{previewDoc.name}</p>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center rounded-lg border border-ink-200 px-3 text-xs font-medium text-ink-800 hover:bg-ink-50"
                >
                  {w("download")}
                </a>
                <button type="button" onClick={() => setPreviewDoc(null)} className="rounded-md p-2 text-ink-500 hover:bg-ink-100" aria-label={w("close")}>
                  <FaTimes aria-hidden />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-ink-50 p-2">
              {/\.(png|jpe?g|gif|webp|svg)$/i.test(previewDoc.name) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewDoc.url} alt={previewDoc.name} className="mx-auto max-h-[75vh] max-w-full rounded-md object-contain" />
              ) : (
                <iframe src={previewDoc.url} title={previewDoc.name} className="w-full rounded-md bg-card" style={{ height: "75vh" }} />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
