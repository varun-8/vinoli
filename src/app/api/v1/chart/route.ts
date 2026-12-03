import { NextRequest, NextResponse } from 'next/server';
import { BirthInput, castBirthChart } from '@/lib/vedic/chart';

const SAMPLE_INPUT: BirthInput = {
  name: 'ஆதித்யா குருஜி (Aditya Guruji)',
  gender: 'male',
  date: '1991-08-14',
  time: '04:50',
  place: 'Madurai, Tamil Nadu, India',
  lat: 9.9252,
  lng: 78.1198,
  timezone: 'Asia/Kolkata',
  ayanamsa: 'lahiri',
};

export async function GET() {
  try {
    const result = castBirthChart(SAMPLE_INPUT);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<BirthInput>;
    if (!body.date || typeof body.lat !== 'number' || typeof body.lng !== 'number') {
      return NextResponse.json(
        { error: 'Missing required fields: date, lat, lng' },
        { status: 400 }
      );
    }

    const input: BirthInput = {
      name: body.name?.trim() || 'ஜாதகர்',
      gender: body.gender || 'other',
      date: body.date,
      time: body.time || '06:00',
      unknownTime: Boolean(body.unknownTime),
      place: body.place || 'Chennai, Tamil Nadu, India',
      lat: body.lat,
      lng: body.lng,
      timezone: body.timezone || 'Asia/Kolkata',
      ayanamsa: body.ayanamsa || 'lahiri',
    };

    const result = castBirthChart(input);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
