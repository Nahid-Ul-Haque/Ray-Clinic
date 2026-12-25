import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  AppointmentStatus,
  PaymentSnapshotStatus,
  Prisma,
  PrismaClient,
} from "@prisma/client";
import { generateSlotsForDate, riyadhDateTimeToUtc } from "@/lib/time/riyadh";
import type { CreateAppointmentInput } from "@/lib/validation/appointment";

export type BookingErrorCode =
  | "DOCTOR_NOT_FOUND"
  | "DOCTOR_INACTIVE"
  | "INVALID_SLOT"
  | "SLOT_UNAVAILABLE"
  | "BOOKING_FAILED";

export class BookingError extends Error {
  public readonly code: BookingErrorCode;
  public readonly statusCode: number;

  constructor(code: BookingErrorCode, message: string, statusCode = 400) {
    super(message);
    this.name = "BookingError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

const globalForBookingPrisma = globalThis as unknown as {
  bookingPrisma?: PrismaClient;
};

function getBookingPrisma(): PrismaClient {
  if (globalForBookingPrisma.bookingPrisma) {
    return globalForBookingPrisma.bookingPrisma;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is missing in environment");
  }

  const adapter = new PrismaPg({ connectionString });
  const client = new PrismaClient({ adapter });

  if (process.env.NODE_ENV !== "production") {
    globalForBookingPrisma.bookingPrisma = client;
  }

  return client;
}

function isOverlapConstraintError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002" || error.code === "P2034") {
      return true;
    }
    const metaText = JSON.stringify(error.meta ?? "");
    if (metaText.includes("appointment_doctor_no_overlap")) {
      return true;
    }
  }

  const message = error instanceof Error ? error.message : String(error ?? "");
  return (
    message.includes("appointment_doctor_no_overlap") ||
    message.includes("23P01") ||
    message.includes("conflicting key value violates exclusion constraint")
  );
}

export interface CreateAppointmentParams extends CreateAppointmentInput {
  patientId: string;
}

export async function createAppointment(params: CreateAppointmentParams) {
  const prisma = getBookingPrisma();
  const { patientId, doctorId, date, startTime, notes } = params;

  const doctor = await prisma.doctorProfile.findUnique({
    where: { id: doctorId },
    include: {
      schedules: true,
    },
  });

  if (!doctor) {
    throw new BookingError(
      "DOCTOR_NOT_FOUND",
      "Requested doctor profile was not found",
      404
    );
  }

  if (!doctor.isActive) {
    throw new BookingError(
      "DOCTOR_INACTIVE",
      "This doctor is currently not accepting appointments",
      409
    );
  }

  const availableSlots = generateSlotsForDate({
    dateStr: date,
    slotMinutes: doctor.slotMinutes,
    schedules: doctor.schedules.map((s) => ({
      dayOfWeek: s.dayOfWeek,
      startTime: s.startTime,
      endTime: s.endTime,
    })),
  });

  const matchedSlot = availableSlots.find(
    (slot) => slot.startTime === startTime
  );
  if (!matchedSlot) {
    throw new BookingError(
      "INVALID_SLOT",
      "Selected time is outside the doctor's available schedule slots",
      400
    );
  }

  const startsAt = riyadhDateTimeToUtc(date, matchedSlot.startTime);
  const endsAt = riyadhDateTimeToUtc(date, matchedSlot.endTime);

  try {
    const appointment = await prisma.$transaction(async (tx) => {
      const created = await tx.appointment.create({
        data: {
          patientId,
          doctorId: doctor.id,
          startsAt,
          endsAt,
          status: AppointmentStatus.CONFIRMED,
          feeSar: doctor.consultationFeeSar,
          paymentStatus: PaymentSnapshotStatus.PAY_AT_CLINIC,
          notes: notes && notes.length > 0 ? notes : null,
        },
        include: {
          doctor: {
            include: {
              user: {
                select: {
                  fullNameEn: true,
                  fullNameAr: true,
                  email: true,
                },
              },
            },
          },
          patient: {
            select: {
              id: true,
              fullNameEn: true,
              fullNameAr: true,
              email: true,
            },
          },
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: patientId,
          action: "APPOINTMENT_CREATED",
          entityType: "Appointment",
          entityId: created.id,
          metadata: {
            doctorId: doctor.id,
            date,
            startTime: matchedSlot.startTime,
            endTime: matchedSlot.endTime,
            feeSar: doctor.consultationFeeSar,
            status: created.status,
          },
        },
      });

      return created;
    });

    return appointment;
  } catch (error) {
    if (error instanceof BookingError) {
      throw error;
    }

    if (isOverlapConstraintError(error)) {
      throw new BookingError(
        "SLOT_UNAVAILABLE",
        "This time slot has already been booked for the selected doctor",
        409
      );
    }

    throw new BookingError(
      "BOOKING_FAILED",
      "Could not complete appointment booking",
      500
    );
  }
}
