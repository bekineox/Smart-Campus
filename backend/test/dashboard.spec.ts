import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AuthenticatedUser } from '@smart-campus/shared';
import { DashboardController } from '../src/modules/dashboard/dashboard.controller';
import { DashboardService } from '../src/modules/dashboard/dashboard.service';
import { PreventiveService } from '../src/modules/preventive/preventive.service';

const adminUser: AuthenticatedUser = {
  id: 'admin-1',
  email: 'admin@amu.edu.et',
  name: 'Admin',
  role: 'ADMIN',
  departmentId: null,
  isManager: false,
};

const studentUser: AuthenticatedUser = {
  id: 'student-1',
  email: 'student@amu.edu.et',
  name: 'Student',
  role: 'STUDENT',
  departmentId: null,
  isManager: false,
};

const managerUser: AuthenticatedUser = {
  id: 'mgr-1',
  email: 'mgr@amu.edu.et',
  name: 'Manager',
  role: 'STAFF',
  departmentId: 'dept-1',
  isManager: true,
};

describe('DashboardController', () => {
  it('enforces admin role and analytics range validation on /dashboard/admin', async () => {
    const getAdminOverview = jest.fn().mockResolvedValue({ dashboard: { total: 5 } });
    const moduleRef = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [
        {
          provide: DashboardService,
          useValue: {
            getAdminOverview,
            getDepartmentOverview: jest.fn(),
            getStudentOverview: jest.fn(),
          },
        },
        {
          provide: PreventiveService,
          useValue: { runDueSchedules: jest.fn() },
        },
      ],
    }).compile();

    const controller = moduleRef.get(DashboardController);

    await expect(controller.getAdminOverview(studentUser, 'all')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(controller.getAdminOverview(adminUser, 'invalid-range')).rejects.toThrow(
      BadRequestException,
    );

    const ok = await controller.getAdminOverview(adminUser, '30d');
    expect(getAdminOverview).toHaveBeenCalledWith('30d');
    expect(ok).toEqual({ dashboard: { total: 5 } });
  });

  it('triggers preventive due schedules for department overview and restricts students', async () => {
    const runDueSchedules = jest.fn().mockResolvedValue({ triggeredCount: 1 });
    const getDepartmentOverview = jest.fn().mockResolvedValue({ assigned: 3 });

    const moduleRef = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [
        {
          provide: DashboardService,
          useValue: {
            getAdminOverview: jest.fn(),
            getDepartmentOverview,
            getStudentOverview: jest.fn().mockResolvedValue({ stats: { myReports: 2 } }),
          },
        },
        {
          provide: PreventiveService,
          useValue: { runDueSchedules },
        },
      ],
    }).compile();

    const controller = moduleRef.get(DashboardController);

    await expect(controller.getDepartmentOverview(studentUser)).rejects.toThrow(
      ForbiddenException,
    );

    const deptResult = await controller.getDepartmentOverview(managerUser);
    expect(runDueSchedules).toHaveBeenCalledWith({
      departmentId: 'dept-1',
      fallbackActorId: 'mgr-1',
      limit: 10,
    });
    expect(deptResult).toEqual({ assigned: 3 });

    runDueSchedules.mockClear();
    await controller.getDepartmentOverview({
      ...managerUser,
      departmentId: null,
    });
    expect(runDueSchedules).not.toHaveBeenCalled();

    const studentResult = await controller.getStudentOverview(studentUser);
    expect(studentResult).toEqual({ stats: { myReports: 2 } });

    await expect(controller.getStudentOverview(adminUser)).rejects.toThrow(ForbiddenException);
    await expect(controller.getStudentOverview(managerUser)).rejects.toThrow(ForbiddenException);
    await expect(
      controller.getStudentOverview({
        ...studentUser,
        id: 'union-1',
        role: 'UNION_PRESIDENT',
      }),
    ).rejects.toThrow(ForbiddenException);
  });
});
