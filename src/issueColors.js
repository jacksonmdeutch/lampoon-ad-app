// Each issue gets its own color. bg fills the band at the top of the page,
// type sits on it, and ink marks placed ads on white.
const NAMED = [
  [/matt/i, { bg: '#f2bd3d', type: '#8f1a14', ink: '#b3261e' }],
  [/sterling/i, { bg: '#27344a', type: '#e6ecf2', ink: '#3f5878' }],
  [/destination/i, { bg: '#e8642c', type: '#fff3d6', ink: '#c94d17' }],
  [/150/, { bg: '#f4b6c2', type: '#7a1f3d', ink: '#c2375f' }],
  [/commence|graduat/i, { bg: '#a51c30', type: '#fbe9dc', ink: '#a51c30' }],
  [/hamza/i, { bg: '#5b3b8c', type: '#f6d743', ink: '#5b3b8c' }],
  [/lauren/i, { bg: '#9fd0c7', type: '#0f4a45', ink: '#1a7a70' }],
  [/gunnar/i, { bg: '#1f5a3a', type: '#f3e3b0', ink: '#1f5a3a' }],
  [/southern/i, { bg: '#b9d3ee', type: '#1d3c78', ink: '#2d5cad' }],
];
const MORE = [
  { bg: '#12233f', type: '#f7a35c', ink: '#b4532a' },
  { bg: '#d9c7f0', type: '#4a2380', ink: '#6f3fb0' },
  { bg: '#c8d96f', type: '#34420a', ink: '#5f7514' },
];
export const PLAIN = { bg: '#f1e8d6', type: '#1c1c1c', ink: '#1c1c1c' };

export function colorsFor(issue, issues = []) {
  if (!issue) return PLAIN;
  const named = NAMED.find(([match]) => match.test(issue));
  if (named) return named[1];
  return MORE[Math.max(0, issues.indexOf(issue)) % MORE.length];
}

export const colorVars = ({ bg, type, ink }) => ({ '--bg': bg, '--type': type, '--accent': ink });
