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

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = availabilityQuerySchema.safeParse({
      doctorId: searchParams.get("doctorId") ?? "",
      date: searchParams.get("date") ?? "",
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
