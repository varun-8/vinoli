import { NextRequest, NextResponse } from 'next/server';
import { computeLiveTransits } from '@/lib/vedic/chart';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const moonSign = Number(sp.get('moonSign') ?? 5); // Virgo default
    const lagnaSign = Number(sp.get('lagnaSign') ?? 3); // Cancer default
    const transits = computeLiveTransits(moonSign, lagnaSign, new Date());
    return NextResponse.json({
      asOfIso: new Date().toISOString(),
      moonSign,
      lagnaSign,
      transits,
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
