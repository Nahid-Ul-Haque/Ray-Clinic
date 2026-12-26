"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Locale = "en" | "ar";
type AppointmentStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

interface SessionUser {
  id?: string;
  userId?: string;
  email: string;
  role: "PATIENT" | "DOCTOR" | "ADMIN";
  fullNameEn: string;
  fullNameAr: string;
}

interface DoctorAppointment {
  id: string;
  date?: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  notes?: string | null;
  patientNameEn?: string;
  patientNameAr?: string;
  patientEmail?: string;
  patient?: {
    fullNameEn?: string;
    fullNameAr?: string;
    email?: string;
  };
}

function formatRiyadhDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Riyadh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

const COPY = {
  en: {
    title: "Doctor Portal",
    subtitle: "Review daily appointments and update visit status (Asia/Riyadh)",
    home: "Home",
    date: "Date",
    patient: "Patient",
    time: "Time",
    status: "Status",
    notes: "Notes",
    actions: "Actions",
    confirm: "Confirm",
    complete: "Complete",
    cancel: "Cancel",
    logout: "Logout",
    loading: "Loading...",
    empty: "No appointments for this date.",
    updatedOk: "Appointment status updated.",
    loadError: "Could not load appointments.",
    updateError: "Could not update appointment.",
  },
  ar: {
    title: "بوابة الطبيب",
    subtitle: "مراجعة مواعيد اليوم وتحديث حالة الزيارة (توقيت الرياض)",
    home: "الرئيسية",
    date: "التاريخ",
    patient: "المريض",
    time: "الوقت",
    status: "الحالة",
    notes: "ملاحظات",
    actions: "الإجراءات",
    confirm: "تأكيد",
    complete: "إكمال",
    cancel: "إلغاء",
    logout: "تسجيل الخروج",
    loading: "جاري التحميل...",
    empty: "لا توجد مواعيد لهذا التاريخ.",
    updatedOk: "تم تحديث حالة الموعد.",
    loadError: "تعذر تحميل المواعيد.",
    updateError: "تعذر تحديث الموعد.",
  },
} as const;

export default function DoctorDashboardPage() {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>("en");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [date, setDate] = useState("");
  const [appointments, setAppointments] = useState<DoctorAppointment[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingList, setLoadingList] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const t = COPY[locale];
  const isRtl = locale === "ar";

  useEffect(() => {
    const todayRiyadh = formatRiyadhDate(new Date());
    const timer = window.setTimeout(() => {
      setDate((prev) => prev || todayRiyadh);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;

    async function checkAuth() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (!res.ok) {
          if (active) setError("Could not verify session.");
          return;
        }
        const data = await res.json();
        const currentUser: SessionUser | null = data.user ?? null;
        if (!active) return;

        if (!currentUser) {
          router.replace("/login");
          return;
        }
        if (currentUser.role === "PATIENT") {
          router.replace("/patient");
          return;
        }
        if (currentUser.role === "ADMIN") {
          router.replace("/admin");
          return;
        }

        setUser(currentUser);
      } catch {
        if (active) setError("Network error while verifying session.");
      } finally {
        if (active) setLoadingAuth(false);
      }
    }

    void checkAuth();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (loadingAuth || !user || !date) return;

    let active = true;

    async function fetchDoctorAppointments() {
      setLoadingList(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/appointments?date=${encodeURIComponent(date)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!active) return;

        if (!res.ok) {
          setError(data.error ?? t.loadError);
          setAppointments([]);
          return;
        }

        const list: DoctorAppointment[] = Array.isArray(data.appointments)
          ? data.appointments
          : Array.isArray(data.items)
          ? data.items
          : [];
        setAppointments(list);
      } catch {
        if (active) setError(t.loadError);
      } finally {
        if (active) setLoadingList(false);
      }
    }

    void fetchDoctorAppointments();
    return () => {
      active = false;
    };
  }, [loadingAuth, user, date, t.loadError]);

  async function refreshAppointments(targetDate: string) {
    if (!targetDate) return;
    setLoadingList(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/appointments?date=${encodeURIComponent(targetDate)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? t.loadError);
        setAppointments([]);
        return;
      }

      const list: DoctorAppointment[] = Array.isArray(data.appointments)
        ? data.appointments
        : Array.isArray(data.items)
        ? data.items
        : [];
      setAppointments(list);
    } catch {
      setError(t.loadError);
    } finally {
      setLoadingList(false);
    }
  }

  async function handleStatusChange(id: string, nextStatus: AppointmentStatus) {
    setBusyId(id);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/appointments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? t.updateError);
        return;
      }
      setMessage(t.updatedOk);
      await refreshAppointments(date);
    } catch {
      setError(t.updateError);
    } finally {
      setBusyId(null);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  function getPatientLabel(appt: DoctorAppointment): string {
    if (isRtl) {
      return (
        appt.patientNameAr ||
        appt.patient?.fullNameAr ||
        appt.patientNameEn ||
        appt.patient?.fullNameEn ||
        appt.patientEmail ||
        appt.patient?.email ||
        "-"
      );
    }
    return (
      appt.patientNameEn ||
      appt.patient?.fullNameEn ||
      appt.patientNameAr ||
      appt.patient?.fullNameAr ||
      appt.patientEmail ||
      appt.patient?.email ||
      "-"
    );
  }

  if (loadingAuth) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-zinc-50 text-zinc-600">
        {t.loading}
      </main>
    );
  }

  return (
    <main
      dir={isRtl ? "rtl" : "ltr"}
      className="min-h-screen bg-zinc-50 py-8 px-4"
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-6">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">{t.title}</h1>
            <p className="text-sm text-zinc-500">{t.subtitle}</p>
            {user && (
              <p className="mt-1 text-xs text-zinc-600">
                {isRtl ? user.fullNameAr : user.fullNameEn} ({user.role})
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              {t.home}
            </Link>
            <button
              type="button"
              onClick={() => setLocale(isRtl ? "en" : "ar")}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              {isRtl ? "English" : "العربية"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
            >
              {t.logout}
            </button>
          </div>
        </header>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          <div className="max-w-xs">
            <label className="block text-xs font-medium text-zinc-600">
              {t.date}
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
            />
          </div>
        </section>

        {message && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
            {message}
          </p>
        )}
        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
            {error}
          </p>
        )}

        <section className="rounded-2xl border border-zinc-200 bg-white p-6">
          {loadingList ? (
            <p className="text-sm text-zinc-500">{t.loading}</p>
          ) : appointments.length === 0 ? (
            <p className="text-sm text-zinc-500">{t.empty}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 text-xs text-zinc-500">
                    <th className="py-2.5 pe-4 font-medium">{t.time}</th>
                    <th className="py-2.5 pe-4 font-medium">{t.patient}</th>
                    <th className="py-2.5 pe-4 font-medium">{t.status}</th>
                    <th className="py-2.5 pe-4 font-medium">{t.notes}</th>
                    <th className="py-2.5 font-medium">{t.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {appointments.map((appt) => {
                    const isBusy = busyId === appt.id;
                    const canConfirm = appt.status === "PENDING";
                    const canComplete =
                      appt.status === "PENDING" || appt.status === "CONFIRMED";
                    const canCancel =
                      appt.status !== "COMPLETED" &&
                      appt.status !== "CANCELLED";

                    return (
                      <tr key={appt.id} className="align-middle">
                        <td className="py-3 pe-4 font-medium text-zinc-900 whitespace-nowrap">
                          {appt.startTime} – {appt.endTime}
                        </td>
                        <td className="py-3 pe-4 text-zinc-700">
                          {getPatientLabel(appt)}
                        </td>
                        <td className="py-3 pe-4">
                          <span className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-800">
                            {appt.status}
                          </span>
                        </td>
                        <td className="py-3 pe-4 text-xs text-zinc-500 max-w-xs truncate">
                          {appt.notes || "—"}
                        </td>
                        <td className="py-3">
                          <div className="flex flex-wrap gap-2">
                            {canConfirm && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleStatusChange(appt.id, "CONFIRMED")
                                }
                                className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                              >
                                {t.confirm}
                              </button>
                            )}
                            {canComplete && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleStatusChange(appt.id, "COMPLETED")
                                }
                                className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
                              >
                                {t.complete}
                              </button>
                            )}
                            {canCancel && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleStatusChange(appt.id, "CANCELLED")
                                }
                                className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                              >
                                {t.cancel}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
