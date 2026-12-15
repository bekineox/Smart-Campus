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
});
