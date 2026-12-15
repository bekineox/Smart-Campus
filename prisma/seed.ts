import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...\n');

  // ─── 1. Seed operational departments ───
  const deptNames = [
    'Dormitory',
    'Water',
    'Electricity',
    'Classroom',
    'Cafeteria',
    'Environment',
    'Security',
  ];

  const departments: Record<string, string> = {};
  for (const name of deptNames) {
    const dept = await prisma.department.upsert({
      where: { name },
      update: { isOperational: true },
      create: { name, isOperational: true },
    });
    departments[name] = dept.id;
    console.log(`  ✅ Department: ${name}`);
  }

  // ─── 2. Seed users ───
  const hashedPassword = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@university.edu' },
    update: { password: hashedPassword },
    create: {
      email: 'admin@university.edu',
      password: hashedPassword,
      name: 'System Admin',
      role: 'ADMIN',
    },
  });
  console.log(`  ✅ Admin: ${admin.email}`);

  const unionPresident = await prisma.user.upsert({
    where: { email: 'president@amu.edu.et' },
    update: { password: hashedPassword, role: 'UNION_PRESIDENT' },
    create: {
      email: 'president@amu.edu.et',
      password: hashedPassword,
      name: 'Student Union President',
      role: 'UNION_PRESIDENT',
    },
  });
  console.log(`  ✅ Union President: ${unionPresident.email}`);

  const staffWater = await prisma.user.upsert({
    where: { email: 'staff.water@university.edu' },
    update: { password: hashedPassword },
    create: {
      email: 'staff.water@university.edu',
      password: hashedPassword,
      name: 'Water Dept Staff',
      role: 'STAFF',
      departmentId: departments['Water'],
      isManager: true,
    },
  });
  console.log(`  ✅ Staff (Water): ${staffWater.email}`);

  const staffElectricity = await prisma.user.upsert({
    where: { email: 'staff.electricity@university.edu' },
    update: { password: hashedPassword },
    create: {
      email: 'staff.electricity@university.edu',
      password: hashedPassword,
      name: 'Electricity Dept Staff',
      role: 'STAFF',
      departmentId: departments['Electricity'],
      isManager: false,
    },
  });
  console.log(`  ✅ Staff (Electricity): ${staffElectricity.email}`);

  const student1 = await prisma.user.upsert({
    where: { email: 'alice@student.edu' },
    update: { password: hashedPassword },
    create: {
      email: 'alice@student.edu',
      password: hashedPassword,
      name: 'Alice Student',
      role: 'STUDENT',
    },
  });
  console.log(`  ✅ Student: ${student1.email}`);

  const student2 = await prisma.user.upsert({
    where: { email: 'bob@student.edu' },
    update: { password: hashedPassword },
    create: {
      email: 'bob@student.edu',
      password: hashedPassword,
      name: 'Bob Student',
      role: 'STUDENT',
    },
  });
  console.log(`  ✅ Student: ${student2.email}`);

  // ─── 3. Seed issues ───
  const issue1 = await prisma.issue.upsert({
    where: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1' },
    update: {},
    create: {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
      title: 'Leaky faucet in Dorm B, Room 204',
      description: 'The bathroom sink faucet has been leaking for 3 days. Water is pooling on the counter.',
      category: 'DORMITORY',
      status: 'REPORTED',
      priority: 'MEDIUM',
      location: 'Dorm B, Room 204, Bathroom',
      authorId: student1.id,
      affectedStudentsCount: 1,
      supportVotesCount: 2,
      impactLevel: 'LOW',
    },
  });
  console.log(`  ✅ Issue: ${issue1.title}`);

  const issue2 = await prisma.issue.upsert({
    where: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2' },
    update: {},
    create: {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
      title: 'Power outage in Science Building',
      description: 'Complete power loss on the 2nd floor of the Science Building. Classes cannot proceed.',
      category: 'ELECTRICITY',
      status: 'ASSIGNED',
      priority: 'CRITICAL',
      location: 'Science Building, 2nd Floor',
      authorId: student2.id,
      assignedDepartmentId: departments['Electricity'],
      assignedStaffId: staffElectricity.id,
      affectedStudentsCount: 45,
      supportVotesCount: 12,
      impactLevel: 'HIGH',
    },
  });
  console.log(`  ✅ Issue: ${issue2.title}`);

  const issue3 = await prisma.issue.upsert({
    where: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3' },
    update: {},
    create: {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3',
      title: 'Broken AC in Library Room 3',
      description: 'The air conditioning unit is making loud noises and not cooling. Temperature is 28°C.',
      category: 'CLASSROOM',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      location: 'Main Library, 3rd Floor, Room 301',
      authorId: student1.id,
      assignedDepartmentId: departments['Classroom'],
      affectedStudentsCount: 15,
      supportVotesCount: 5,
      impactLevel: 'MEDIUM',
    },
  });
  console.log(`  ✅ Issue: ${issue3.title}`);

  const issue4 = await prisma.issue.upsert({
    where: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4' },
    update: {},
    create: {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4',
      title: 'Cafeteria food quality complaint',
      description: 'The salad bar had wilted lettuce yesterday. Several students reported stomach issues.',
      category: 'CAFETERIA',
      status: 'VERIFICATION',
      priority: 'MEDIUM',
      location: 'Central Cafeteria, Main Hall',
      authorId: student2.id,
      assignedDepartmentId: departments['Cafeteria'],
      affectedStudentsCount: 8,
      supportVotesCount: 3,
      impactLevel: 'MEDIUM',
    },
  });
  console.log(`  ✅ Issue: ${issue4.title}`);

  const issue5 = await prisma.issue.upsert({
    where: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5' },
    update: {},
    create: {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5',
      title: 'Street light not working near Gate 3',
      description: 'The street light near Gate 3 has been off for a week. It is a safety concern at night.',
      category: 'SECURITY',
      status: 'RESOLVED',
      priority: 'LOW',
      location: 'Gate 3, Parking Lot',
      authorId: student1.id,
      assignedDepartmentId: departments['Security'],
      affectedStudentsCount: 0,
      supportVotesCount: 1,
      impactLevel: 'LOW',
      rating: 4,
      resolutionFeedback: 'Fixed within 2 days, thank you!',
    },
  });
  console.log(`  ✅ Issue: ${issue5.title}`);

  // ─── 4. Seed upvotes ───
  await prisma.upvote.upsert({
    where: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1' },
    update: {},
    create: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', userId: student2.id, issueId: issue1.id },
  });
  await prisma.upvote.upsert({
    where: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2' },
    update: {},
    create: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', userId: admin.id, issueId: issue1.id },
  });
  console.log(`  ✅ Upvotes seeded`);

  // ─── 5. Seed issue impacts ───
  await prisma.issueImpact.upsert({
    where: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1' },
    update: {},
    create: {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
      issueId: issue2.id,
      studentId: student1.id,
      building: 'Science Building',
      floor: '2',
    },
  });
  await prisma.issueImpact.upsert({
    where: { id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2' },
    update: {},
    create: {
      id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
      issueId: issue2.id,
      studentId: student2.id,
      building: 'Science Building',
      floor: '2',
    },
  });
  console.log(`  ✅ Issue impacts seeded`);

  // ─── 6. Seed comments ───
  await prisma.comment.create({
    data: {
      issueId: issue3.id,
      authorId: staffElectricity.id,
      content: 'Diagnosed the issue — compressor needs replacement. Ordered part.',
      isInternal: false,
    },
  });
  await prisma.comment.create({
    data: {
      issueId: issue3.id,
      authorId: staffElectricity.id,
      content: 'Internal note: Contractor quote is $400. Approved by manager.',
      isInternal: true,
    },
  });
  await prisma.comment.create({
    data: {
      issueId: issue3.id,
      authorId: staffElectricity.id,
      content: 'Compressor replaced. Unit is cooling properly now.',
      isInternal: false,
    },
  });
  console.log(`  ✅ Comments seeded`);

  // ─── 7. Seed notifications ───
  await prisma.notification.createMany({
    data: [
      { userId: student1.id, message: 'Your report has been assigned.', issueId: issue2.id },
      { userId: student1.id, message: 'Your report is now in progress.', issueId: issue3.id },
      { userId: student2.id, message: 'Your report has been marked as fixed. Please verify.', issueId: issue4.id },
      { userId: admin.id, message: 'A new issue "Leaky faucet in Dorm B, Room 204" has been reported.', issueId: issue1.id },
    ],
  });
  console.log(`  ✅ Notifications seeded`);

  console.log('\n✅ Seed completed successfully!');
  console.log('   Login credentials for all seeded users: password123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
