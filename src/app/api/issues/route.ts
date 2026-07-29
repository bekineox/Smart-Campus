import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { uploadImageBuffer } from '@/lib/cloudinary';
import { validateImageFile, validateImageCount, MAX_IMAGE_COUNT } from '@/lib/upload-validation';
import { notifyAdmins, notifyDepartmentManagers } from '@/lib/notifications';
import { IMPACT_LEVEL_RANK } from '@/lib/impact-utils';
import { ImpactLevel, Prisma } from '@prisma/client';
import { CreateIssueSchema } from '@/shared';

const issueInclude = {
  author: { select: { name: true, email: true } },
  assignedDepartment: true,
  assignedStaff: { select: { id: true, name: true, email: true } },
  upvotes: true,
  images: true,
} satisfies Prisma.IssueInclude;

const categoryToDeptName: Record<string, string[]> = {
  DORMITORY: ['Dormitory', 'Housing', 'Dorm Maintenance'],
  WATER: ['Water', 'Plumbing'],
  ELECTRICITY: ['Electricity', 'Electrical'],
  CLASSROOM: ['Classroom', 'Facilities', 'Maintenance'],
  CAFETERIA: ['Cafeteria', 'Dining'],
  ENVIRONMENT: ['Environment', 'Landscaping', 'Cleaning'],
  SECURITY: ['Security', 'Campus Safety'],
};

export async function GET(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const sortBy = searchParams.get('sortBy') || undefined;
  const sortOrder = searchParams.get('sortOrder') || 'desc';

  const validSortBy = ['impactLevel', 'affectedStudentsCount', 'supportVotesCount', 'createdAt'] as const;
  const isValidSortBy = (v: string | undefined): v is typeof validSortBy[number] =>
    v !== undefined && validSortBy.includes(v as typeof validSortBy[number]);

  const order = sortOrder === 'asc' ? 'asc' : 'desc';

  const where: Prisma.IssueWhereInput = {};
  if (user.role === 'STAFF') {
    if (user.isManager) {
      where.assignedDepartmentId = user.departmentId || undefined;
    } else {
      where.assignedStaffId = user.id;
    }
  }

  if (isValidSortBy(sortBy) && sortBy === 'impactLevel') {
    const issues = await prisma.issue.findMany({
      where,
      include: issueInclude,
    });
    const sorted = issues.sort((a, b) => {
      const rankA = IMPACT_LEVEL_RANK[a.impactLevel] ?? 0;
      const rankB = IMPACT_LEVEL_RANK[b.impactLevel] ?? 0;
      const diff = rankA - rankB;
      return order === 'asc' ? diff : -diff;
    });
    return NextResponse.json(sorted);
  }

  const orderBy: Prisma.IssueOrderByWithRelationInput = isValidSortBy(sortBy)
    ? { [sortBy]: order }
    : { createdAt: 'desc' };

  const issues = await prisma.issue.findMany({
    where,
    orderBy,
    include: issueInclude,
  });

  return NextResponse.json(issues);
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const contentType = req.headers.get('content-type') || '';

    let title: string, description: string, category: string, location: string, priority: string | undefined;
    let imageFiles: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      title = formData.get('title') as string;
      description = formData.get('description') as string;
      category = formData.get('category') as string;
      location = formData.get('location') as string;
      priority = (formData.get('priority') as string) || undefined;
      imageFiles = formData.getAll('images') as File[];
    } else {
      const body = await req.json();
      title = body.title;
      description = body.description;
      category = body.category;
      location = body.location;
      priority = body.priority;
    }

    const validated = CreateIssueSchema.parse({ title, description, category, location, priority });

    let assignedDepartmentId: string | undefined = undefined;
    let initialStatus = 'REPORTED';

    const targetDeptNames = categoryToDeptName[validated.category] || [];
    if (targetDeptNames.length > 0) {
      const departments = await prisma.department.findMany({
        where: { isOperational: true },
      });
      const match = departments.find((d) =>
        targetDeptNames.some((name) => d.name.toLowerCase() === name.toLowerCase())
      );
      if (match) {
        assignedDepartmentId = match.id;
        initialStatus = 'ASSIGNED';
      }
    }

    const newIssue = await prisma.issue.create({
      data: {
        title: validated.title,
        description: validated.description,
        category: validated.category as any,
        location: validated.location,
        priority: (validated.priority || 'MEDIUM') as any,
        authorId: user.id,
        affectedStudentsCount: 0,
        supportVotesCount: 0,
        impactLevel: ImpactLevel.LOW,
        status: initialStatus as any,
        assignedDepartmentId,
      },
      include: issueInclude,
    });

    const countValidation = validateImageCount(imageFiles);
    if (!countValidation.valid) {
      return NextResponse.json({ message: countValidation.error }, { status: 400 });
    }

    if (imageFiles.length > 0) {
      const uploadPromises = imageFiles
        .filter((file) => file && file.size > 0)
        .map(async (file) => {
          const v = validateImageFile(file);
          if (!v.valid) throw new Error(v.error);
          const bytes = await file.arrayBuffer();
          const buffer = Buffer.from(bytes);
          return uploadImageBuffer(buffer, 'smart-campus/issues');
        });

      const uploadResults = await Promise.all(uploadPromises);

      await Promise.all(
        uploadResults.map((result) =>
          prisma.issueImage.create({
            data: {
              secure_url: result.url,
              public_id: result.publicId,
              issueId: newIssue.id,
            },
          })
        )
      );
    }

    const issueWithImages = await prisma.issue.findUnique({
      where: { id: newIssue.id },
      include: issueInclude,
    });

    await notifyAdmins(`A new issue "${newIssue.title}" has been reported.`, newIssue.id);

    if (assignedDepartmentId) {
      await notifyDepartmentManagers(
        assignedDepartmentId,
        `A new issue "${newIssue.title}" has been routed to your department.`,
        newIssue.id
      );
    }

    return NextResponse.json(issueWithImages, { status: 201 });
  } catch (error: any) {
    if (error?.name === 'ZodError') {
      return NextResponse.json({ message: 'Validation failed', errors: error.errors }, { status: 400 });
    }
    return NextResponse.json({ message: error.message || 'Failed to create issue' }, { status: 500 });
  }
}
