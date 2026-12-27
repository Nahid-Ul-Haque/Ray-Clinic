"use client";

import { useEffect, useState } from "react";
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

interface AdminDoctor {
  id: string;
  email?: string;
  nameEn?: string;
  nameAr?: string;
  specialtyEn: string;
  specialtyAr: string;
  feeSar?: number;
  consultationFeeSar?: number;
  slotMinutes?: number;
  isActive?: boolean;
  user?: {
    fullNameEn?: string;
    fullNameAr?: string;
    email?: string;
  };
}

interface AdminAppointment {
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
  doctor?: {
    specialtyEn?: string;
    specialtyAr?: string;
    user?: {
      fullNameEn?: string;
      fullNameAr?: string;
    };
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
    title: "Admin Portal",
    subtitle:
      "Clinic operations overview: doctors and appointments (Asia/Riyadh)",
    doctorsTitle: "Doctors",
    appointmentsTitle: "Appointments",
    date: "Date",
    doctor: "Doctor",
    specialty: "Specialty",
    fee: "Fee (SAR)",
    status: "Status",
    patient: "Patient",
    time: "Time",
    actions: "Actions",
    cancel: "Cancel",
    logout: "Logout",
    loading: "Loading...",
    noDoctors: "No doctors found.",
    noAppointments: "No appointments for this date.",
    updatedOk: "Appointment cancelled.",
    loadError: "Could not load admin data.",
    updateError: "Could not update appointment.",
    active: "Active",
    inactive: "Inactive",
  },
  ar: {
    title: "بوابة الإدارة",
    subtitle: "نظرة عامة على العمليات: الأطباء والمواعيد (توقيت الرياض)",
    doctorsTitle: "الأطباء",
    appointmentsTitle: "المواعيد",
    date: "التاريخ",
    doctor: "الطبيب",
    specialty: "التخصص",
    fee: "الرسوم (ر.س)",
    status: "الحالة",
    patient: "المريض",
    time: "الوقت",
    actions: "الإجراءات",
    cancel: "إلغاء",
    logout: "تسجيل الخروج",
    loading: "جاري التحميل...",
    noDoctors: "لا يوجد أطباء.",
    noAppointments: "لا توجد مواعيد لهذا التاريخ.",
    updatedOk: "تم إلغاء الموعد.",
    loadError: "تعذر تحميل بيانات الإدارة.",
    updateError: "تعذر تحديث الموعد.",
    active: "نشط",
    inactive: "غير نشط",
  },
} as const;

export default function AdminDashboardPage() {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>("en");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [date, setDate] = useState("");
  const [doctors, setDoctors] = useState<AdminDoctor[]>([]);
  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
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
        if (currentUser.role === "DOCTOR") {
          router.replace("/doctor");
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

    async function fetchAdminData() {
      setLoadingData(true);
      setError(null);
      try {
        const [docRes, apptRes] = await Promise.all([
          fetch("/api/doctors", { cache: "no-store" }),
          fetch(`/api/appointments?date=${encodeURIComponent(date)}`, {
            cache: "no-store",
          }),
        ]);

        const docData = await docRes.json();
        const apptData = await apptRes.json();
        if (!active) return;

        if (docRes.ok) {
          const list: AdminDoctor[] = Array.isArray(docData.doctors)
            ? docData.doctors
            : Array.isArray(docData)
            ? docData
            : [];
          setDoctors(list);
        } else {
          setDoctors([]);
        }

        if (!apptRes.ok) {
          setError(apptData.error ?? t.loadError);
          setAppointments([]);
          return;
        }

        const apptList: AdminAppointment[] = Array.isArray(
          apptData.appointments
        )
          ? apptData.appointments
          : Array.isArray(apptData.items)
          ? apptData.items
          : [];
        setAppointments(apptList);
      } catch {
        if (active) setError(t.loadError);
      } finally {
        if (active) setLoadingData(false);
      }
    }

    void fetchAdminData();
    return () => {
      active = false;
    };
  }, [loadingAuth, user, date, t.loadError]);

  async function refreshAppointments(targetDate: string) {
    if (!targetDate) return;
    setLoadingData(true);
    setError(null);
    try {
      const apptRes = await fetch(
        `/api/appointments?date=${encodeURIComponent(targetDate)}`,
        { cache: "no-store" }
      );
      const apptData = await apptRes.json();
      if (!apptRes.ok) {
        setError(apptData.error ?? t.loadError);
        setAppointments([]);
        return;
      }
      const apptList: AdminAppointment[] = Array.isArray(apptData.appointments)
        ? apptData.appointments
        : Array.isArray(apptData.items)
        ? apptData.items
        : [];
      setAppointments(apptList);
    } catch {
      setError(t.loadError);
    } finally {
      setLoadingData(false);
    }
  }

  async function handleCancelAppointment(id: string) {
    setBusyId(id);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch(`/api/appointments/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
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

  function getDoctorLabel(doc: AdminDoctor): string {
    if (isRtl) {
      return (
        doc.nameAr ||
        doc.user?.fullNameAr ||
        doc.nameEn ||
        doc.user?.fullNameEn ||
        doc.email ||
        doc.user?.email ||
        doc.id
      );
    }
    return (
      doc.nameEn ||
      doc.user?.fullNameEn ||
      doc.nameAr ||
      doc.user?.fullNameAr ||
      doc.email ||
      doc.user?.email ||
      doc.id
    );
  }

  function getPatientLabel(appt: AdminAppointment): string {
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
      <div className="mx-auto max-w-6xl space-y-6">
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

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-zinc-900">
            {t.doctorsTitle}
          </h2>
          {loadingData ? (
            <p className="text-sm text-zinc-500">{t.loading}</p>
          ) : doctors.length === 0 ? (
            <p className="text-sm text-zinc-500">{t.noDoctors}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 text-xs text-zinc-500">
                    <th className="py-2.5 pe-4 font-medium">{t.doctor}</th>
                    <th className="py-2.5 pe-4 font-medium">{t.specialty}</th>
                    <th className="py-2.5 pe-4 font-medium">{t.fee}</th>
                    <th className="py-2.5 font-medium">{t.status}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {doctors.map((doc) => {
                    const fee = doc.feeSar ?? doc.consultationFeeSar ?? 0;
                    const isActive = doc.isActive ?? true;
                    return (
                      <tr key={doc.id}>
                        <td className="py-3 pe-4 font-medium text-zinc-900">
                          {getDoctorLabel(doc)}
                        </td>
                        <td className="py-3 pe-4 text-zinc-700">
                          {isRtl ? doc.specialtyAr : doc.specialtyEn}
                        </td>
                        <td className="py-3 pe-4 text-zinc-700">{fee} SAR</td>
                        <td className="py-3">
                          <span className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-800">
                            {isActive ? t.active : t.inactive}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-zinc-900">
            {t.appointmentsTitle}
          </h2>
          {loadingData ? (
            <p className="text-sm text-zinc-500">{t.loading}</p>
          ) : appointments.length === 0 ? (
            <p className="text-sm text-zinc-500">{t.noAppointments}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-start text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 text-xs text-zinc-500">
                    <th className="py-2.5 pe-4 font-medium">{t.time}</th>
                    <th className="py-2.5 pe-4 font-medium">{t.patient}</th>
                    <th className="py-2.5 pe-4 font-medium">{t.doctor}</th>
                    <th className="py-2.5 pe-4 font-medium">{t.status}</th>
                    <th className="py-2.5 font-medium">{t.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {appointments.map((appt) => {
                    const isBusy = busyId === appt.id;
                    const canCancel =
                      appt.status !== "COMPLETED" &&
                      appt.status !== "CANCELLED";
                    const docName = isRtl
                      ? appt.doctor?.user?.fullNameAr ||
                        appt.doctor?.user?.fullNameEn ||
                        "-"
                      : appt.doctor?.user?.fullNameEn ||
                        appt.doctor?.user?.fullNameAr ||
                        "-";

                    return (
                      <tr key={appt.id} className="align-middle">
                        <td className="py-3 pe-4 font-medium text-zinc-900 whitespace-nowrap">
                          {appt.startTime} – {appt.endTime}
                        </td>
                        <td className="py-3 pe-4 text-zinc-700">
                          {getPatientLabel(appt)}
                        </td>
                        <td className="py-3 pe-4 text-zinc-700">{docName}</td>
                        <td className="py-3 pe-4">
                          <span className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-0.5 text-xs font-medium text-zinc-800">
                            {appt.status}
                          </span>
                        </td>
                        <td className="py-3">
                          {canCancel ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleCancelAppointment(appt.id)}
                              className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                            >
                              {t.cancel}
                            </button>
                          ) : (
                            <span className="text-xs text-zinc-400">—</span>
                          )}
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
