export function isChartScreen(segments: readonly string[]): boolean {
  const screen = segments[0];
  return screen === 'jathagam-detail' || screen === 'charts' || screen === 'canvas'
    || (screen === '(tabs)' && segments[1] === 'jathagam');
}

export function recentChart<T extends { id: string }>(profiles: readonly T[], id: string | null): T | undefined {
  return id && id !== 'sample-aditya' ? profiles.find((profile) => profile.id === id) : undefined;
}
