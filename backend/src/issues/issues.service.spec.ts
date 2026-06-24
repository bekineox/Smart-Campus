import { Test, TestingModule } from '@nestjs/testing';
import { IssuesService } from './issues.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('IssuesService', () => {
  let service: IssuesService;
  beforeEach(async () => {
    const mockPrisma = {
      issue: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      issueImpact: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      upvote: {
        findUnique: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    const mockNotifications = {
      create: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IssuesService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: NotificationsService,
          useValue: mockNotifications,
        },
      ],
    }).compile();

    service = module.get<IssuesService>(IssuesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateStatusTransition', () => {
    it('should throw BadRequestException for invalid new status', () => {
      expect(() =>
        service.validateStatusTransition('ASSIGNED', 'INVALID'),
      ).toThrow();
    });

    it('should allow valid transitions', () => {
      // REPORTED -> ASSIGNED
      expect(() =>
        service.validateStatusTransition('REPORTED', 'ASSIGNED'),
      ).not.toThrow();
      // ASSIGNED -> IN_PROGRESS
      expect(() =>
        service.validateStatusTransition('ASSIGNED', 'IN_PROGRESS'),
      ).not.toThrow();
      // IN_PROGRESS -> VERIFICATION
      expect(() =>
        service.validateStatusTransition('IN_PROGRESS', 'VERIFICATION'),
      ).not.toThrow();
      // VERIFICATION -> RESOLVED
      expect(() =>
        service.validateStatusTransition('VERIFICATION', 'RESOLVED'),
      ).toThrow();
    });

    it('should block skipping stages', () => {
      // ASSIGNED -> VERIFICATION (skips IN_PROGRESS)
      expect(() =>
        service.validateStatusTransition('ASSIGNED', 'VERIFICATION'),
      ).toThrow();
      // IN_PROGRESS -> RESOLVED (skips VERIFICATION)
      expect(() =>
        service.validateStatusTransition('IN_PROGRESS', 'RESOLVED'),
      ).toThrow();
    });

    it('should block rejection from non-reported stages for staff transitions', () => {
      expect(() =>
        service.validateStatusTransition('ASSIGNED', 'REJECTED'),
      ).toThrow();
      expect(() =>
        service.validateStatusTransition('IN_PROGRESS', 'REJECTED'),
      ).toThrow();
      expect(() =>
        service.validateStatusTransition('VERIFICATION', 'REJECTED'),
      ).toThrow();
    });
  });
});
