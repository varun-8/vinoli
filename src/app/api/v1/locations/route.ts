import { NextRequest, NextResponse } from 'next/server';
import { POPULAR_CITIES } from '@/lib/vedic/constants';

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') || '').trim();
  const limit = Math.min(Number(req.nextUrl.searchParams.get('limit') || 6), 10);

  if (!q) {
    return NextResponse.json({ results: POPULAR_CITIES.slice(0, limit), source: 'cache' });
  }

  const localMatches = POPULAR_CITIES.filter((c) =>
    c.label.toLowerCase().includes(q.toLowerCase())
  ).slice(0, limit);

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=${limit}&language=en&format=json`;
    const res = await fetch(url, { next: { revalidate: 86400 } });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        const mapped = data.results.map(
          (item: {
            name: string;
            admin1?: string;
            country?: string;
            latitude: number;
            longitude: number;
            timezone?: string;
          }) => ({
            label: [item.name, item.admin1, item.country].filter(Boolean).join(', '),
            lat: Number(item.latitude.toFixed(4)),
            lng: Number(item.longitude.toFixed(4)),
            timezone: item.timezone || 'Asia/Kolkata',
          })
        );
        return NextResponse.json({ results: mapped, source: 'open-meteo' });
      }
    }
  } catch {
    // Fall back to local city list gracefully
  }

  return NextResponse.json({ results: localMatches, source: 'fallback' });
}
