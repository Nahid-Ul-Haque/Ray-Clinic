import { NextRequest, NextResponse } from "next/server";
import { AppointmentStatus, Role, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { updateAppointmentStatusSchema } from "@/lib/validation/appointment";

const ALLOWED_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

function canUserChangeStatus(
  role: Role,
  currentStatus: AppointmentStatus,
  nextStatus: AppointmentStatus
): boolean {
  if (currentStatus === nextStatus) return true;

  const allowed = ALLOWED_TRANSITIONS[currentStatus] ?? [];
  if (!allowed.includes(nextStatus)) return false;

  if (role === Role.PATIENT) {
    return nextStatus === AppointmentStatus.CANCELLED;
  }

  if (role === Role.DOCTOR) {
    return (
      nextStatus === AppointmentStatus.CONFIRMED ||
      nextStatus === AppointmentStatus.COMPLETED ||
      nextStatus === AppointmentStatus.CANCELLED
    );
  }

  if (role === Role.ADMIN) {
    return true;
  }

  return false;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id?.trim()) {
    return NextResponse.json(
      { error: "Invalid appointment id" },
      { status: 400 }
    );
  }

  const appointment = await prisma.appointment.findUnique({
    where: { id },
    include: {
      patient: {
        select: { id: true, email: true, fullNameEn: true, fullNameAr: true },
      },
      doctor: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              fullNameEn: true,
              fullNameAr: true,
            },
          },
        },
      },
    },
  });

  if (!appointment) {
    return NextResponse.json(
      { error: "Appointment not found" },
      { status: 404 }
    );
  }

  if (
    session.role === Role.PATIENT &&
    appointment.patientId !== session.userId
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (session.role === Role.DOCTOR) {
    const doctorProfile = await prisma.doctorProfile.findUnique({
      where: { userId: session.userId },
      select: { id: true },
    });
    if (!doctorProfile || appointment.doctorId !== doctorProfile.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  return NextResponse.json({ appointment });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id?.trim()) {
    return NextResponse.json(
      { error: "Invalid appointment id" },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = updateAppointmentStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid status payload",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { status: nextStatus, reason } = parsed.data;

  const existing = await prisma.appointment.findUnique({
    where: { id },
    select: {
      id: true,
      patientId: true,
      doctorId: true,
      status: true,
    },
  });

  if (!existing) {
    return NextResponse.json(
      { error: "Appointment not found" },
      { status: 404 }
    );
  }

  if (session.role === Role.PATIENT) {
    if (existing.patientId !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (session.role === Role.DOCTOR) {
    const doctorProfile = await prisma.doctorProfile.findUnique({
      where: { userId: session.userId },
      select: { id: true },
    });
    if (!doctorProfile || existing.doctorId !== doctorProfile.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (session.role !== Role.ADMIN) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!canUserChangeStatus(session.role, existing.status, nextStatus)) {
    return NextResponse.json(
      {
        error: `Cannot transition appointment from ${existing.status} to ${nextStatus} as ${session.role}`,
      },
      { status: 409 }
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const appointment = await tx.appointment.update({
      where: { id },
      data: { status: nextStatus },
    });

    const auditMetadata: Prisma.InputJsonValue = {
      fromStatus: existing.status,
      toStatus: nextStatus,
      actorRole: session.role,
      ...(reason ? { reason } : {}),
    };

    await tx.auditLog.create({
      data: {
        actorId: session.userId,
        action:
          nextStatus === AppointmentStatus.CANCELLED
            ? "APPOINTMENT_CANCELLED"
            : "APPOINTMENT_STATUS_UPDATED",
        entityType: "Appointment",
        entityId: id,
        metadata: auditMetadata,
      },
    });

    return appointment;
  });

  return NextResponse.json({ appointment: updated });
}
