"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { FaChevronRight } from "react-icons/fa";
import { useTranslation } from "@/lib/i18n";
import { apiFetch } from "@/lib/api/client";
import { formatDateBeirut, formatTimeBeirut } from "@/lib/utils";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import ChangePasswordModal from "@/components/ui/ChangePasswordModal";
import { SwitchClinicModal, useOtherClinics } from "@/components/ui/SwitchClinicModal";
import { useSignOut } from "@/lib/auth/useSignOut";
import { PatientHeader } from "@/components/patient-portal/PatientHeader";

type Appointment = { id: number; date: string; time: string; doctor: string; type: string; status: string };

/** How an appointment's state reads to the patient, and its status colour. */
const STATUS_TONE: Record<string, BadgeTone> = {
  scheduled: "honey",
  confirmed: "leaf",
  completed: "neutral",
  no_show: "brick",
  cancelled: "neutral",
  postponed: "neutral",
};

export default function PatientDashboard() {
  const { t } = useTranslation();
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([]);
  const [recentVisits, setRecentVisits] = useState<Appointment[]>([]);
  const [firstName, setFirstName] = useState("");
  const [dbUserId, setDbUserId] = useState<number>(0);
  const [showChangePassword, setShowChangePassword] = useState(false);
  /** A patient of several clinics (one email, one password) can open the others. */
  const otherClinics = useOtherClinics();
  const [showSwitch, setShowSwitch] = useState(false);
  const [isOAuth, setIsOAuth] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Resolve current user from backend JWT
        const meRes = await apiFetch(`/api/auth/me`);
        const dbUser = meRes.ok ? await meRes.json() : null;
        if (!dbUser) return;

        setFirstName(dbUser.first_name || "");
        setDbUserId(Number(dbUser.id));
        setIsOAuth(!!dbUser.is_oauth);

        const [upcomingRes, historyRes] = await Promise.all([
          apiFetch(`/api/patient/appointments/upcoming?user_id=${dbUser.id}`),
          apiFetch(`/api/patient/appointments/history?user_id=${dbUser.id}&limit=3`),
        ]);
        const upcomingData = await upcomingRes.json();
        const historyData = await historyRes.json();

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const mapAppt = (a: any): Appointment => ({
          id: a.id,
          date: formatDateBeirut(a.appointment_date),
          time: a.start_time ? formatTimeBeirut(a.start_time) : "",
          // The name only: "Dr." is added when shown, in the page's language.
          doctor: a.users_appointments_doctor_idTousers
            ? `${a.users_appointments_doctor_idTousers.first_name} ${a.users_appointments_doctor_idTousers.last_name}`
            : "",
          type: a.reason || "",
          status: a.status,
        });

        setUpcomingAppointments((upcomingData.data || []).map(mapAppt));
        setRecentVisits((historyData.data || []).map(mapAppt));
      } catch (e) {
        console.error("Failed to fetch patient data", e);
      }
    };
    fetchData();
  }, []);

  const handleLogout = useSignOut();

  const destinations = [
    { title: t("patientPortal.dashboard.book"), description: t("patientPortal.dashboard.bookDesc"), href: "/book-appointment" },
    { title: t("patientPortal.dashboard.records"), description: t("patientPortal.dashboard.recordsDesc"), href: "/medical-records" },
    { title: t("patientPortal.dashboard.invoices"), description: t("patientPortal.dashboard.invoicesDesc"), href: "/patient-dashboard/billing" },
  ];

  const statusLabel = (status: string) => {
    const key = `patientPortal.status.${status}`;
    const text = t(key);
    return text === key ? status : text;
  };

  const visitRow = (appt: Appointment, withTime: boolean) => (
    <li key={appt.id} className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink-900">{appt.type || t("patientPortal.dashboard.visit")}</p>
        <p className="text-[13px] tabular-nums text-ink-500">
          {[
            appt.doctor && t("uiPatientPages.doctorName").replace("{name}", appt.doctor),
            withTime ? `${appt.date} ${appt.time}`.trim() : appt.date,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
      <Badge tone={STATUS_TONE[appt.status] ?? "neutral"}>{statusLabel(appt.status)}</Badge>
    </li>
  );

  return (
    <div className="min-h-screen bg-background">
      <PatientHeader back={false}>
        {otherClinics && (
          <button
            type="button"
            onClick={() => setShowSwitch(true)}
            className="inline-flex h-9 items-center rounded-md px-2.5 text-sm font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-900"
          >
            {t("auth.switchClinic")}
          </button>
        )}
        {!isOAuth && (
          <button
            type="button"
            onClick={() => setShowChangePassword(true)}
            className="hidden h-9 items-center rounded-md px-2.5 text-sm font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-900 sm:inline-flex"
          >
            {t("patientPortal.changePassword")}
          </button>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex h-9 items-center rounded-md px-2.5 text-sm font-medium text-ink-600 hover:bg-ink-50 hover:text-ink-900"
        >
          {t("patientPortal.signOut")}
        </button>
      </PatientHeader>

      <main className="mx-auto max-w-5xl space-y-10 px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold text-ink-900">
          {firstName ? t("patientPortal.dashboard.welcomeName").replace("{name}", firstName) : t("patientPortal.dashboard.welcome")}
        </h1>

        <nav className="divide-y divide-ink-200 rounded-lg border border-ink-200 bg-card">
          {destinations.map((d) => (
            <Link key={d.href} href={d.href} className="group flex items-center gap-4 px-4 py-3.5 hover:bg-ink-50">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-ink-900">{d.title}</span>
                <span className="block text-[13px] text-ink-500">{d.description}</span>
              </span>
              <FaChevronRight className="shrink-0 text-xs text-ink-400 rtl:rotate-180" aria-hidden />
            </Link>
          ))}
        </nav>

        <div className="grid gap-10 lg:grid-cols-2">
          <section>
            <div className="flex items-center justify-between gap-3 border-b border-ink-200 pb-2">
              <h2 className="text-[15px] font-semibold text-ink-900">{t("patientPortal.dashboard.upcoming")}</h2>
              <Link href="/book-appointment" className="text-sm font-medium text-brand-700 hover:underline">
                {t("patientPortal.dashboard.bookShort")}
              </Link>
            </div>
            {upcomingAppointments.length === 0 ? (
              <p className="py-4 text-sm text-ink-500">{t("patientPortal.dashboard.noUpcoming")}</p>
            ) : (
              <ul className="divide-y divide-ink-100">{upcomingAppointments.map((a) => visitRow(a, true))}</ul>
            )}
          </section>

          <section>
            <div className="flex items-center justify-between gap-3 border-b border-ink-200 pb-2">
              <h2 className="text-[15px] font-semibold text-ink-900">{t("patientPortal.dashboard.recent")}</h2>
              <Link href="/medical-records" className="text-sm font-medium text-brand-700 hover:underline">
                {t("patientPortal.viewAll")}
              </Link>
            </div>
            {recentVisits.length === 0 ? (
              <p className="py-4 text-sm text-ink-500">{t("patientPortal.dashboard.noRecent")}</p>
            ) : (
              <ul className="divide-y divide-ink-100">{recentVisits.map((v) => visitRow(v, false))}</ul>
            )}
          </section>
        </div>

        {!isOAuth && (
          <p className="sm:hidden">
            <button type="button" onClick={() => setShowChangePassword(true)} className="text-sm font-medium text-brand-700 hover:underline">
              {t("patientPortal.changePassword")}
            </button>
          </p>
        )}
      </main>

      {showChangePassword && <ChangePasswordModal userId={dbUserId} onClose={() => setShowChangePassword(false)} />}
      {showSwitch && otherClinics && (
        <SwitchClinicModal email={otherClinics.email} accounts={otherClinics.accounts} onClose={() => setShowSwitch(false)} />
      )}
    </div>
  );
}
