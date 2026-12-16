// Compare only primary work: secondary credit must not select a different split day.
// A day explaining a strict superset of today's primary muscles is a better fit
// than two partial days which merely overlap it (e.g. Back+Biceps vs Chest+Back).
export function sessionCandidates(candidates, primaryVolume) {
  const matched = c => [...new Set(c.muscles)].filter(m => (primaryVolume[m] || 0) > 0);
  return candidates.filter(candidate => {
    const own = matched(candidate);
    if (!own.length) return false;
    return !candidates.some(other => {
      const theirs = matched(other);
      return theirs.length > own.length && own.every(m => theirs.includes(m));
    });
  });
}
