import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is missing in .env");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

type DemoDoctorSeed = {
  email: string;
  fullNameEn: string;
  fullNameAr: string;
  specialtyEn: string;
  specialtyAr: string;
  consultationFeeSar: number;
  slotMinutes: number;
  days: number[]; // 0 = Sun, 1 = Mon, 2 = Tue, 3 = Wed, 4 = Thu
  startTime: string;
  endTime: string;
};

const DEMO_DOCTORS: DemoDoctorSeed[] = [
  {
    email: "dr.sara@rayclinic.sa",
    fullNameEn: "Dr. Sara Al-Qahtani",
    fullNameAr: "د. سارة القحطاني",
    specialtyEn: "Dermatology",
    specialtyAr: "الأمراض الجلدية",
    consultationFeeSar: 280,
    slotMinutes: 30,
    days: [0, 1, 2, 3, 4],
    startTime: "09:00",
    endTime: "16:00",
  },
  {
    email: "dr.khalid@rayclinic.sa",
    fullNameEn: "Dr. Khalid Al-Harbi",
    fullNameAr: "د. خالد الحربي",
    specialtyEn: "Cardiology",
    specialtyAr: "أمراض القلب",
    consultationFeeSar: 350,
    slotMinutes: 30,
    days: [0, 1, 2, 3],
    startTime: "10:00",
    endTime: "17:00",
  },
  {
    email: "dr.amina@rayclinic.sa",
    fullNameEn: "Dr. Amina Mansour",
    fullNameAr: "د. أمينة منصور",
    specialtyEn: "Pediatrics",
    specialtyAr: "طب الأطفال",
    consultationFeeSar: 220,
    slotMinutes: 30,
    days: [1, 2, 3, 4],
    startTime: "09:30",
    endTime: "15:30",
  },
  {
    email: "dr.omar@rayclinic.sa",
    fullNameEn: "Dr. Omar Al-Dosari",
    fullNameAr: "د. عمر الدوسري",
    specialtyEn: "General Medicine",
    specialtyAr: "الطب العام",
    consultationFeeSar: 180,
    slotMinutes: 30,
    days: [0, 1, 2, 3, 4],
    startTime: "09:00",
    endTime: "18:00",
  },
];

async function main() {
  const passwordHash = await bcrypt.hash("DemoPass123!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@rayclinic.sa" },
    update: {},
    create: {
      email: "admin@rayclinic.sa",
      passwordHash,
      fullNameEn: "Ray Clinic Admin",
      fullNameAr: "مدير عيادة راي",
      role: Role.ADMIN,
    },
  });

  const patient = await prisma.user.upsert({
    where: { email: "patient@rayclinic.sa" },
    update: {},
    create: {
      email: "patient@rayclinic.sa",
      passwordHash,
      fullNameEn: "Tariq Al-Otaibi",
      fullNameAr: "طارق العتيبي",
      role: Role.PATIENT,
    },
  });

  const seededDoctors: string[] = [];

  for (const doc of DEMO_DOCTORS) {
    const doctorUser = await prisma.user.upsert({
      where: { email: doc.email },
      update: {
        fullNameEn: doc.fullNameEn,
        fullNameAr: doc.fullNameAr,
        role: Role.DOCTOR,
      },
      create: {
        email: doc.email,
        passwordHash,
        fullNameEn: doc.fullNameEn,
        fullNameAr: doc.fullNameAr,
        role: Role.DOCTOR,
      },
    });

    const profile = await prisma.doctorProfile.upsert({
      where: { userId: doctorUser.id },
      update: {
        specialtyEn: doc.specialtyEn,
        specialtyAr: doc.specialtyAr,
        consultationFeeSar: doc.consultationFeeSar,
        slotMinutes: doc.slotMinutes,
        isActive: true,
      },
      create: {
        userId: doctorUser.id,
        specialtyEn: doc.specialtyEn,
        specialtyAr: doc.specialtyAr,
        consultationFeeSar: doc.consultationFeeSar,
        slotMinutes: doc.slotMinutes,
        isActive: true,
      },
    });

    for (const dayOfWeek of doc.days) {
      await prisma.doctorSchedule.upsert({
        where: {
          doctorId_dayOfWeek_startTime_endTime: {
            doctorId: profile.id,
            dayOfWeek,
            startTime: doc.startTime,
            endTime: doc.endTime,
          },
        },
        update: {},
        create: {
          doctorId: profile.id,
          dayOfWeek,
          startTime: doc.startTime,
          endTime: doc.endTime,
        },
      });
    }

    seededDoctors.push(doc.email);
  }

  console.log("Seed completed:", {
    admin: admin.email,
    patient: patient.email,
    doctors: seededDoctors,
  });
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
