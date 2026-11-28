import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { getAuthUser } from '@/lib/auth';
import {
  CampusAssetServiceError,
  listCampusAssets,
  upsertCampusAsset,
  UpsertCampusAssetSchema,
} from '@/features/issues/services/campus-asset.service';

export async function GET() {
  try {
    const data = await listCampusAssets();
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Failed to load campus assets:', error);
    return NextResponse.json({ message: 'Failed to load campus assets' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const validated = UpsertCampusAssetSchema.parse(body);
    const asset = await upsertCampusAsset(user, validated, req);
    return NextResponse.json(asset, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { message: 'Validation failed', errors: error.errors },
        { status: 400 }
      );
    }
    if (error instanceof CampusAssetServiceError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    console.error('Failed to save campus asset:', error);
    return NextResponse.json({ message: 'Failed to save campus asset' }, { status: 500 });
  }
}
