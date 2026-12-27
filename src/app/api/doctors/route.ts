import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const profiles = await prisma.doctorProfile.findMany({
      where: { isActive: true },
      orderBy: { id: "asc" },
      select: {
        id: true,
        specialtyEn: true,
        specialtyAr: true,
        consultationFeeSar: true,
        slotMinutes: true,
        isActive: true,
        user: {
          select: {
            email: true,
            fullNameEn: true,
            fullNameAr: true,
          },
        },
      },
    });

    const doctors = profiles.map((p) => ({
      id: p.id,
      email: p.user.email,
      nameEn: p.user.fullNameEn,
      nameAr: p.user.fullNameAr,
      specialtyEn: p.specialtyEn,
      specialtyAr: p.specialtyAr,
      feeSar: p.consultationFeeSar,
      consultationFeeSar: p.consultationFeeSar,
      slotMinutes: p.slotMinutes,
      isActive: p.isActive,
    }));

    return NextResponse.json({ doctors });
  } catch (error) {
    console.error("GET /api/doctors failed:", error);
    return NextResponse.json(
      { error: "Failed to load doctors" },
      { status: 500 }
    );
  }
}
