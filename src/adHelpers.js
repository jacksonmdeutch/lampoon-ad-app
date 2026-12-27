// Reads the free-text ad sizes people type ("1x 1/2 pg color", "Back Cover").
export function adShape(size = '') {
  const s = size.toLowerCase();
  if (/spread|centerfold/.test(s)) return 'spread';
  if (/1\s*\/\s*2|½|half/.test(s)) return 'half';
  if (/1\s*\/\s*4|¼|quarter/.test(s)) return 'quarter';
  if (/full|cover|\bpage\b|\bpg\b/.test(s)) return 'full';
  return 'unknown';
}

export const isLink = value => /^https?:\/\//i.test(value || '');

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
