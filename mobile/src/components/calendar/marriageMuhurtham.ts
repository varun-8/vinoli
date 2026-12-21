import { findMuhurthamDays } from '../../vedic/muhurtham';

/** General date guidance at local sunrise; this does not identify personal wedding times. */
export function calendarMarriageMuhurtham(dateStr: string, lat: number, lng: number, timezone: string) {
  const [day] = findMuhurthamDays('marriage', dateStr, 1, lat, lng, timezone);
  return {
    favourable: day.rating === 'excellent' || day.rating === 'good',
    rating: day.rating,
    cautionTa: day.cautionTa,
    cautionEn: day.cautionEn,
  };
}
