import { NextResponse } from 'next/server';
import { listDynamicCategories } from '@/features/issues/utils/category-service';

export async function GET() {
  try {
    const data = await listDynamicCategories();
    return NextResponse.json(data, {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Failed to fetch dynamic issue categories:', error);
    return NextResponse.json(
      { message: 'Failed to load issue categories' },
      { status: 500 }
    );
  }
}
