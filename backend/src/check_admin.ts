import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Checking for admin users...');

  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    select: { id: true, email: true, name: true, role: true },
  });

  console.log('Admin Users found:', admins);

  if (admins.length === 0) {
    console.log('No admin users found. Creating a default admin user...');

    const email = 'admin@university.edu';
    const password = 'AdminPassword123';
    const name = 'System Admin';

    // Check if the user email already exists as a student or staff
    const existing = await prisma.user.findUnique({
      where: { email },
    });

    if (existing) {
      console.log(
        `User with email "${email}" already exists with role ${existing.role}. Upgrading to ADMIN...`,
      );
      const updated = await prisma.user.update({
        where: { id: existing.id },
        data: { role: 'ADMIN' },
      });
      console.log(`✅ User updated:`, {
        id: updated.id,
        email: updated.email,
        role: updated.role,
      });
    } else {
      const hashedPassword = await bcrypt.hash(password, 10);
      const created = await prisma.user.create({
        data: {
          email,
          password: hashedPassword,
          name,
          role: 'ADMIN',
        },
      });
      console.log(`✅ Default admin created successfully!`);
      console.log(`   Email: ${created.email}`);
      console.log(`   Password: ${password}`);
    }
  }
}

main()
  .catch((e) => {
    console.error('Error checking/creating admin:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
