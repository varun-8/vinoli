/** Saved charts are stored newest first. Pin one owner without disturbing that order. */
export function chartProfileRoster<T extends { id: string; relation: string }>(profiles: readonly T[]) {
  const owner = profiles.find((profile) => profile.relation === 'self' && profile.id !== 'sample-aditya');
  return { owner, profiles: owner ? [owner, ...profiles.filter((profile) => profile.id !== owner.id)] : [...profiles] };
}
