import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { uploadImageBuffer } from '@/lib/cloudinary';
import { notifyAdmins, notifyDepartmentManagers } from '@/lib/notifications';
import { IMPACT_LEVEL_RANK } from '@/lib/impact-utils';
import { CreateIssueSchema } from '@/shared';
import {
  UploadValidationError,
  validateImageBuffer,
  validateIssueImageFiles,
} from '@/lib/upload-validation';

const issueInclude = {
  author: { select: { name: true, email: true } },
  assignedDepartment: true,
  assignedStaff: { select: { id: true, name: true, email: true } },
  upvotes: true,
  images: true,
};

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

  const where: Record<string, unknown> = {};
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

  const orderBy = isValidSortBy(sortBy)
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
  if (user.role !== 'STUDENT') {
    return NextResponse.json({ message: 'Only students can report new issues.' }, { status: 403 });
  }

  try {
    const contentType = req.headers.get('content-type') || '';

    let title: string, description: string, category: string, location: string, priority: string | undefined;
    let latitude: string | number | undefined;
    let longitude: string | number | undefined;
    let imageFiles: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      title = formData.get('title') as string;
      description = formData.get('description') as string;
      category = formData.get('category') as string;
      location = formData.get('location') as string;
      priority = (formData.get('priority') as string) || undefined;
      latitude = (formData.get('latitude') as string) || undefined;
      longitude = (formData.get('longitude') as string) || undefined;
      imageFiles = formData.getAll('images') as File[];
    } else {
      const body = await req.json();
      title = body.title;
      description = body.description;
      category = body.category;
      location = body.location;
      priority = body.priority;
      latitude = body.latitude;
      longitude = body.longitude;
    }

    const validated = CreateIssueSchema.parse({ title, description, category, location, priority, latitude, longitude });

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
        latitude: validated.latitude,
        longitude: validated.longitude,
        priority: (validated.priority || 'MEDIUM') as any,
        authorId: user.id,
        affectedStudentsCount: 0,
        supportVotesCount: 0,
        impactLevel: 'LOW' as const,
        status: initialStatus as any,
        assignedDepartmentId,
      },
      include: issueInclude,
    });

    if (imageFiles.length > 0) {
      // Validates count, per-file MIME/size, then content is verified below.
      const validImageFiles = validateIssueImageFiles(imageFiles);
      const uploadPromises = validImageFiles
        .map(async (file, index) => {
          const bytes = await file.arrayBuffer();
          const buffer = Buffer.from(bytes);
          // Content sniffing: bytes must be a real image matching the declared type.
          validateImageBuffer(buffer, {
            declaredMimeType: file.type,
            fieldName: `Image ${index + 1}`,
          });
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
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    if (error?.name === 'ZodError') {
      return NextResponse.json({ message: 'Validation failed', errors: error.errors }, { status: 400 });
    }
    return NextResponse.json({ message: error.message || 'Failed to create issue' }, { status: 500 });
  }
}
