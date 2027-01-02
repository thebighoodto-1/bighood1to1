// The ski runs from the map data and how each is kept. Pure, so the background builder can grow the same forest.
// Difficulty and grooming come from the map where it says; otherwise greens and blues are groomed and blacks are not.
// Double blacks are left exactly as the mountain made them: no grooming, no tracks, no tree cutting.
export function inPolygon(p, x, z) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside;
  return inside;
}
const LEVEL = { novice: 'green', easy: 'green', intermediate: 'blue', advanced: 'black', expert: 'double', extreme: 'double', freeride: 'park' };
export const isDouble = difficulty => LEVEL[difficulty] === 'double';

/** Share of a line that runs through mapped forest. */
function wooded(line, woods) {
  let hits = 0, n = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], steps = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 20));
    for (let k = 0; k < steps; k++, n++) { const x = ax + (bx - ax) * k / steps, z = az + (bz - az) * k / steps; if (woods.some(w => inPolygon(w, x, z))) hits++; }
  }
  return n ? hits / n : 0;
}

/** Runs OpenStreetMap tags as lit (lit=yes or piste:lit=yes, read 2027-01-02). All of them hang off the lifts that run at night. */
const LIT = new Set(['w100704920', 'w114310855', 'w1228346639', 'w1378188214', 'w1378188217', 'w1378188218', 'w1378188221', 'w51653996', 'w51654088', 'w51654089', 'w51654095', 'w51654098', 'w51654102',
  'w51654103', 'w52559599', 'w52559601', 'w88162263', 'w92637481', 'w91521613', 'w92637482', 'w151320139', 'w151320144', 'w152946193', 'w94499129', 'w153517499']);

export function classifyRuns(osm) {
  return (osm?.runs || []).map(r => {
    const level = LEVEL[r.difficulty] || 'blue';
    const groomed = level !== 'double' && (r.grooming === 'classic' || (!r.grooming && level !== 'black'));
    const gladed = level === 'black' && !groomed && (/wood|glade|stump/i.test(r.name) || wooded(r.line, osm.woods || []) >= 0.45);
    return { id: r.id, lit: LIT.has(r.id), name: r.name, level, groomed, gladed, line: r.line, half: gladed ? 22 : level === 'blue' ? 18 : 14 };
  });
}
