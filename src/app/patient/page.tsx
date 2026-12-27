"use client";

import { useEffect, useMemo, useState } from "react";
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

interface DoctorItem {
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

interface SlotItem {
  startTime: string;
  endTime: string;
  startsAt?: string;
  endsAt?: string;
  available: boolean;
}

interface PatientAppointment {
  id: string;
  date?: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  notes?: string | null;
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

function shiftDateByMonths(dateStr: string, monthsToAdd: number): string {
  const base = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? dateStr
    : formatRiyadhDate(new Date());
  const [yStr, mStr, dStr] = base.split("-");
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1 + monthsToAdd;
  const day = Number(dStr);

  const targetFirst = new Date(Date.UTC(year, monthIndex, 1));
  const lastDayOfTargetMonth = new Date(
    Date.UTC(targetFirst.getUTCFullYear(), targetFirst.getUTCMonth() + 1, 0)
  ).getUTCDate();
  const safeDay = Math.min(day, lastDayOfTargetMonth);

  const finalDate = new Date(
    Date.UTC(targetFirst.getUTCFullYear(), targetFirst.getUTCMonth(), safeDay)
  );
  return finalDate.toISOString().slice(0, 10);
}

const COPY = {
  en: {
    title: "Patient Portal",
    subtitle:
      "Search slots across any upcoming date (2026, 2027, 2028+) in Asia/Riyadh",
    home: "Home",
    doctor: "Doctor",
    date: "Date (YYYY-MM-DD)",
    jumpMonth: "+1 Month",
    jumpSixMonths: "+6 Months",
    jump2027: "Jan 2027",
    jump2028: "Jan 2028",
    fee: "Fee",
    slotsTitle: "Available Slots",
    book: "Book",
    booked: "Booked",
    noSlots: "No schedule slots for this date.",
    appointmentsTitle: "My Appointments",
    noAppointments: "No appointments found for this date.",
    cancel: "Cancel",
    notesPlaceholder: "Optional visit notes...",
    logout: "Logout",
    loading: "Loading...",
    bookedOk: "Appointment booked successfully.",
    cancelledOk: "Appointment cancelled.",
    loadError: "Could not load availability.",
    bookError: "Could not book slot.",
    cancelError: "Could not cancel appointment.",
  },
  ar: {
    title: "بوابة المريض",
    subtitle:
      "ابحث عن المواعيد في أي تاريخ قادم (2026، 2027، 2028+) بتوقيت الرياض",
    home: "الرئيسية",
    doctor: "الطبيب",
    date: "التاريخ",
    jumpMonth: "+1 شهر",
    jumpSixMonths: "+6 أشهر",
    jump2027: "يناير 2027",
    jump2028: "يناير 2028",
    fee: "الرسوم",
    slotsTitle: "المواعيد المتاحة",
    book: "حجز",
    booked: "محجوز",
    noSlots: "لا توجد فترات متاحة لهذا التاريخ.",
    appointmentsTitle: "مواعيدي",
    noAppointments: "لا توجد مواعيد لهذا التاريخ.",
    cancel: "إلغاء",
    notesPlaceholder: "ملاحظات اختيارية للزيارة...",
    logout: "تسجيل الخروج",
    loading: "جاري التحميل...",
    bookedOk: "تم حجز الموعد بنجاح.",
    cancelledOk: "تم إلغاء الموعد.",
    loadError: "تعذر تحميل المواعيد المتاحة.",
    bookError: "تعذر حجز الموعد.",
    cancelError: "تعذر إلغاء الموعد.",
  },
} as const;

export default function PatientDashboardPage() {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>("en");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [feeSar, setFeeSar] = useState<number | null>(null);
  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);

  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [busySlot, setBusySlot] = useState<string | null>(null);
  const [busyApptId, setBusyApptId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const t = COPY[locale];
  const isRtl = locale === "ar";

  const selectedDoctor = useMemo(
    () => doctors.find((d) => d.id === selectedDoctorId) ?? null,
    [doctors, selectedDoctorId]
  );

  useEffect(() => {
    const todayRiyadh = formatRiyadhDate(new Date());
    const timer = window.setTimeout(() => {
      setDate((prev) => prev || todayRiyadh);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;

    async function initSessionAndDoctors() {
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (meRes.status === 401) {
          router.replace("/login");
          return;
        }
        if (!meRes.ok) {
          if (active) setError("Could not verify session.");
          return;
        }

        const meData = await meRes.json();
        const currentUser: SessionUser | null = meData.user ?? null;
        if (!active) return;

        if (!currentUser) {
          router.replace("/login");
          return;
        }
        if (currentUser.role === "DOCTOR") {
          router.replace("/doctor");
          return;
        }
        if (currentUser.role === "ADMIN") {
          router.replace("/admin");
          return;
        }

        setUser(currentUser);

        const docRes = await fetch("/api/doctors", { cache: "no-store" });
        const docData = await docRes.json();
        if (!active) return;

        const list: DoctorItem[] = Array.isArray(docData.doctors)
          ? docData.doctors
          : Array.isArray(docData)
          ? docData
          : [];

        setDoctors(list);
        if (list.length > 0) {
          setSelectedDoctorId((prev) => prev || list[0]!.id);
        }
      } catch {
        if (active) setError("Network error while loading portal.");
      } finally {
        if (active) setLoadingAuth(false);
      }
    }

    void initSessionAndDoctors();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (loadingAuth || !user || !selectedDoctorId || !date) return;

    let active = true;

    async function fetchSlotsAndAppointments() {
      setLoadingSlots(true);
      setError(null);
      try {
        const [slotRes, apptRes] = await Promise.all([
          fetch(
            `/api/appointments?doctorId=${encodeURIComponent(
              selectedDoctorId
            )}&date=${encodeURIComponent(date)}`,
            { cache: "no-store" }
          ),
          fetch(`/api/appointments?date=${encodeURIComponent(date)}`, {
            cache: "no-store",
          }),
        ]);

        const slotData = await slotRes.json();
        const apptData = await apptRes.json();
        if (!active) return;

        if (!slotRes.ok) {
          setError(slotData.error ?? t.loadError);
          setSlots([]);
          setFeeSar(null);
        } else {
          setSlots(Array.isArray(slotData.slots) ? slotData.slots : []);
          setFeeSar(
            typeof slotData.consultationFeeSar === "number"
              ? slotData.consultationFeeSar
              : null
          );
        }

        if (apptRes.ok) {
          const list: PatientAppointment[] = Array.isArray(
            apptData.appointments
          )
            ? apptData.appointments
            : Array.isArray(apptData.items)
            ? apptData.items
            : [];
          setAppointments(list);
        } else {
          setAppointments([]);
        }
      } catch {
        if (active) setError(t.loadError);
      } finally {
        if (active) setLoadingSlots(false);
      }
    }

    void fetchSlotsAndAppointments();
    return () => {
      active = false;
    };
  }, [loadingAuth, user, selectedDoctorId, date, t.loadError]);

  async function refreshAfterMutation() {
    if (!selectedDoctorId || !date) return;
    const [slotRes, apptRes] = await Promise.all([
      fetch(
        `/api/appointments?doctorId=${encodeURIComponent(
          selectedDoctorId
        )}&date=${encodeURIComponent(date)}`,
        { cache: "no-store" }
      ),
      fetch(`/api/appointments?date=${encodeURIComponent(date)}`, {
        cache: "no-store",
      }),
    ]);
    const slotData = await slotRes.json();
    const apptData = await apptRes.json();

    if (slotRes.ok) {
      setSlots(Array.isArray(slotData.slots) ? slotData.slots : []);
      setFeeSar(
        typeof slotData.consultationFeeSar === "number"
          ? slotData.consultationFeeSar
          : null
      );
    }
    if (apptRes.ok) {
      const list: PatientAppointment[] = Array.isArray(apptData.appointments)
        ? apptData.appointments
        : Array.isArray(apptData.items)
        ? apptData.items
        : [];
      setAppointments(list);
    }
  }

  async function handleBookSlot(startTime: string) {
    if (!selectedDoctorId || !date) return;
    setBusySlot(startTime);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: selectedDoctorId,
          date,
          startTime,
          notes: notes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? t.bookError);
        return;
      }
      setMessage(t.bookedOk);
      setNotes("");
      await refreshAfterMutation();
    } catch {
      setError(t.bookError);
    } finally {
      setBusySlot(null);
    }
  }

  async function handleCancelAppointment(id: string) {
    setBusyApptId(id);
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
        setError(data.error ?? t.cancelError);
        return;
      }
      setMessage(t.cancelledOk);
      await refreshAfterMutation();
    } catch {
      setError(t.cancelError);
    } finally {
      setBusyApptId(null);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  function getDoctorLabel(doc: DoctorItem): string {
    const name = isRtl
      ? doc.nameAr ||
        doc.user?.fullNameAr ||
        doc.nameEn ||
        doc.user?.fullNameEn ||
        doc.email ||
        doc.id
      : doc.nameEn ||
        doc.user?.fullNameEn ||
        doc.nameAr ||
        doc.user?.fullNameAr ||
        doc.email ||
        doc.id;
    const spec = isRtl ? doc.specialtyAr : doc.specialtyEn;
    return `${name} — ${spec}`;
  }

  const activeFee =
    selectedDoctor?.feeSar ?? selectedDoctor?.consultationFeeSar ?? feeSar;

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

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-600">
                {t.doctor}
              </label>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 bg-white"
              >
                {doctors.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {getDoctorLabel(doc)}
                  </option>
                ))}
              </select>
            </div>

            <div>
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
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDate((prev) => shiftDateByMonths(prev, 1))}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              {t.jumpMonth}
            </button>
            <button
              type="button"
              onClick={() => setDate((prev) => shiftDateByMonths(prev, 6))}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              {t.jumpSixMonths}
            </button>
            <button
              type="button"
              onClick={() => setDate("2027-01-10")}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              {t.jump2027}
            </button>
            <button
              type="button"
              onClick={() => setDate("2028-01-10")}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              {t.jump2028}
            </button>
            {activeFee !== null && activeFee !== undefined && (
              <span className="ms-auto text-xs font-medium text-zinc-700">
                {t.fee}: {activeFee} SAR
              </span>
            )}
          </div>

          <div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.notesPlaceholder}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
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
            {t.slotsTitle}
          </h2>
          {loadingSlots ? (
            <p className="text-sm text-zinc-500">{t.loading}</p>
          ) : slots.length === 0 ? (
            <p className="text-sm text-zinc-500">{t.noSlots}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3 md:grid-cols-4">
              {slots.map((slot) => {
                const isBusy = busySlot === slot.startTime;
                return (
                  <button
                    key={slot.startTime}
                    type="button"
                    disabled={!slot.available || isBusy}
                    onClick={() => handleBookSlot(slot.startTime)}
                    className={`rounded-xl border px-3 py-2.5 text-start text-sm transition ${
                      slot.available
                        ? "border-zinc-300 bg-white text-zinc-900 hover:border-zinc-900 hover:bg-zinc-50"
                        : "border-zinc-200 bg-zinc-100 text-zinc-400 cursor-not-allowed"
                    }`}
                  >
                    <div className="font-medium">
                      {slot.startTime} – {slot.endTime}
                    </div>
                    <div className="mt-1 text-xs">
                      {isBusy ? t.loading : slot.available ? t.book : t.booked}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-zinc-900">
            {t.appointmentsTitle}
          </h2>
          {appointments.length === 0 ? (
            <p className="text-sm text-zinc-500">{t.noAppointments}</p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {appointments.map((appt) => {
                const canCancel =
                  appt.status === "PENDING" || appt.status === "CONFIRMED";
                const docName = isRtl
                  ? appt.doctor?.user?.fullNameAr ||
                    appt.doctor?.user?.fullNameEn ||
                    "-"
                  : appt.doctor?.user?.fullNameEn ||
                    appt.doctor?.user?.fullNameAr ||
                    "-";

                return (
                  <div
                    key={appt.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div>
                      <span className="font-medium text-zinc-900">
                        {appt.startTime} – {appt.endTime}
                      </span>
                      <span className="mx-2 text-zinc-400">•</span>
                      <span className="text-zinc-700">{docName}</span>
                      <span className="ms-2 rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs text-zinc-700">
                        {appt.status}
                      </span>
                    </div>
                    {canCancel && (
                      <button
                        type="button"
                        disabled={busyApptId === appt.id}
                        onClick={() => handleCancelAppointment(appt.id)}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        {t.cancel}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
