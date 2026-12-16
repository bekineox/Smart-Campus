import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { GlobalExceptionFilter } from '../src/common/filters/global-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('App HTTP Pipeline (Integration)', () => {
  let app: INestApplication;

  const mockPrisma = {
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    user: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'student-1',
        email: 'student@amu.edu.et',
        name: 'Student One',
        role: 'STUDENT',
        departmentId: null,
        isManager: false,
        isActive: true,
        tokenVersion: 0,
      }),
    },
    issue: {
      count: jest.fn().mockResolvedValue(0),
      findMany: jest.fn().mockResolvedValue([]),
    },
    department: {
      findMany: jest.fn().mockResolvedValue([]),
    },
    campusAdvisory: {
      findMany: jest.fn().mockResolvedValue([]),
    },
  };

  beforeAll(async () => {
    process.env.JWT_SECRET = 'test-jwt-secret-value';
    process.env.REFRESH_TOKEN_SECRET = 'test-refresh-secret-value';

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves @Public /api/health and /api/public/overview', async () => {
    const server = app.getHttpServer();

    const healthRes = await request(server).get('/api/health').expect(200);
    expect(healthRes.body.status).toBe('ok');

    const overviewRes = await request(server).get('/api/public/overview').expect(200);
    expect(overviewRes.body).toHaveProperty('stats');
  });

  it('enforces JwtAuthGuard (401) and ZodValidationPipe 400 contract', async () => {
    const server = app.getHttpServer();

    await request(server).get('/api/dashboard/admin').expect(401);

    const validationRes = await request(server)
      .post('/api/auth/login')
      .send({ email: 'not-an-email', password: '' })
      .expect(400);

    expect(validationRes.body).toHaveProperty('message');
    expect(Array.isArray(validationRes.body.errors)).toBe(true);
  });

  it('enforces PermissionsGuard (403) when student accesses audit logs', async () => {
    const token = jwt.sign(
      { sub: 'student-1', role: 'STUDENT', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' },
    );

    const server = app.getHttpServer();
    const res = await request(server)
      .get('/api/audit-logs')
      .set('Cookie', [`sc_access_token=${token}`])
      .expect(403);

    expect(res.body.message).toBe('Insufficient permissions');
  });

  it('enforces RBAC and ownership on /api/issues/upload and /api/issues/:id/comments', async () => {
    const server = app.getHttpServer();

    await request(server).post('/api/issues/upload').expect(401);
    await request(server)
      .delete('/api/issues/upload')
      .send({
        imageUrl:
          'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/student-1/pic.png',
      })
      .expect(401);

    // Mock UNION_PRESIDENT lookup
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'union-1',
      email: 'union@amu.edu.et',
      name: 'Union President',
      role: 'UNION_PRESIDENT',
      departmentId: null,
      isManager: false,
      isActive: true,
      tokenVersion: 0,
    });
    const unionToken = jwt.sign(
      { sub: 'union-1', role: 'UNION_PRESIDENT', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' },
    );

    const uploadForbidden = await request(server)
      .post('/api/issues/upload')
      .set('Cookie', [`sc_access_token=${unionToken}`])
      .expect(403);
    expect(uploadForbidden.body.message).toBe('Insufficient permissions');

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'union-1',
      email: 'union@amu.edu.et',
      name: 'Union President',
      role: 'UNION_PRESIDENT',
      departmentId: null,
      isManager: false,
      isActive: true,
      tokenVersion: 0,
    });
    await request(server)
      .delete('/api/issues/upload')
      .set('Cookie', [`sc_access_token=${unionToken}`])
      .send({
        imageUrl:
          'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/student-1/pic.png',
      })
      .expect(403);

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'union-1',
      email: 'union@amu.edu.et',
      name: 'Union President',
      role: 'UNION_PRESIDENT',
      departmentId: null,
      isManager: false,
      isActive: true,
      tokenVersion: 0,
    });
    await request(server)
      .post('/api/issues/issue-1/comments')
      .set('Cookie', [`sc_access_token=${unionToken}`])
      .send({ content: 'Unauthorized comment' })
      .expect(403);

    // Student cannot delete another student's pending comment attachment
    const studentToken = jwt.sign(
      { sub: 'student-1', role: 'STUDENT', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' },
    );
    const idorRes = await request(server)
      .delete('/api/issues/upload')
      .set('Cookie', [`sc_access_token=${studentToken}`])
      .send({
        imageUrl:
          'https://res.cloudinary.com/demo/image/upload/v1/smart-campus/comments/other-student/pic.png',
      })
      .expect(403);
    expect(idorRes.body.message).toContain('own pending comment attachments');
  });

  it('blocks UNION_PRESIDENT from issues list/location-history and non-students from /dashboard/student', async () => {
    const server = app.getHttpServer();
    const unionToken = jwt.sign(
      { sub: 'union-1', role: 'UNION_PRESIDENT', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' },
    );
    const unionRecord = {
      id: 'union-1',
      email: 'union@amu.edu.et',
      name: 'Union President',
      role: 'UNION_PRESIDENT',
      departmentId: null,
      isManager: false,
      isActive: true,
      tokenVersion: 0,
    };

    mockPrisma.user.findUnique.mockResolvedValueOnce(unionRecord);
    await request(server)
      .get('/api/issues')
      .set('Cookie', [`sc_access_token=${unionToken}`])
      .expect(403);

    mockPrisma.user.findUnique.mockResolvedValueOnce(unionRecord);
    await request(server)
      .get('/api/issues/location-history?location=Library')
      .set('Cookie', [`sc_access_token=${unionToken}`])
      .expect(403);

    mockPrisma.user.findUnique.mockResolvedValueOnce(unionRecord);
    await request(server)
      .get('/api/dashboard/student')
      .set('Cookie', [`sc_access_token=${unionToken}`])
      .expect(403);

    const staffToken = jwt.sign(
      { sub: 'staff-1', role: 'STAFF', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' },
    );
    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'staff-1',
      email: 'staff@amu.edu.et',
      name: 'Staff One',
      role: 'STAFF',
      departmentId: 'dept-1',
      isManager: false,
      isActive: true,
      tokenVersion: 0,
    });
    await request(server)
      .get('/api/dashboard/student')
      .set('Cookie', [`sc_access_token=${staffToken}`])
      .expect(403);
  });

  it('blocks UNION_PRESIDENT from advisories management and broadcast announcements', async () => {
    const server = app.getHttpServer();
    const unionToken = jwt.sign(
      { sub: 'union-1', role: 'UNION_PRESIDENT', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' },
    );
    const unionRecord = {
      id: 'union-1',
      email: 'union@amu.edu.et',
      name: 'Union President',
      role: 'UNION_PRESIDENT',
      departmentId: null,
      isManager: false,
      isActive: true,
      tokenVersion: 0,
    };

    mockPrisma.user.findUnique.mockResolvedValueOnce(unionRecord);
    await request(server)
      .get('/api/advisories?scope=all')
      .set('Cookie', [`sc_access_token=${unionToken}`])
      .expect(403);

    mockPrisma.user.findUnique.mockResolvedValueOnce(unionRecord);
    const createAdvisoryRes = await request(server)
      .post('/api/advisories')
      .set('Cookie', [`sc_access_token=${unionToken}`])
      .send({
        message: 'Unauthorized campus emergency banner',
        audience: 'ALL',
        severity: 'EMERGENCY',
        pinBanner: true,
      })
      .expect(403);
    expect(createAdvisoryRes.body.message).toBe('Insufficient permissions');

    mockPrisma.user.findUnique.mockResolvedValueOnce(unionRecord);
    await request(server)
      .patch('/api/advisories/adv-1')
      .set('Cookie', [`sc_access_token=${unionToken}`])
      .send({ isActive: false })
      .expect(403);

    mockPrisma.user.findUnique.mockResolvedValueOnce(unionRecord);
    await request(server)
      .delete('/api/advisories/adv-1')
      .set('Cookie', [`sc_access_token=${unionToken}`])
      .expect(403);

    mockPrisma.user.findUnique.mockResolvedValueOnce(unionRecord);
    await request(server)
      .post('/api/notifications/announcement')
      .set('Cookie', [`sc_access_token=${unionToken}`])
      .send({ message: 'Unauthorized broadcast message' })
      .expect(403);
  });

  it('rejects GET /api/cron/maintenance with admin cookie (GET-CSRF protection) and non-admin POST', async () => {
    const server = app.getHttpServer();

    const adminToken = jwt.sign(
      { sub: 'admin-1', role: 'ADMIN', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' },
    );

    await request(server)
      .get('/api/cron/maintenance')
      .set('Cookie', [`sc_access_token=${adminToken}`])
      .expect(401);

    const studentToken = jwt.sign(
      { sub: 'student-1', role: 'STUDENT', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' },
    );
    await request(server)
      .post('/api/cron/maintenance')
      .set('Cookie', [`sc_access_token=${studentToken}`])
      .expect(403);
  });

  it('rejects non-HS256 JWTs, missing sub, and non-access purpose JWTs in JwtAuthGuard', async () => {
    const server = app.getHttpServer();

    const hs384Token = jwt.sign(
      { sub: 'student-1', role: 'STUDENT', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { algorithm: 'HS384', expiresIn: '15m' },
    );
    await request(server)
      .get('/api/auth/profile')
      .set('Cookie', [`sc_access_token=${hs384Token}`])
      .expect(401);

    const purposeToken = jwt.sign(
      { sub: 'student-1', role: 'STUDENT', purpose: 'password-reset', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { algorithm: 'HS256', expiresIn: '15m' },
    );
    await request(server)
      .get('/api/auth/profile')
      .set('Cookie', [`sc_access_token=${purposeToken}`])
      .expect(401);

    const missingSubToken = jwt.sign(
      { role: 'STUDENT', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { algorithm: 'HS256', expiresIn: '15m' },
    );
    await request(server)
      .get('/api/auth/profile')
      .set('Cookie', [`sc_access_token=${missingSubToken}`])
      .expect(401);
  });

  it('rejects privilege fields on register and oversized/extra fields on change-password with 400', async () => {
    const server = app.getHttpServer();

    await request(server)
      .post('/api/auth/register')
      .send({
        name: 'Student One',
        email: 'student@amu.edu.et',
        password: 'Password123',
        role: 'ADMIN',
      })
      .expect(400);

    await request(server)
      .post('/api/auth/register')
      .send({
        name: 'Student One',
        email: 'student@amu.edu.et',
        password: 'a'.repeat(73),
      })
      .expect(400);

    const studentToken = jwt.sign(
      { sub: 'student-1', role: 'STUDENT', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { algorithm: 'HS256', expiresIn: '15m' },
    );

    await request(server)
      .post('/api/auth/change-password')
      .set('Cookie', [`sc_access_token=${studentToken}`])
      .send({
        currentPassword: 'Password123',
        newPassword: 'a'.repeat(73),
      })
      .expect(400);

    await request(server)
      .post('/api/auth/change-password')
      .set('Cookie', [`sc_access_token=${studentToken}`])
      .send({
        currentPassword: 'Password123',
        newPassword: 'NewPassword123',
        unexpectedField: true,
      })
      .expect(400);
  });

  it('enforces declarative @RequirePermissions guards across Assets, Preventive, Admin, Users, and Issues controllers', async () => {
    const server = app.getHttpServer();

    const staffTechUser = {
      id: 'staff-tech-1',
      email: 'tech@amu.edu.et',
      name: 'Tech Staff',
      role: 'STAFF',
      departmentId: 'dept-1',
      isManager: false,
      isActive: true,
      tokenVersion: 0,
    };
    const staffManagerUser = {
      id: 'staff-mgr-1',
      email: 'mgr@amu.edu.et',
      name: 'Dept Manager',
      role: 'STAFF',
      departmentId: 'dept-1',
      isManager: true,
      isActive: true,
      tokenVersion: 0,
    };
    const unionUser = {
      id: 'union-1',
      email: 'union@amu.edu.et',
      name: 'Union President',
      role: 'UNION_PRESIDENT',
      departmentId: null,
      isManager: false,
      isActive: true,
      tokenVersion: 0,
    };

    const staffTechToken = jwt.sign(
      { sub: 'staff-tech-1', role: 'STAFF', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { algorithm: 'HS256', expiresIn: '15m' },
    );
    const staffManagerToken = jwt.sign(
      { sub: 'staff-mgr-1', role: 'STAFF', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { algorithm: 'HS256', expiresIn: '15m' },
    );
    const studentToken = jwt.sign(
      { sub: 'student-1', role: 'STUDENT', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { algorithm: 'HS256', expiresIn: '15m' },
    );
    const unionToken = jwt.sign(
      { sub: 'union-1', role: 'UNION_PRESIDENT', tokenVersion: 0 },
      process.env.JWT_SECRET!,
      { algorithm: 'HS256', expiresIn: '15m' },
    );

    const expectGuardForbidden = async (
      reqPromise: request.Test,
      resolvedUser?: Record<string, unknown>,
    ) => {
      if (resolvedUser) {
        mockPrisma.user.findUnique.mockResolvedValueOnce(resolvedUser);
      }
      const res = await reqPromise.expect(403);
      expect(res.body.message).toBe('Insufficient permissions');
    };

    // AssetsController: non-manager STAFF denied
    await expectGuardForbidden(
      request(server)
        .post('/api/assets')
        .set('Cookie', [`sc_access_token=${staffTechToken}`])
        .send({}),
      staffTechUser,
    );
    await expectGuardForbidden(
      request(server)
        .delete('/api/assets/asset-1')
        .set('Cookie', [`sc_access_token=${staffTechToken}`]),
      staffTechUser,
    );

    // PreventiveController: non-manager STAFF denied
    await expectGuardForbidden(
      request(server)
        .get('/api/preventive')
        .set('Cookie', [`sc_access_token=${staffTechToken}`]),
      staffTechUser,
    );
    await expectGuardForbidden(
      request(server)
        .post('/api/preventive/sched-1/run')
        .set('Cookie', [`sc_access_token=${staffTechToken}`]),
      staffTechUser,
    );

    // AdminController: STAFF manager denied routing-rules/apply, sla-policy/sweep, and bulk triage
    await expectGuardForbidden(
      request(server)
        .post('/api/admin/routing-rules/apply')
        .set('Cookie', [`sc_access_token=${staffManagerToken}`]),
      staffManagerUser,
    );
    await expectGuardForbidden(
      request(server)
        .post('/api/admin/sla-policy/sweep')
        .set('Cookie', [`sc_access_token=${staffManagerToken}`]),
      staffManagerUser,
    );
    await expectGuardForbidden(
      request(server)
        .post('/api/admin/issues/bulk')
        .set('Cookie', [`sc_access_token=${staffManagerToken}`])
        .send({ issueIds: [] }),
      staffManagerUser,
    );

    // UsersController: base STAFF denied team:manage and ADMIN-only department/stats/session endpoints
    await expectGuardForbidden(
      request(server)
        .get('/api/users/department-staff')
        .set('Cookie', [`sc_access_token=${staffTechToken}`]),
      staffTechUser,
    );
    await expectGuardForbidden(
      request(server)
        .get('/api/users/admin/stats')
        .set('Cookie', [`sc_access_token=${staffManagerToken}`]),
      staffManagerUser,
    );
    await expectGuardForbidden(
      request(server)
        .post('/api/users/departments')
        .set('Cookie', [`sc_access_token=${staffManagerToken}`])
        .send({ name: 'Electrical' }),
      staffManagerUser,
    );
    await expectGuardForbidden(
      request(server)
        .post('/api/users/user-1/revoke-sessions')
        .set('Cookie', [`sc_access_token=${staffManagerToken}`]),
      staffManagerUser,
    );

    // IssuesController & StudentBuildingWatchController: guard rejections before service logic
    await expectGuardForbidden(
      request(server)
        .get('/api/issues/issue-1')
        .set('Cookie', [`sc_access_token=${unionToken}`]),
      unionUser,
    );
    await expectGuardForbidden(
      request(server)
        .delete('/api/issues/issue-1')
        .set('Cookie', [`sc_access_token=${staffTechToken}`]),
      staffTechUser,
    );
    await expectGuardForbidden(
      request(server)
        .post('/api/issues/issue-1/escalate')
        .set('Cookie', [`sc_access_token=${staffTechToken}`])
        .send({}),
      staffTechUser,
    );
    await expectGuardForbidden(
      request(server)
        .patch('/api/issues/issue-1/status')
        .set('Cookie', [`sc_access_token=${studentToken}`])
        .send({ status: 'IN_PROGRESS' }),
    );
    await expectGuardForbidden(
      request(server)
        .post('/api/issues/issue-1/upvote')
        .set('Cookie', [`sc_access_token=${staffTechToken}`])
        .send({}),
      staffTechUser,
    );
    await expectGuardForbidden(
      request(server)
        .get('/api/student/building-watch')
        .set('Cookie', [`sc_access_token=${staffTechToken}`]),
      staffTechUser,
    );

    // AuthController shift-handoff: guard rejects non-STAFF roles (STUDENT, UNION_PRESIDENT, ADMIN)
    await expectGuardForbidden(
      request(server)
        .get('/api/auth/shift-handoff')
        .set('Cookie', [`sc_access_token=${studentToken}`]),
    );
    await expectGuardForbidden(
      request(server)
        .post('/api/auth/shift-handoff')
        .set('Cookie', [`sc_access_token=${unionToken}`])
        .send({ action: 'CLOCK_OFF_ONLY' }),
      unionUser,
    );
  });
});
