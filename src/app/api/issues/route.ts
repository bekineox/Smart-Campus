import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';
import { IssueService, issueInclude } from '@/lib/services/issue.service';
import { UploadValidationError } from '@/lib/upload-validation';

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
    let payload: any = {};
    let imageFiles: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      payload = {
        title: formData.get('title') as string,
        description: formData.get('description') as string,
        category: formData.get('category') as string,
        location: formData.get('location') as string,
        priority: (formData.get('priority') as string) || undefined,
        latitude: (formData.get('latitude') as string) || undefined,
        longitude: (formData.get('longitude') as string) || undefined,
      };
      imageFiles = formData.getAll('images') as File[];
    } else {
      payload = await req.json();
    }

    const issueWithImages = await IssueService.createIssue(payload, user, imageFiles);

    return NextResponse.json(issueWithImages, { status: 201 });
  } catch (error: any) {
    if (error instanceof UploadValidationError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    if (error?.name === 'ZodError') {
      return NextResponse.json({ message: 'Validation failed', errors: error.errors }, { status: 400 });
    }
    if (error?.status === 403) {
      return NextResponse.json({ message: error.message }, { status: 403 });
    }
    return NextResponse.json({ message: error.message || 'Failed to create issue' }, { status: 500 });
  }
}
