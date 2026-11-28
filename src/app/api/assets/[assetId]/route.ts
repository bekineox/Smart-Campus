import { NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth';
import {
  CampusAssetServiceError,
  deleteCampusAsset,
} from '@/features/issues/services/campus-asset.service';

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ assetId: string }> }
) {
  const user = await getAuthUser(req);
  if (!user) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
  }

  const { assetId } = await params;

  try {
    await deleteCampusAsset(user, assetId, req);
    return NextResponse.json({ deleted: true, assetId });
  } catch (error) {
    if (error instanceof CampusAssetServiceError) {
      return NextResponse.json({ message: error.message }, { status: error.status });
    }
    console.error('Failed to delete campus asset:', error);
    return NextResponse.json({ message: 'Failed to delete campus asset' }, { status: 500 });
  }
}
