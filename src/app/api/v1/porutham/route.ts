import { NextRequest, NextResponse } from 'next/server';
import { BirthInput } from '@/lib/vedic/chart';
import { computeFullMarriageMatch, computeTenPorutham } from '@/lib/vedic/porutham';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Full Birth-Data Mode (DOB + TOB + Place)
    if (body.bride && body.groom) {
      const result = computeFullMarriageMatch(body.bride as BirthInput, body.groom as BirthInput);
      return NextResponse.json(result);
    }

    // Manual Nakshatra + Rasi Mode
    const { brideNakIdx, brideRasiIdx, groomNakIdx, groomRasiIdx } = body;
    if (
      typeof brideNakIdx !== 'number' ||
      typeof brideRasiIdx !== 'number' ||
      typeof groomNakIdx !== 'number' ||
      typeof groomRasiIdx !== 'number'
    ) {
      return NextResponse.json(
        { error: 'Provide either { bride, groom } birth inputs or numeric Nakshatra/Rasi indices' },
        { status: 400 }
      );
    }

    const result = computeTenPorutham(brideNakIdx, brideRasiIdx, groomNakIdx, groomRasiIdx);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
