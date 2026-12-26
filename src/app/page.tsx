"use client";

import { useState } from "react";
import Link from "next/link";

type Locale = "en" | "ar";

const COPY = {
  en: {
    brand: "RAY Clinic",
    brandTag: "Riyadh • Asia/Riyadh",
    nav: {
      services: "Services",
      doctors: "Doctors",
      how: "How it works",
      portals: "Portals",
    },
    badge: "Accepting Same-Day Appointments in Riyadh",
    heroTitle: "Modern Healthcare Scheduling, Built for",
    heroHighlight: "Seamless Care",
    heroSubtitle:
      "A bilingual (EN/AR RTL) digital clinic platform offering instant specialist booking in Asia/Riyadh time, transparent consultation fees, and dedicated role-based portals.",
    ctaPrimary: "Book an Appointment",
    ctaSecondary: "Explore Services",
    stats: [
      { value: "15+ min", label: "Average wait time" },
      { value: "4", label: "Core specialties" },
      { value: "100%", label: "Conflict-free slots" },
      { value: "EN / AR", label: "Full RTL support" },
    ],
    servicesEyebrow: "Departments",
    servicesTitle: "Clinical Specialties & Transparent Fees",
    servicesSubtitle:
      "All consultation fees are displayed upfront in SAR with pay-at-clinic convenience.",
    services: [
      {
        title: "General Medicine",
        desc: "Comprehensive check-ups, preventive screenings, and chronic care management.",
        fee: "180 SAR",
        tag: "Walk-in & Online",
      },
      {
        title: "Dermatology",
        desc: "Clinical skin assessments, allergy testing, and personalized treatment plans.",
        fee: "280 SAR",
        tag: "Popular",
      },
      {
        title: "Cardiology",
        desc: "ECG evaluations, blood pressure monitoring, and heart-health consultations.",
        fee: "350 SAR",
        tag: "Specialist",
      },
      {
        title: "Pediatrics",
        desc: "Gentle care for infants, children, and adolescents including growth tracking.",
        fee: "220 SAR",
        tag: "Family Care",
      },
    ],
    doctorsEyebrow: "Medical Team",
    doctorsTitle: "Meet Our Specialists",
    doctorsSubtitle:
      "Experienced physicians practicing on synchronized Asia/Riyadh clinic schedules.",
    doctors: [
      {
        initials: "SA",
        name: "Dr. Sara Al-Qahtani",
        specialty: "Dermatology",
        experience: "10 yrs exp",
        hours: "Sun – Thu • 09:00 – 16:00",
        fee: "280 SAR",
      },
      {
        initials: "KH",
        name: "Dr. Khalid Al-Harbi",
        specialty: "Cardiology",
        experience: "14 yrs exp",
        hours: "Sun – Wed • 10:00 – 17:00",
        fee: "350 SAR",
      },
      {
        initials: "AM",
        name: "Dr. Amina Mansour",
        specialty: "Pediatrics",
        experience: "9 yrs exp",
        hours: "Mon – Thu • 09:30 – 15:30",
        fee: "220 SAR",
      },
    ],
    howEyebrow: "Simple Process",
    howTitle: "Book Your Visit in 3 Easy Steps",
    steps: [
      {
        num: "01",
        title: "Sign in to your portal",
        desc: "Access your secure account with RBAC session protection.",
      },
      {
        num: "02",
        title: "Pick doctor & Riyadh slot",
        desc: "Browse live weekly availability with automatic double-booking prevention.",
      },
      {
        num: "03",
        title: "Confirm & visit clinic",
        desc: "Track appointment status in real time and pay conveniently at the clinic.",
      },
    ],
    portalsEyebrow: "Role-Based Access",
    portalsTitle: "One Platform, Three Dedicated Portals",
    portalsSubtitle:
      "Tailored workflows engineered for patients, doctors, and clinic administrators.",
    portals: [
      {
        badge: "PATIENT",
        title: "Patient Portal",
        desc: "Browse specialists, check real-time slots across upcoming dates, book instantly, and cancel when needed.",
      },
      {
        badge: "DOCTOR",
        title: "Doctor Portal",
        desc: "Review daily schedules in Asia/Riyadh time and confirm, complete, or cancel assigned patient visits.",
      },
      {
        badge: "ADMIN",
        title: "Admin Portal",
        desc: "Monitor active doctors, consultation fees, and daily clinic appointment operations with audit trails.",
      },
    ],
    portalAction: "Sign in to Portal",
    ctaBannerTitle: "Ready to manage your clinic visit?",
    ctaBannerDesc:
      "Log in to view live availability, book your preferred specialist, or explore the doctor and admin dashboards.",
    contact: {
      addressLabel: "Location",
      address: "King Fahd Rd, Al Olaya, Riyadh, Saudi Arabia",
      hoursLabel: "Clinic Hours",
      hours: "Sun – Thu: 09:00 AM – 09:00 PM (AST)",
      phoneLabel: "Contact",
      phone: "+966 11 000 0000 • care@rayclinic.sa",
    },
    stackNote: "Next.js App Router • Prisma • PostgreSQL • RBAC Session Auth",
    darkMode: "Dark",
    lightMode: "Light",
  },
  ar: {
    brand: "عيادة راي",
    brandTag: "الرياض • توقيت الرياض",
    nav: {
      services: "الخدمات",
      doctors: "الأطباء",
      how: "كيف تعمل",
      portals: "البوابات",
    },
    badge: "نستقبل مواعيد اليوم نفسه في الرياض",
    heroTitle: "نظام حجز مواعيد طبي حديث، مصمم من أجل",
    heroHighlight: "رعاية سلسة",
    heroSubtitle:
      "منصة عيادة رقمية ثنائية اللغة (عربي/إنجليزي مع دعم RTL) توفر حجزاً فورياً للمتخصصين بتوقيت الرياض، ورسوم استشارة واضحة، وبوابات مخصصة حسب الصلاحيات.",
    ctaPrimary: "احجز موعداً",
    ctaSecondary: "استكشف الخدمات",
    stats: [
      { value: "١٥ دقيقة", label: "متوسط وقت الانتظار" },
      { value: "٤", label: "تخصصات رئيسية" },
      { value: "١٠٠٪", label: "مواعيد بدون تعارض" },
      { value: "EN / AR", label: "دعم كامل لـ RTL" },
    ],
    servicesEyebrow: "الأقسام الطبية",
    servicesTitle: "التخصصات والرسوم الواضحة",
    servicesSubtitle:
      "تظهر جميع رسوم الاستشارة مسبقاً بالريال السعودي مع إمكانية الدفع في العيادة.",
    services: [
      {
        title: "الطب العام",
        desc: "فحوصات شاملة، رعاية وقائية، ومتابعة الحالات المزمنة.",
        fee: "180 SAR",
        tag: "زيارة مباشرة",
      },
      {
        title: "الجلدية",
        desc: "تقييم سريري للبشرة، اختبارات الحساسية، وخطط علاج مخصصة.",
        fee: "280 SAR",
        tag: "الأكثر طلباً",
      },
      {
        title: "أمراض القلب",
        desc: "تخطيط القلب، متابعة ضغط الدم، واستشارات صحة القلب.",
        fee: "350 SAR",
        tag: "تخصص دقيق",
      },
      {
        title: "طب الأطفال",
        desc: "رعاية لطيفة للرضع والأطفال والمراهقين مع متابعة النمو.",
        fee: "220 SAR",
        tag: "رعاية الأسرة",
      },
    ],
    doctorsEyebrow: "الفريق الطبي",
    doctorsTitle: "تعرّف على أطبائنا المتخصصين",
    doctorsSubtitle: "أطباء ذوو خبرة يعملون وفق جداول موحدة بتوقيت الرياض.",
    doctors: [
      {
        initials: "س ق",
        name: "د. سارة القحطاني",
        specialty: "الجلدية",
        experience: "خبرة ١٠ سنوات",
        hours: "الأحد – الخميس • ٠٩:٠٠ – ١٦:٠٠",
        fee: "280 SAR",
      },
      {
        initials: "خ ح",
        name: "د. خالد الحربي",
        specialty: "أمراض القلب",
        experience: "خبرة ١٤ سنة",
        hours: "الأحد – الأربعاء • ١٠:٠٠ – ١٧:٠٠",
        fee: "350 SAR",
      },
      {
        initials: "أ م",
        name: "د. أمينة منصور",
        specialty: "طب الأطفال",
        experience: "خبرة ٩ سنوات",
        hours: "الإثنين – الخميس • ٠٩:٣٠ – ١٥:٣٠",
        fee: "220 SAR",
      },
    ],
    howEyebrow: "خطوات بسيطة",
    howTitle: "احجز زيارتك في ٣ خطوات",
    steps: [
      {
        num: "01",
        title: "سجّل الدخول إلى بوابتك",
        desc: "وصول آمن إلى حسابك عبر جلسات محمية بصلاحيات RBAC.",
      },
      {
        num: "02",
        title: "اختر الطبيب والوقت",
        desc: "استعرض المواعيد المتاحة بتوقيت الرياض مع منع الحجز المزدوج تلقائياً.",
      },
      {
        num: "03",
        title: "أكّد الموعد وقم بالزيارة",
        desc: "تابع حالة الموعد لحظياً وادفع بكل سهولة في العيادة.",
      },
    ],
    portalsEyebrow: "صلاحيات مخصصة",
    portalsTitle: "منصة واحدة، ثلاث بوابات متخصصة",
    portalsSubtitle: "تجربة مصممة خصيصاً للمرضى والأطباء وإدارة العيادة.",
    portals: [
      {
        badge: "PATIENT",
        title: "بوابة المريض",
        desc: "استعراض الأطباء والمواعيد المتاحة في التواريخ القادمة والحجز أو الإلغاء.",
      },
      {
        badge: "DOCTOR",
        title: "بوابة الطبيب",
        desc: "مراجعة جدول اليوم بتوقيت الرياض وتأكيد أو إكمال أو إلغاء الزيارات.",
      },
      {
        badge: "ADMIN",
        title: "بوابة الإدارة",
        desc: "متابعة الأطباء النشطين ورسوم الاستشارة وتشغيل المواعيد اليومية.",
      },
    ],
    portalAction: "الدخول إلى البوابة",
    ctaBannerTitle: "جاهز لإدارة موعدك الطبي؟",
    ctaBannerDesc:
      "سجّل الدخول لاستعراض المواعيد المتاحة أو تجربة بوابات الأطباء والإدارة.",
    contact: {
      addressLabel: "الموقع",
      address: "طريق الملك فهد، العليا، الرياض، المملكة العربية السعودية",
      hoursLabel: "ساعات العمل",
      hours: "الأحد – الخميس: ٠٩:٠٠ صباحاً – ٠٩:٠٠ مساءً",
      phoneLabel: "التواصل",
      phone: "+966 11 000 0000 • care@rayclinic.sa",
    },
    stackNote: "Next.js App Router • Prisma • PostgreSQL • صلاحيات RBAC",
    darkMode: "داكن",
    lightMode: "فاتح",
  },
} as const;

export default function HomePage() {
  const [locale, setLocale] = useState<Locale>("en");
  const [isDark, setIsDark] = useState(false);

  const t = COPY[locale];
  const isRtl = locale === "ar";

  return (
    <div className={isDark ? "dark" : ""}>
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className={`min-h-screen transition-colors duration-300 ${
          isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900"
        }`}
      >
        {/* Top Sticky Navbar */}
        <header
          className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
            isDark
              ? "border-slate-800/80 bg-slate-950/80"
              : "border-slate-200/80 bg-white/85"
          }`}
        >
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-sm font-bold text-white shadow-sm shadow-teal-600/30">
                R
              </span>
              <div className="leading-tight">
                <p className="text-sm font-bold tracking-tight">{t.brand}</p>
                <p
                  className={`text-[11px] ${
                    isDark ? "text-slate-400" : "text-slate-500"
                  }`}
                >
                  {t.brandTag}
                </p>
              </div>
            </Link>

            <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
              <a
                href="#services"
                className={`transition-colors hover:text-teal-600 ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {t.nav.services}
              </a>
              <a
                href="#doctors"
                className={`transition-colors hover:text-teal-600 ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {t.nav.doctors}
              </a>
              <a
                href="#how"
                className={`transition-colors hover:text-teal-600 ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {t.nav.how}
              </a>
              <a
                href="#portals"
                className={`transition-colors hover:text-teal-600 ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {t.nav.portals}
              </a>
            </nav>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label="Toggle color theme"
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isDark
                    ? "border-slate-700 bg-slate-900 text-amber-300 hover:bg-slate-800"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span>{isDark ? "☀️" : "🌙"}</span>
                <span className="hidden sm:inline">
                  {isDark ? t.lightMode : t.darkMode}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setLocale(isRtl ? "en" : "ar")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  isDark
                    ? "border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {isRtl ? "English" : "العربية"}
              </button>

              <Link
                href="/login"
                className="rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-teal-600/20 transition-colors hover:bg-teal-700"
              >
                {t.portalAction}
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-20 px-4 py-10 sm:px-6 sm:py-14">
          {/* Hero Section */}
          <section
            className={`relative overflow-hidden rounded-3xl border p-8 sm:p-14 ${
              isDark
                ? "border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/50"
                : "border-teal-100 bg-gradient-to-br from-white via-teal-50/40 to-emerald-50/50"
            }`}
          >
            <div className="pointer-events-none absolute -top-24 -end-24 h-72 w-72 rounded-full bg-teal-500/15 blur-3xl" />

            <div className="relative max-w-3xl space-y-6">
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-medium ${
                  isDark
                    ? "border-teal-500/30 bg-teal-500/10 text-teal-300"
                    : "border-teal-200 bg-white text-teal-700"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                {t.badge}
              </span>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                {t.heroTitle}{" "}
                <span className="text-teal-600 dark:text-teal-400">
                  {t.heroHighlight}
                </span>
              </h1>

              <p
                className={`max-w-2xl text-base leading-relaxed sm:text-lg ${
                  isDark ? "text-slate-300" : "text-slate-600"
                }`}
              >
                {t.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/login"
                  className="rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-teal-600/20 transition-all hover:bg-teal-700"
                >
                  {t.ctaPrimary}
                </Link>
                <a
                  href="#services"
                  className={`rounded-xl border px-6 py-3 text-sm font-semibold transition-colors ${
                    isDark
                      ? "border-slate-700 bg-slate-800/70 text-slate-100 hover:bg-slate-800"
                      : "border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
                  }`}
                >
                  {t.ctaSecondary}
                </a>
              </div>
            </div>

            {/* Quick Stats Bar */}
            <div
              className={`relative mt-10 grid grid-cols-2 gap-4 rounded-2xl border p-5 sm:grid-cols-4 ${
                isDark
                  ? "border-slate-800 bg-slate-950/60"
                  : "border-slate-200/80 bg-white/90"
              }`}
            >
              {t.stats.map((stat) => (
                <div key={stat.label} className="space-y-1">
                  <p className="text-xl font-bold text-teal-600 sm:text-2xl">
                    {stat.value}
                  </p>
                  <p
                    className={`text-xs ${
                      isDark ? "text-slate-400" : "text-slate-500"
                    }`}
                  >
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Services / Specialties Section */}
          <section id="services" className="space-y-8 scroll-mt-24">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                {t.servicesEyebrow}
              </p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t.servicesTitle}
              </h2>
              <p className={isDark ? "text-slate-400" : "text-slate-600"}>
                {t.servicesSubtitle}
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {t.services.map((service) => (
                <div
                  key={service.title}
                  className={`flex flex-col justify-between rounded-2xl border p-6 transition-all hover:-translate-y-0.5 hover:border-teal-500/60 hover:shadow-md ${
                    isDark
                      ? "border-slate-800 bg-slate-900"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="space-y-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        isDark
                          ? "bg-teal-500/15 text-teal-300"
                          : "bg-teal-50 text-teal-700"
                      }`}
                    >
                      {service.tag}
                    </span>
                    <h3 className="text-lg font-semibold">{service.title}</h3>
                    <p
                      className={`text-sm leading-relaxed ${
                        isDark ? "text-slate-400" : "text-slate-600"
                      }`}
                    >
                      {service.desc}
                    </p>
                  </div>
                  <div
                    className={`mt-5 flex items-center justify-between border-t pt-4 text-sm ${
                      isDark ? "border-slate-800" : "border-slate-100"
                    }`}
                  >
                    <span className="font-bold text-teal-600">
                      {service.fee}
                    </span>
                    <Link
                      href="/login"
                      className={`text-xs font-medium hover:text-teal-600 ${
                        isDark ? "text-slate-300" : "text-slate-600"
                      }`}
                    >
                      {t.ctaPrimary} →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Doctors Preview Section */}
          <section id="doctors" className="space-y-8 scroll-mt-24">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                {t.doctorsEyebrow}
              </p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t.doctorsTitle}
              </h2>
              <p className={isDark ? "text-slate-400" : "text-slate-600"}>
                {t.doctorsSubtitle}
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {t.doctors.map((doc) => (
                <div
                  key={doc.name}
                  className={`rounded-2xl border p-6 space-y-4 transition-colors ${
                    isDark
                      ? "border-slate-800 bg-slate-900"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${
                        isDark
                          ? "bg-teal-500/20 text-teal-300"
                          : "bg-teal-100 text-teal-800"
                      }`}
                    >
                      {doc.initials}
                    </div>
                    <div>
                      <h3 className="font-semibold">{doc.name}</h3>
                      <p className="text-xs text-teal-600 font-medium">
                        {doc.specialty} • {doc.experience}
                      </p>
                    </div>
                  </div>
                  <div
                    className={`space-y-1.5 rounded-xl p-3 text-xs ${
                      isDark
                        ? "bg-slate-950/70 text-slate-300"
                        : "bg-slate-50 text-slate-600"
                    }`}
                  >
                    <p>🕒 {doc.hours}</p>
                    <p>💳 Consultation: {doc.fee}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* How It Works */}
          <section
            id="how"
            className={`scroll-mt-24 rounded-3xl border p-8 sm:p-10 space-y-8 ${
              isDark
                ? "border-slate-800 bg-slate-900/70"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="max-w-xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                {t.howEyebrow}
              </p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t.howTitle}
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {t.steps.map((step) => (
                <div key={step.num} className="space-y-2.5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600/10 text-sm font-bold text-teal-600">
                    {step.num}
                  </span>
                  <h3 className="text-base font-semibold">{step.title}</h3>
                  <p
                    className={`text-sm leading-relaxed ${
                      isDark ? "text-slate-400" : "text-slate-600"
                    }`}
                  >
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Role-Based Portals */}
          <section id="portals" className="space-y-8 scroll-mt-24">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                {t.portalsEyebrow}
              </p>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t.portalsTitle}
              </h2>
              <p className={isDark ? "text-slate-400" : "text-slate-600"}>
                {t.portalsSubtitle}
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {t.portals.map((portal) => (
                <div
                  key={portal.badge}
                  className={`flex flex-col justify-between rounded-2xl border p-6 space-y-5 transition-colors hover:border-teal-500/60 ${
                    isDark
                      ? "border-slate-800 bg-slate-900"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="space-y-2.5">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold tracking-wider ${
                        isDark
                          ? "bg-slate-800 text-teal-300"
                          : "bg-slate-100 text-teal-700"
                      }`}
                    >
                      {portal.badge}
                    </span>
                    <h3 className="text-lg font-semibold">{portal.title}</h3>
                    <p
                      className={`text-sm leading-relaxed ${
                        isDark ? "text-slate-400" : "text-slate-600"
                      }`}
                    >
                      {portal.desc}
                    </p>
                  </div>
                  <Link
                    href="/login"
                    className="inline-flex items-center text-xs font-semibold text-teal-600 hover:text-teal-500"
                  >
                    {t.portalAction} →
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom CTA Banner */}
          <section className="rounded-3xl bg-teal-600 p-8 text-white sm:p-12">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl space-y-2">
                <h2 className="text-2xl font-bold sm:text-3xl">
                  {t.ctaBannerTitle}
                </h2>
                <p className="text-sm text-teal-100 sm:text-base">
                  {t.ctaBannerDesc}
                </p>
              </div>
              <Link
                href="/login"
                className="shrink-0 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-teal-700 shadow-sm transition-colors hover:bg-teal-50"
              >
                {t.portalAction}
              </Link>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer
          className={`mt-12 border-t ${
            isDark
              ? "border-slate-800 bg-slate-950 text-slate-400"
              : "border-slate-200 bg-white text-slate-600"
          }`}
        >
          <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
            <div className="grid gap-6 text-sm sm:grid-cols-3">
              <div>
                <p className="font-semibold text-teal-600">
                  {t.contact.addressLabel}
                </p>
                <p className="mt-1">{t.contact.address}</p>
              </div>
              <div>
                <p className="font-semibold text-teal-600">
                  {t.contact.hoursLabel}
                </p>
                <p className="mt-1">{t.contact.hours}</p>
              </div>
              <div>
                <p className="font-semibold text-teal-600">
                  {t.contact.phoneLabel}
                </p>
                <p className="mt-1">{t.contact.phone}</p>
              </div>
            </div>

            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-t pt-6 text-xs ${
                isDark ? "border-slate-800" : "border-slate-200"
              }`}
            >
              <p>{t.stackNote}</p>
              <p>© 2026 RAY Clinic</p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
