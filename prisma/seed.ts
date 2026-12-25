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

async function main() {
  const passwordHash = await bcrypt.hash("DemoPass123!", 10);

  // ১. Admin ইউজার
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

  // ২. Patient ইউজার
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

  // ৩. Doctor ইউজার ও প্রোফাইল
  const doctorUser = await prisma.user.upsert({
    where: { email: "dr.sara@rayclinic.sa" },
    update: {},
    create: {
      email: "dr.sara@rayclinic.sa",
      passwordHash,
      fullNameEn: "Dr. Sara Al-Qahtani",
      fullNameAr: "د. سارة القحطاني",
      role: Role.DOCTOR,
      doctorProfile: {
        create: {
          specialtyEn: "Dermatology",
          specialtyAr: "الأمراض الجلدية",
          consultationFeeSar: 250,
          slotMinutes: 30,
          isActive: true,
        },
      },
    },
    include: { doctorProfile: true },
  });

  // ৪. ডাক্তারের সাপ্তাহিক শিডিউল (রবি–বৃহঃ, 09:00–17:00)
  if (doctorUser.doctorProfile) {
    const workDays = [0, 1, 2, 3, 4]; // 0 = Sun ... 4 = Thu
    for (const dayOfWeek of workDays) {
      await prisma.doctorSchedule.upsert({
        where: {
          doctorId_dayOfWeek_startTime_endTime: {
            doctorId: doctorUser.doctorProfile.id,
            dayOfWeek,
            startTime: "09:00",
            endTime: "17:00",
          },
        },
        update: {},
        create: {
          doctorId: doctorUser.doctorProfile.id,
          dayOfWeek,
          startTime: "09:00",
          endTime: "17:00",
        },
      });
    }
  }

  console.log("Seed completed:", {
    admin: admin.email,
    patient: patient.email,
    doctor: doctorUser.email,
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
