// Old, untagged sets are deliberately kept in their own original-history profile.
export const ORIGINAL_GYM = "";
export const ALL_GYMS = "ALL";
export const ORIGINAL_GYM_LABEL = "Original / unassigned gym";

export function activeGymId(data) {
  const id = data.profile?.activeGymId || ORIGINAL_GYM;
  return (data.gyms || []).some(g => g.id === id) ? id : ORIGINAL_GYM;
}

export function matchesGym(entry, enabled, gymId) {
  return !enabled || gymId === ALL_GYMS || (entry.gym || ORIGINAL_GYM) === gymId;
}

export function gymLabel(gyms, id) {
  return (gyms || []).find(g => g.id === id)?.name || ORIGINAL_GYM_LABEL;
}
