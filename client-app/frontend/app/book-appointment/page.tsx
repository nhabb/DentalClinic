"use client";

import { apiFetch } from "@/lib/api/client";
import { ensureSession } from "@/lib/auth/session";
import { toast } from "sonner";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FaCheck } from "react-icons/fa";
import { Avatar } from "@/components/ui/Avatar";
import { Button, buttonVariants } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner";
import { PatientHeader } from "@/components/patient-portal/PatientHeader";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type ServiceType = "checkup" | "procedure" | null;

interface TimeSlot {
  /** The time as the patient reads it, in the page's language. */
  time: string;
  /** The slot's start as the API gave it, to find the slot again when booking. */
  start: string;
  available: boolean;
}

interface Doctor {
  id: number;
  /** First and last name; shown as "Dr. …" in the page's language (drName). */
  name: string;
  available: boolean;
}

interface Procedure {
  id: string;
  /** Sent to the clinic as the appointment's reason, in the words the staff read. */
  name: string;
  minutes: number;
}

const procedures: Procedure[] = [
  { id: "cleaning", name: "Teeth Cleaning", minutes: 60 },
  { id: "whitening", name: "Teeth Whitening", minutes: 60 },
  { id: "filling", name: "Cavity Filling", minutes: 60 },
  { id: "extraction", name: "Extraction", minutes: 45 },
  { id: "rootcanal", name: "Root Canal", minutes: 90 },
  { id: "crown", name: "Crown Fitting", minutes: 90 },
];

const CHECKUP_MINUTES = 30;
const STEPS = ["doctor", "service", "date", "time"] as const;

/** A booking request in four steps: dentist, what for, day, time. The clinic confirms it. */
export default function BookAppointment() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const w = (key: string) => t(`patientPortal.booking.${key}`);
  const locale = language === "ar" ? "ar-LB" : language === "fr" ? "fr-FR" : "en-US";
  const minutes = (n: number) => w("minutes").replace("{n}", String(n));
  const longDate = (d: Date) => d.toLocaleDateString(locale, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const drName = (name: string) => t("uiPatientPages.doctorName").replace("{name}", name);

  const [step, setStep] = useState(1);
  const [selectedDoctor, setSelectedDoctor] = useState<number | null>(null);
  const [serviceType, setServiceType] = useState<ServiceType>(null);
  const [selectedProcedure, setSelectedProcedure] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  // API state
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [availableDates, setAvailableDates] = useState<Set<string>>(new Set());
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingDates, setLoadingDates] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalSteps = STEPS.length;

  // Auth guard — empty deps so it only runs on mount, not on tab refocus.
  useEffect(() => {
    ensureSession().then((session) => {
      if (!session) router.push("/login");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch doctors on mount
  useEffect(() => {
    fetchDoctors();
  }, []);

  // Fetch available time slots when date changes (filtered by doctor)
  useEffect(() => {
    if (selectedDate && selectedDoctor) {
      fetchAvailableSlots(selectedDate, selectedDoctor);
    }
  }, [selectedDate, selectedDoctor]);

  // Fetch all available dates for the selected doctor when entering step 3
  useEffect(() => {
    if (step === 3 && selectedDoctor) {
      fetchAvailableDates(selectedDoctor);
    }
  }, [step, selectedDoctor]);

  const fetchDoctors = async () => {
    setLoadingDoctors(true);
    try {
      const res = await apiFetch(`/api/users/doctors`);
      const json = await res.json();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const users: any[] = Array.isArray(json) ? json : (json.data ?? []);
      const mapped = users
        .filter((u) => u.role === "admin" || u.role === "doctor")
        .map((u) => ({
          id: Number(u.id),
          name: `${u.first_name} ${u.last_name}`,
          available: u.is_active,
        }));
      setDoctors(mapped);
    } catch (e) {
      console.error("Failed to fetch doctors", e);
    } finally {
      setLoadingDoctors(false);
    }
  };

  const fetchAvailableDates = async (doctorId: number) => {
    setLoadingDates(true);
    try {
      const params = new URLSearchParams({
        doctor_id: String(doctorId),
        limit: "500",
      });
      const res = await apiFetch(`/api/patient/available-slots?${params}`);
      const data = await res.json();
      const dates = new Set<string>(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (data.data || []).map((s: any) => (s.slot_date || s.start_time || "").slice(0, 10)),
      );
      setAvailableDates(dates);
    } catch {
      setAvailableDates(new Set());
    } finally {
      setLoadingDates(false);
    }
  };

  const fetchAvailableSlots = async (date: Date, doctorId: number) => {
    setLoadingSlots(true);
    try {
      const pad = (n: number) => String(n).padStart(2, "0");
      const dateStr = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
      const params = new URLSearchParams({
        doctor_id: String(doctorId),
        date: dateStr,
        limit: "100",
      });
      const res = await apiFetch(`/api/patient/available-slots?${params}`);
      const data = await res.json();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const slots = (data.data || []).map((s: any) => ({
        time: new Date(s.start_time).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }),
        start: s.start_time,
        available: true,
      }));
      setTimeSlots(slots);
    } catch {
      setTimeSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleBookAppointment = async () => {
    if (!selectedDate || !selectedTime || !selectedDoctor) return;

    setSubmitting(true);
    setError(null);
    try {
      // Resolve current user via backend JWT
      const meRes = await apiFetch(`/api/auth/me`);
      if (!meRes.ok) throw new Error(w("errors.account"));
      const dbUser = await meRes.json();

      // Resolve patient profile ID
      const profileRes = await apiFetch(`/api/patients/by-user/${dbUser.id}`);
      if (!profileRes.ok) {
        throw new Error(w("errors.profile"));
      }
      const profile = await profileRes.json();

      const pad2 = (n: number) => String(n).padStart(2, "0");
      const dateStr = `${selectedDate.getFullYear()}-${pad2(selectedDate.getMonth() + 1)}-${pad2(selectedDate.getDate())}`;

      const slotsRes = await apiFetch(`/api/patient/available-slots?doctor_id=${selectedDoctor}&date=${dateStr}&limit=100`);
      const slotsData = await slotsRes.json();

      // Found by its start, not by the time as shown: that follows the page's language.
      const chosenStart = timeSlots.find((s) => s.time === selectedTime)?.start;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const slot = (slotsData.data || []).find((s: any) => s.start_time === chosenStart);

      if (!slot) {
        throw new Error(w("errors.slotTaken"));
      }

      const res = await apiFetch(`/api/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: Number(profile.id),
          slot_id: Number(slot.id),
          reason: getSelectedProcedureInfo()?.name ?? (serviceType === "checkup" ? "Regular Checkup" : "Checkup"),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(Array.isArray(err.message) ? err.message.join(", ") : err.message || w("errors.failed"));
      }
      toast.success(w("success"));
      setBookingSuccess(true);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (e: any) {
      setError(e.message || w("errors.failed"));
      toast.error(e.message || w("errors.failed"));
    } finally {
      setSubmitting(false);
    }
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return selectedDoctor !== null;
      case 2:
        return serviceType !== null && (serviceType === "checkup" || selectedProcedure !== null);
      case 3:
        return selectedDate !== undefined;
      case 4:
        return selectedTime !== null;
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (step < totalSteps && canProceed()) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const getSelectedDoctorInfo = () => doctors.find((d) => d.id === selectedDoctor);
  const getSelectedProcedureInfo = () => procedures.find((p) => p.id === selectedProcedure);
  const selectedDoctorInfo = getSelectedDoctorInfo();
  const doctorName = selectedDoctorInfo ? drName(selectedDoctorInfo.name) : "";
  const serviceName = serviceType === "checkup" ? w("checkup") : selectedProcedure ? w(`procedures.${selectedProcedure}`) : "";
  const serviceMinutes = serviceType === "checkup" ? CHECKUP_MINUTES : getSelectedProcedureInfo()?.minutes;

  /** A choice in a list: a bordered row, the brand edge when chosen. */
  const optionClass = (selected: boolean, disabled = false) =>
    cn(
      "w-full rounded-lg border px-4 py-3 text-start transition-colors",
      disabled
        ? "cursor-not-allowed border-ink-200 bg-ink-50 opacity-60"
        : selected
          ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500"
          : "border-ink-200 bg-card hover:border-ink-300",
    );

  const resetBooking = () => {
    setStep(1);
    setSelectedDoctor(null);
    setServiceType(null);
    setSelectedProcedure(null);
    setSelectedDate(undefined);
    setSelectedTime(null);
    setBookingSuccess(false);
    setTimeSlots([]);
  };

  return (
    <div className="min-h-screen bg-background">
      <PatientHeader />

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold text-ink-900">{w("title")}</h1>

        {bookingSuccess ? (
          <section className="mt-6 border-t border-ink-200 pt-6">
            <h2 className="text-lg font-semibold text-ink-900">{w("booked")}</h2>
            <p className="mt-2 text-sm text-ink-600">
              {w("bookedText")
                .replace("{date}", selectedDate ? longDate(selectedDate) : "")
                .replace("{time}", selectedTime ?? "")
                .replace("{doctor}", doctorName)}
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Link href="/patient-dashboard" className={buttonVariants()}>
                {w("goToDashboard")}
              </Link>
              <Button variant="outline" onClick={resetBooking}>
                {w("bookAnother")}
              </Button>
            </div>
          </section>
        ) : (
          <>
            {/* Where the patient is in the four steps: done, here, still to come. */}
            <ol className="mt-4 flex flex-wrap gap-x-5 gap-y-1 border-b border-ink-200 pb-3 text-sm">
              {STEPS.map((s, i) => {
                const n = i + 1;
                return (
                  <li
                    key={s}
                    aria-current={step === n ? "step" : undefined}
                    className={cn("flex items-center gap-1.5", step === n ? "font-medium text-ink-900" : step > n ? "text-ink-600" : "text-ink-400")}
                  >
                    {step > n ? <FaCheck className="text-[10px] text-leaf-600" aria-hidden /> : <span className="tabular-nums">{n}.</span>}
                    {w(`steps.${s}`)}
                  </li>
                );
              })}
            </ol>

            <div className="py-6">
              {/* Step 1: Doctor Selection */}
              {step === 1 && (
                <section>
                  <h2 className="mb-4 text-base font-semibold text-ink-900">{w("doctorTitle")}</h2>
                  {loadingDoctors ? (
                    <LoadingSpinner label={w("loadingDoctors")} />
                  ) : doctors.length === 0 ? (
                    <p className="text-sm text-ink-500">{w("noDoctors")}</p>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {doctors.map((doctor) => {
                        const isSelected = selectedDoctor === doctor.id;
                        return (
                          <button
                            key={doctor.id}
                            type="button"
                            onClick={() => {
                              if (!doctor.available) return;
                              setSelectedDoctor(isSelected ? null : doctor.id);
                            }}
                            disabled={!doctor.available}
                            aria-pressed={isSelected}
                            className={cn(optionClass(isSelected, !doctor.available), "flex items-center gap-3")}
                          >
                            <Avatar name={drName(doctor.name)} size="sm" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-ink-900">{drName(doctor.name)}</span>
                              {!doctor.available && <span className="block text-xs text-ink-500">{w("notAvailable")}</span>}
                            </span>
                            {isSelected && <FaCheck className="shrink-0 text-xs text-brand-600" aria-hidden />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* Step 2: Service Type */}
              {step === 2 && (
                <section className="space-y-6">
                  <div>
                    <h2 className="mb-4 text-base font-semibold text-ink-900">{w("serviceTitle")}</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => {
                          setServiceType("checkup");
                          setSelectedProcedure(null);
                        }}
                        aria-pressed={serviceType === "checkup"}
                        className={optionClass(serviceType === "checkup")}
                      >
                        <span className="block text-sm font-medium text-ink-900">{w("checkup")}</span>
                        <span className="block text-[13px] text-ink-500">
                          {w("checkupDesc")} · {minutes(CHECKUP_MINUTES)}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setServiceType("procedure")}
                        aria-pressed={serviceType === "procedure"}
                        className={optionClass(serviceType === "procedure")}
                      >
                        <span className="block text-sm font-medium text-ink-900">{w("procedure")}</span>
                        <span className="block text-[13px] text-ink-500">{w("procedureDesc")}</span>
                      </button>
                    </div>
                  </div>

                  {serviceType === "procedure" && (
                    <div>
                      <h3 className="mb-3 text-sm font-semibold text-ink-900">{w("chooseProcedure")}</h3>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {procedures.map((proc) => (
                          <button
                            key={proc.id}
                            type="button"
                            onClick={() => setSelectedProcedure(proc.id)}
                            aria-pressed={selectedProcedure === proc.id}
                            className={optionClass(selectedProcedure === proc.id)}
                          >
                            <span className="block text-sm font-medium text-ink-900">{w(`procedures.${proc.id}`)}</span>
                            <span className="block text-[13px] tabular-nums text-ink-500">{minutes(proc.minutes)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="text-sm text-ink-500">
                    {w("dentist")}: <span className="font-medium text-ink-800">{doctorName}</span>
                  </p>
                </section>
              )}

              {/* Step 3: Date Selection */}
              {step === 3 && (
                <section>
                  <h2 className="text-base font-semibold text-ink-900">{w("dateTitle")}</h2>
                  <p className="mb-4 mt-1 text-sm text-ink-500">{w("dateWith").replace("{doctor}", doctorName)}</p>

                  {loadingDates ? (
                    <LoadingSpinner label={w("loadingDates")} />
                  ) : (
                    <div className="flex justify-center sm:justify-start">
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        disabled={(date) => {
                          const today = new Date();
                          today.setHours(0, 0, 0, 0);
                          if (date < today || date.getDay() === 0) return true;
                          if (availableDates.size > 0) {
                            const pad = (n: number) => String(n).padStart(2, "0");
                            const key = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
                            if (!availableDates.has(key)) return true;
                          }
                          return false;
                        }}
                        className="rounded-lg border border-ink-200 p-3"
                      />
                    </div>
                  )}

                  {selectedDate && (
                    <p className="mt-4 text-sm text-ink-600">
                      {w("selected")} <span className="font-medium text-ink-900">{longDate(selectedDate)}</span>
                    </p>
                  )}
                </section>
              )}

              {/* Step 4: Time Selection */}
              {step === 4 && (
                <section className="space-y-6">
                  <div>
                    <h2 className="mb-4 text-base font-semibold text-ink-900">{w("timeTitle")}</h2>
                    {loadingSlots ? (
                      <LoadingSpinner label={w("loadingSlots")} />
                    ) : timeSlots.length === 0 ? (
                      <p className="text-sm text-ink-500">{w("noSlots")}</p>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
                        {timeSlots.map((slot) => {
                          const isSelected = selectedTime === slot.time;
                          return (
                            <button
                              key={slot.time}
                              type="button"
                              onClick={() => {
                                if (!slot.available) return;
                                setSelectedTime(isSelected ? null : slot.time);
                              }}
                              disabled={!slot.available}
                              aria-pressed={isSelected}
                              className={cn(
                                "rounded-md border px-3 py-2.5 text-sm font-medium tabular-nums transition-colors",
                                !slot.available
                                  ? "cursor-not-allowed border-ink-200 bg-ink-50 text-ink-400 line-through"
                                  : isSelected
                                    ? "border-brand-600 bg-brand-600 text-white"
                                    : "border-ink-200 bg-card text-ink-800 hover:border-ink-300",
                              )}
                            >
                              {slot.time}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {selectedTime && (
                    <div className="border-t border-ink-200 pt-5">
                      <h3 className="mb-3 text-sm font-semibold text-ink-900">{w("summary")}</h3>
                      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]">
                        <dt className="text-ink-500">{w("dentist")}</dt>
                        <dd className="font-medium text-ink-900">{doctorName}</dd>
                        <dt className="text-ink-500">{w("service")}</dt>
                        <dd className="font-medium text-ink-900">{serviceName}</dd>
                        <dt className="text-ink-500">{w("when")}</dt>
                        <dd className="font-medium tabular-nums text-ink-900">
                          {w("at")
                            .replace("{date}", selectedDate ? selectedDate.toLocaleDateString(locale, { month: "short", day: "numeric" }) : "")
                            .replace("{time}", selectedTime)}
                        </dd>
                        <dt className="text-ink-500">{w("duration")}</dt>
                        <dd className="font-medium tabular-nums text-ink-900">{serviceMinutes ? minutes(serviceMinutes) : "—"}</dd>
                      </dl>
                    </div>
                  )}
                </section>
              )}
            </div>

            {error && <p className="mb-4 rounded-lg border border-brick-200 bg-brick-50 px-4 py-3 text-sm text-brick-800">{error}</p>}

            <div className="flex items-center justify-between gap-3 border-t border-ink-200 pt-4">
              <Button variant="outline" onClick={handleBack} disabled={step === 1 || submitting} className={cn(step === 1 && "invisible")}>
                {w("back")}
              </Button>

              {step < totalSteps ? (
                <Button onClick={handleNext} disabled={!canProceed()}>
                  {w("continue")}
                </Button>
              ) : (
                <Button onClick={handleBookAppointment} disabled={!canProceed() || submitting}>
                  {submitting ? w("booking") : w("confirm")}
                </Button>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
