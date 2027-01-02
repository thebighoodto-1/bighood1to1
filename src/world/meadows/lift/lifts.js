// The lifts that are built. `map` is the name in the map data; sizes in metres and seconds.
// hood = the maker's terminal, site = what stands around its stations, tower = the head's design, tube = the masts' paint,
// drive = the end with the motor, chair = the chair's shape, seat = its cushions, ring = [bottom, top] stations with an outrigger rail.
// night = runs until about 9 PM (the resort's own hours, read 2027-01-02); at ?sky=night the others stand still.
// Matched to photographs of each lift (liftblog.com). Key 6 uses the second entry, so add new ones at the end.
export const LIFTS = [
  // Leitner-Poma six-pack, 2023: 19 towers, about 3,600 riders an hour; floodlit at the top
  { map: 'Mount Hood Express', night: true, sign: 'Mt. Hood Express', seats: 6, speed: 5.08, interval: 6, gauge: 3.1, towers: 19, tower: 'truss', lamps: 5, drive: 'top', hood: 'lpa6', site: 'hood', ring: [1, 1], chair: 'six', seat: 0x17191c },
  // Poma quad, 1998: Challenger terminals, Omega chairs, about 88 of them; black masts
  { map: 'Shooting Star Express', sign: 'Shooting Star Express', seats: 4, speed: 5.3, interval: 6, gauge: 2.6, towers: 15, tube: 0x1b1c1e, pads: { 1: 0xd9a514 }, drive: 'top', hood: 'challenger', site: 'star', ring: [1, 0], chair: 'omega', seat: 0x121315 },
  // Poma quad, 1993: stations inside buildings round a low steel box, arched chairs, chair parking in the lower building
  { map: 'Cascade Express', sign: 'Cascade Express', seats: 4, speed: 5.0, interval: 6, gauge: 2.6, towers: 18, tube: 0xa9afb3, drive: 'bottom', house: true, hood: 'box', site: 'cascade', chair: 'arceaux', seat: 0x0e0f11 },
  // Poma quad, 1995: 21 towers, about 102 arched chairs; black masts but for the last
  { map: 'Hood River Express', sign: 'Hood River Express', seats: 4, speed: 5.3, interval: 6.8, gauge: 2.6, towers: 21, tube: 0x1b1c1e, odd: { [-1]: 0xaeb3b6 }, drive: 'top', hood: 'challenger', site: 'river', ring: [0, 1], chair: 'arceauxPad', seat: 0x17191c },
  // Leitner-Poma quad, 2011: LPA terminals
  { map: 'Stadium Express', night: true, sign: 'Stadium Express', seats: 4, speed: 4.8, interval: 6.5, gauge: 2.6, towers: 10, drive: 'bottom', hood: 'lpa', site: 'stadium', chair: 'omegaPad', seat: 0x181a1e },
  // Leitner-Poma quad, 2004: Omega terminals, chairs parked on a loop behind the lower one
  { map: 'Vista Express', sign: 'Vista Express', seats: 4, speed: 5.5, interval: 6.5, gauge: 2.6, towers: 18, drive: 'bottom', hood: 'omega', site: 'vista', chair: 'omegaBack', seat: 0x2a2d31 },
  // The older lifts never let go of the rope (fixed): one speed all the way round, stations.js instead of a hood. hang = rope to seat,
  // high = towers above the snow, flat = where the rope leaves the level at each end, load and unload = metres from the wheel,
  // ramp = a wooden ramp at the top, in metres from the wheel (z towards the line), rise = how far it comes down. Numbers from Liftblog's table.
  // Skytrac quad, 2017: 43 chairs, a bottom station that climbs its own column, a loading carpet
  { map: 'Buttercup', night: true, sign: 'Buttercup', fixed: true, seats: 4, speed: 2.0, interval: 6.97, gauge: 2.3, towers: 5, tower: 'skytrac', wires: 1, drive: 'top', site: 'buttercup', hang: 3.2, high: 9.5, flat: [6.4, 7.6], load: 3, unload: 4.5, chair: 'skytrac' },
  // Doppelmayr double, 1972: centre-pole chairs with teal slats, a concrete shed below and a ramp on stilts on top
  { map: 'Daisy', night: true, sign: 'Daisy', fixed: true, seats: 2, speed: 2.54, interval: 4.46, gauge: 1.9, towers: 15, tower: 'doppel', mast: 'square', tube: 0x15181b, wires: 1, drive: 'bottom', site: 'daisy', hang: 3.0, high: 10, flat: [8, 11], knee: [false, true], load: 4, unload: 4.5, back: 15, ramp: { x0: -4.2, x1: 4.2, z0: 8.6, z1: -1, z2: -14, rise: 3.4 }, chair: 'centre', seat: 0x4fae9f },
  // Riblet double, 1969: a drive inside an A-frame, bail chairs since 2007
  { map: 'Easy Rider', night: true, sign: 'Easy Rider', fixed: true, seats: 2, speed: 2.29, interval: 6, gauge: 1.85, towers: 11, tower: 'riblet', slim: 0.74, tube: 0x17191c, wires: 1, lamps: [1, 3, 5, 10], drive: 'bottom', site: 'easy', hang: 3.0, high: 8.6, flat: [18, 11], knee: [false, true], load: 13, back: 6, unload: 5, turn: 0.8, chair: 'bail', seat: 0xb9c0c4 },
  // Yan double, 1977, moved here from Hood River Meadows in 1996: a black box on one fat column on top
  { map: 'Heather', sign: 'Heather Canyon', fixed: true, seats: 2, speed: 2.38, interval: 5.6, gauge: 1.85, towers: 17, tower: 'yan', tube: 0x141619, wires: 1, drive: 'top', site: 'heather', hang: 3.0, high: 10.5, flat: [9.5, 6.4], load: 3.5, unload: 4.5, chair: 'yan', seat: 0x1b1d1f },
  // Riblet double, 1967, with a Yan drive from 1979: retired in April 2025. The chairs are gone, the rest still stands (rope included: owner). It is no longer in the
  // map data: this is the line as OpenStreetMap had it until then. arc = the row of towers that bends the rope over the brow.
  { map: 'Blue', sign: 'Blue', fixed: true, retired: 2025, seats: 2, speed: 2.54, interval: 5, gauge: 1.85, towers: 28, tower: 'riblet', oval: true, wires: 1, slim: 0.8, tube: 0x16181c, lamps: [22, 27], drive: 'bottom', site: 'blue', hang: 3.0, high: 9, flat: [15, 19], knee: [false, true], load: 4, unload: 14, arc: [72, 40, 7], ramp: { x0: 0.75, x1: 5.9, z0: 18, z1: 12.5, z2: -1.5, rise: 4.3 }, chair: 'bail',
    path: [[-119.7, -173.9], [-143.9, -236.4], [-166.7, -295], [-200.8, -382.9], [-231.2, -461.1], [-250.5, -510.8], [-290.8, -614.5], [-358.4, -788.6], [-410.3, -922.2], [-476.3, -1092.1], [-489.4, -1125.8], [-541.6, -1260.2], [-557.5, -1301.1]] },
];
/** The map data with the lifts it no longer has put back, so trees, runs, rocks and the trail map all know about them. */
export function withRetired(osm) {
  for (const { map, path, seats } of LIFTS) if (path && osm?.lifts && !osm.lifts.some(l => l.name === map)) { let s = 0; const at = path.map(([x, z], i) => ({ x, z, s: i ? (s += Math.hypot(x - path[i - 1][0], z - path[i - 1][1])) : 0 })); osm.lifts.push({ id: 'retired ' + map, name: map, type: 'chair_lift', occupancy: seats, line: path, pylons: at.slice(1, -1), terminals: [], length: s }); }
  return osm;
}
