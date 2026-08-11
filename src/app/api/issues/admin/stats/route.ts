import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const monthParam = searchParams.get('month'); // e.g. "2026-08"
  
  let startOfMonth: Date;
  let startOfNextMonth: Date;

  if (monthParam) {
    const [year, month] = monthParam.split('-').map(Number);
    startOfMonth = new Date(year, month - 1, 1);
    startOfNextMonth = new Date(year, month, 1);
  } else {
    const now = new Date();
    startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  }

  const [
    totalCount,
    resolvedCount,
    activeCount,
    reportedCount,
    inProgressCount,
    verificationCount,
    rejectedCount,
    departmentRows,
    issuesThisMonth
  ] = await Promise.all([
    prisma.issue.count(),
    prisma.issue.count({ where: { status: 'RESOLVED' } }),
    prisma.issue.count({ where: { status: { notIn: ['RESOLVED', 'REJECTED'] } } }),
    prisma.issue.count({ where: { status: 'REPORTED' } }),
    prisma.issue.count({ where: { status: 'IN_PROGRESS' } }),
    prisma.issue.count({ where: { status: 'VERIFICATION' } }),
    prisma.issue.count({ where: { status: 'REJECTED' } }),
    
    // Departments aggregation
    prisma.department.findMany({
      include: {
        _count: {
          select: {
            issues: true,
          }
        },
        issues: {
          select: {
            status: true
          }
        }
      }
    }),

    // Trend & Activity levels (Month)
    prisma.issue.findMany({
      where: {
        createdAt: {
          gte: startOfMonth,
          lt: startOfNextMonth,
        }
      },
      select: {
        createdAt: true,
        status: true,
      }
    })
  ]);

  const resolutionRate = totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;
  
  // Dummy escalation rate for now since it's not strictly modeled
  const escalationRate = 12;

  const departments = departmentRows.map(dept => {
    const resolved = dept.issues.filter(i => i.status === 'RESOLVED').length;
    const active = dept.issues.filter(i => i.status !== 'RESOLVED' && i.status !== 'REJECTED').length;
    return {
      department: dept.name,
      total: dept._count.issues,
      active,
      resolved
    };
  });

  // Calculate activity levels for the month
  const activityLevels: Record<string, number> = {};
  issuesThisMonth.forEach(issue => {
    // Convert Date to local string representation YYYY-MM-DD
    const dateStr = [
      issue.createdAt.getFullYear(),
      String(issue.createdAt.getMonth() + 1).padStart(2, '0'),
      String(issue.createdAt.getDate()).padStart(2, '0')
    ].join('-');
    
    activityLevels[dateStr] = (activityLevels[dateStr] || 0) + 1;
  });

  // For trend, we can just supply a dummy or a single month right now
  const trend = [
    {
      label: startOfMonth.toLocaleString('default', { month: 'short' }),
      opened: issuesThisMonth.length,
      resolved: issuesThisMonth.filter(i => i.status === 'RESOLVED').length,
      total: totalCount
    }
  ];

  return NextResponse.json({
    overview: {
      total: totalCount,
      active: activeCount,
      reported: reportedCount,
      inProgress: inProgressCount,
      verification: verificationCount,
      resolved: resolvedCount,
      rejected: rejectedCount,
      resolutionRate,
      escalationRate,
    },
    departments,
    trend,
    activityLevels
  });
}
