export type DayMarker = 'holiday' | 'festival' | 'caution' | 'observance';

export function chooseDayMarker({ holiday, festival, personalAlert, observance }: {
  holiday: boolean;
  festival: boolean;
  personalAlert: boolean;
  observance: boolean;
}): DayMarker | null {
  if (holiday) return 'holiday';
  if (festival) return 'festival';
  if (personalAlert) return 'caution';
  if (observance) return 'observance';
  return null;
}
