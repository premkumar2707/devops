import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const studentHash = await bcrypt.hash('Student@2026', 10);
  const facultyHash = await bcrypt.hash('Faculty@2026', 10);
  const adminHash = await bcrypt.hash('Admin@2026', 10);

  const dept = await prisma.department.upsert({
    where: { code: 'CSE' },
    update: {},
    create: { code: 'CSE', name: 'Computer Science & Engineering' },
  });

  await prisma.user.upsert({
    where: { email: 'student@snpsu.edu.in' },
    update: {},
    create: {
      email: 'student@snpsu.edu.in',
      passwordHash: studentHash,
      role: 'STUDENT',
      name: 'Arjun Sharma',
      studentProfile: {
        create: { registerNumber: 'SNPSU24CS047', semester: 'VI Semester', studyStreak: 14, dailyGoalMinutes: 90, cgpa: 8.6 },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: 'faculty@snpsu.edu.in' },
    update: {},
    create: {
      email: 'faculty@snpsu.edu.in',
      passwordHash: facultyHash,
      role: 'FACULTY',
      name: 'Dr. Preetham Jain M',
      facultyProfile: {
        create: { employeeId: 'SNPSU-FAC-001', designation: 'Head of Department', specialization: 'Distributed Systems & ML' },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: 'admin@snpsu.edu.in' },
    update: {},
    create: {
      email: 'admin@snpsu.edu.in',
      passwordHash: adminHash,
      role: 'ADMIN',
      name: 'Purushotham K',
    },
  });

  const subject = await prisma.subject.upsert({
    where: { code: 'CS602' },
    update: {},
    create: { code: 'CS602', name: 'Distributed Systems & Cloud', departmentId: dept.id },
  });

  console.log('Seeded SNPSU EXAMNEXUS AI MySQL database:', { dept: dept.code, subject: subject.code });
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
