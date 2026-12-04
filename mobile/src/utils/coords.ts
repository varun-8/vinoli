/** "13.08°N, 80.27°E" — hemisphere-aware (negative latitude = S, negative longitude = W). */
export function fmtCoord(lat: number, lng: number): string {
  return `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(2)}°${lng >= 0 ? 'E' : 'W'}`;
}
