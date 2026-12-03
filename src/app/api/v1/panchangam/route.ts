import { NextRequest, NextResponse } from 'next/server';
import { computePanchangam } from '@/lib/vedic/panchangam';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const lat = Number(sp.get('lat') || 13.0827); // Default Chennai
    const lng = Number(sp.get('lng') || 80.2707);
    const timezone = sp.get('tz') || 'Asia/Kolkata';
    const today = new Date().toISOString().slice(0, 10);
    const dateStr = sp.get('date') || today;

    const result = computePanchangam(dateStr, lat, lng, timezone);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
