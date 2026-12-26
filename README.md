# RAY Clinic

Bilingual (`en` / `ar` RTL) clinic appointment scheduling platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **PostgreSQL**, and **Prisma**, tailored for `Asia/Riyadh` operations.

## Highlights

- **Role-Based Access Control (RBAC):** Separate portals and API enforcement for `PATIENT`, `DOCTOR`, and `ADMIN`.
- **Concurrency-Safe Booking:** Server-side `Asia/Riyadh` slot validation, Prisma transactions, audit logging, and database-level overlap protection.
- **Bilingual & RTL Ready:** English and Arabic UI switching with `Asia/Riyadh` date/time handling.
- **Scoped Billing Snapshot:** Displays consultation fee (`consultationFeeSar`) and payment status snapshot (`UNPAID`, `PAY_AT_CLINIC`, `WAIVED`).

## Architecture

### Context Diagram

```text
[Patient / Doctor / Admin]
           │
           ▼ HTTPS / HTTP
[RAY Clinic Web App (Next.js App Router)]
           │
           ▼ Prisma Client / SQL
[PostgreSQL (Tables + AuditLog + Overlap Guard)]
```

# Level-1 DFD

Request ──► Session & RBAC Guard ──► Zod Validation ──► Slot / State Check
│
AuditLog ◄── Prisma $transaction ◄── DB Overlap Guard / Constraints

# Core Data Model (ERD Summary)

User (DOCTOR হলে DoctorProfile, রোগী হলে Appointment, অ্যাক্টর হলে AuditLog)

DoctorProfile (specialty, consultationFeeSar, slotMinutes, isActive)

DoctorSchedule (recurring weekly availability: dayOfWeek, startTime, endTime)

Appointment (patientId, doctorId, startsAt, endsAt, status, feeSar, paymentStatus, notes)

AuditLog (actorId, action, entityType, entityId, metadata, createdAt)

# RBAC & State Machine

Role,Capabilities,Restrictions
PATIENT,"View doctors/slots, book own appointments, cancel/reschedule eligible own bookings",Cannot book for others; cannot access other patients' records or admin actions
DOCTOR,"View own schedule/appointments, update assigned appointment statuses",Cannot book patient appointments (403); cannot modify unassigned bookings
ADMIN,"Platform oversight, audit visibility, administrative endpoints",Enforced via authenticated session and explicit role checks

Statuses: PENDING → CONFIRMED → COMPLETED (and PENDING / CONFIRMED → CANCELLED).

# Asia/Riyadh Slot & Overlap Logic

Weekly availability is validated in Asia/Riyadh.

Mutations derive the acting user from the verified HttpOnly session cookie (no client-trusted userId or header fallbacks).

Consultation fee snapshot and AuditLog happen inside a transaction, backed by DB-level overlap protection.

# Environment Variables

Create a local .env (never commit .env):

DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/ray_clinic?schema=public"
AUTH_SECRET="replace-with-a-long-random-secret"
APP_TIMEZONE="Asia/Riyadh"

## Local Setup

npm install
npx prisma generate
npx prisma migrate deploy
npx tsx prisma/seed.ts
npm run dev

## Demo Credentials (Local Seed Only)

Seeded local accounts use `@rayclinic.sa` (configured in `prisma/seed.ts`; rotate or disable before public exposure):

- Admin: `admin@rayclinic.sa`
- Doctor: `dr.sara@rayclinic.sa`
- Patient: `patient@rayclinic.sa`

## Security Notes

- `HttpOnly`, `SameSite=Lax` signed session cookies.
- Unauthenticated mutations return `401`; unauthorized/cross-role mutations return `403`.
- Keep `.env` and production secrets out of version control.
