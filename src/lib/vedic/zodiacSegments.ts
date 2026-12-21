/** Tolerance in segment units, only to repair floating-point noise at exact boundaries. */
export function snapSegmentBoundary(units: number): number {
  const boundary = Math.round(units);
  return Math.abs(units - boundary) <= 1e-12 ? boundary : units;
}

export function zodiacLongitude(longitude: number): number {
  if (!Number.isFinite(longitude)) throw new RangeError('Zodiac longitude must be finite');
  const remainder = longitude % 360;
  return remainder < 0 ? (remainder + 360) % 360 : remainder || 0;
}

/** Use one coordinate for the star, pada, and remaining Vimshottari fraction. */
export function nakshatraAtLongitude(longitude: number) {
  const units = snapSegmentBoundary(zodiacLongitude(longitude) * 108 / 360) % 108;
  return {
    index: Math.floor(units / 4),
    pada: (Math.floor(units) % 4) + 1,
    remaining: 1 - (units % 4) / 4,
  };
}
