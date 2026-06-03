import { NextResponse } from 'next/server';
import { dbService } from '@/lib/db-service';

export const revalidate = 0;

export async function GET() {
  try {
    const products = await dbService.getProducts();
    return NextResponse.json({ success: true, products }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e.message || 'Failed to fetch products' }, { status: 500 });
  }
}
