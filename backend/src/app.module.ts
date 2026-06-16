import { Module, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config'; // Import ConfigModule
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { IssuesModule } from './issues/issues.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PrismaService } from './prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }), // Add ConfigModule here
    PrismaModule,
    UsersModule,
    AuthModule,
    IssuesModule,
    NotificationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements OnApplicationBootstrap {
  constructor(private prisma: PrismaService) {}

  async onApplicationBootstrap() {
    console.log('Checking for admin users...');

    const admins = await this.prisma.user.findMany({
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
      const existing = await this.prisma.user.findUnique({
        where: { email },
      });

      if (existing) {
        console.log(
          `User with email "${email}" already exists with role ${existing.role}. Upgrading to ADMIN...`,
        );
        const updated = await this.prisma.user.update({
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
        const created = await this.prisma.user.create({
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

    // Seed operational departments
    const operationalDepts = [
      'Dormitory',
      'Water',
      'Electricity',
      'Classroom',
      'Cafeteria',
      'Environment',
      'Security',
    ];

    console.log('Checking for operational departments...');
    for (const name of operationalDepts) {
      const existingDept = await this.prisma.department.findUnique({
        where: { name },
      });
      if (!existingDept) {
        await this.prisma.department.create({
          data: { name, isOperational: true },
        });
        console.log(`✅ Seeded department: ${name}`);
      } else {
        // Ensure they are marked as operational
        await this.prisma.department.update({
          where: { id: existingDept.id },
          data: { isOperational: true },
        });
      }
    }
  }
}
