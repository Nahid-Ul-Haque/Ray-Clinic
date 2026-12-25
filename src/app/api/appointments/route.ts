import { NextRequest, NextResponse } from "next/server";
import { PrismaPg } from "@prisma/adapter-pg";
import { AppointmentStatus, PrismaClient } from "@prisma/client";
import {
  BookingError,
  createAppointment,
} from "@/lib/booking/create-appointment";
import { generateSlotsForDate } from "@/lib/time/riyadh";
import {
  availabilityQuerySchema,
  createAppointmentSchema,
} from "@/lib/validation/appointment";

const globalForRoutePrisma = globalThis as unknown as {
  routePrisma?: PrismaClient;
};

function getRoutePrisma(): PrismaClient {
  if (globalForRoutePrisma.routePrisma) {
    return globalForRoutePrisma.routePrisma;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is missing in environment");
  }

  const adapter = new PrismaPg({ connectionString });
  const client = new PrismaClient({ adapter });

  if (process.env.NODE_ENV !== "production") {
    globalForRoutePrisma.routePrisma = client;
  }

  return client;
}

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
    const prisma = getRoutePrisma();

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
    const body = await req.json().catch(() => null);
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

    const prisma = getRoutePrisma();
    const patientEmail =
      req.headers.get("x-patient-email") ?? "patient@rayclinic.sa";

    const patient = await prisma.user.findUnique({
      where: { email: patientEmail },
      select: { id: true },
    });

    if (!patient) {
      return NextResponse.json(
        { error: "Demo patient account not found; run seed first" },
        { status: 404 }
      );
    }

    const appointment = await createAppointment({
      patientId: patient.id,
      ...parsed.data,
    });

    return NextResponse.json({ appointment }, { status: 201 });
  } catch (error) {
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
