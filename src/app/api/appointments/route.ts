import { NextRequest, NextResponse } from "next/server";
import { AppointmentStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { AuthError, authErrorResponse, requireSession } from "@/lib/auth/rbac";
import {
  BookingError,
  createAppointment,
} from "@/lib/booking/create-appointment";
import { generateSlotsForDate } from "@/lib/time/riyadh";
import {
  availabilityQuerySchema,
  createAppointmentSchema,
} from "@/lib/validation/appointment";

function getRiyadhDayBounds(
  dateStr: string
): { start: Date; end: Date } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const start = new Date(`${dateStr}T00:00:00+03:00`);
  if (Number.isNaN(start.getTime())) {
    return null;
  }
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawDoctorId = searchParams.get("doctorId");
    const rawDate = searchParams.get("date") ?? "";

    // Dashboard / role-scoped appointments list mode (when doctorId is omitted)
    if (!rawDoctorId) {
      const session = await requireSession();

      const where: {
        doctor?: { userId: string };
        patientId?: string;
        startsAt?: { gte: Date; lt: Date };
      } = {};

      if (rawDate) {
        const bounds = getRiyadhDayBounds(rawDate);
        if (!bounds) {
          return NextResponse.json(
            { error: "Invalid query parameters" },
            { status: 400 }
          );
        }
        where.startsAt = { gte: bounds.start, lt: bounds.end };
      }

      if (session.role === "DOCTOR") {
        where.doctor = { userId: session.userId };
      } else if (session.role === "PATIENT") {
        where.patientId = session.userId;
      }

      const appointments = await prisma.appointment.findMany({
        where,
        orderBy: { startsAt: "asc" },
        include: {
          patient: {
            select: {
              id: true,
              email: true,
              fullNameEn: true,
              fullNameAr: true,
            },
          },
          doctor: {
            select: {
              id: true,
              specialtyEn: true,
              specialtyAr: true,
              user: {
                select: {
                  fullNameEn: true,
                  fullNameAr: true,
                },
              },
            },
          },
        },
      });

      const formatted = appointments.map((appt) => {
        const startRiyadh = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Riyadh",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(appt.startsAt);

        const endRiyadh = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Riyadh",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(appt.endsAt);

        return {
          id: appt.id,
          date: rawDate || appt.startsAt.toISOString().slice(0, 10),
          startTime: startRiyadh,
          endTime: endRiyadh,
          startsAt: appt.startsAt.toISOString(),
          endsAt: appt.endsAt.toISOString(),
          status: appt.status,
          notes: appt.notes,
          patientNameEn: appt.patient.fullNameEn,
          patientNameAr: appt.patient.fullNameAr,
          patientEmail: appt.patient.email,
          patient: appt.patient,
          doctor: appt.doctor,
        };
      });

      return NextResponse.json({ appointments: formatted });
    }

    // Slot availability mode (when doctorId is provided)
    const parsed = availabilityQuerySchema.safeParse({
      doctorId: rawDoctorId,
      date: rawDate,
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid query parameters",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { doctorId, date } = parsed.data;

    const doctor = await prisma.doctorProfile.findUnique({
      where: { id: doctorId },
      include: { schedules: true },
    });

    if (!doctor) {
      return NextResponse.json({ error: "Doctor not found" }, { status: 404 });
    }

    const slots = generateSlotsForDate({
      dateStr: date,
      slotMinutes: doctor.slotMinutes,
      schedules: doctor.schedules.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
      })),
    });

    if (slots.length === 0) {
      return NextResponse.json({
        doctorId: doctor.id,
        date,
        slotMinutes: doctor.slotMinutes,
        consultationFeeSar: doctor.consultationFeeSar,
        slots: [],
      });
    }

    const dayStart = slots[0]!.startsAt;
    const dayEnd = slots[slots.length - 1]!.endsAt;

    const existing = await prisma.appointment.findMany({
      where: {
        doctorId: doctor.id,
        status: {
          in: [AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED],
        },
        startsAt: { lt: dayEnd },
        endsAt: { gt: dayStart },
      },
      select: {
        startsAt: true,
        endsAt: true,
      },
    });

    const slotPayload = slots.map((slot) => {
      const isBooked = existing.some(
        (appt) => appt.startsAt < slot.endsAt && appt.endsAt > slot.startsAt
      );

      return {
        startTime: slot.startTime,
        endTime: slot.endTime,
        startsAt: slot.startsAt.toISOString(),
        endsAt: slot.endsAt.toISOString(),
        available: doctor.isActive && !isBooked,
      };
    });

    return NextResponse.json({
      doctorId: doctor.id,
      date,
      slotMinutes: doctor.slotMinutes,
      consultationFeeSar: doctor.consultationFeeSar,
      slots: slotPayload,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return authErrorResponse(error);
    }

    console.error("GET /api/appointments failed:", error);
    return NextResponse.json(
      { error: "Failed to load availability" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireSession();

    if (session.role === "DOCTOR") {
      return NextResponse.json(
        {
          error: "Doctors cannot book patient appointments",
          code: "FORBIDDEN",
        },
        { status: 403 }
      );
    }

    const body: unknown = await req.json().catch(() => null);
    const parsed = createAppointmentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid booking payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const appointment = await createAppointment({
      patientId: session.userId,
      ...parsed.data,
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return authErrorResponse(error);
    }

    if (error instanceof BookingError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }

    console.error("POST /api/appointments failed:", error);
    return NextResponse.json(
      { error: "Failed to create appointment" },
      { status: 500 }
    );
  }
}
