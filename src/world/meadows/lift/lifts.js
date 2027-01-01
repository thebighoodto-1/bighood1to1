// The lifts that are built. `map` is the name in the map data; sizes in metres and seconds.
// hood = the maker's terminal, site = what stands around its stations, tower = the head's design, tube = the masts' paint,
// drive = the end with the motor, chair = the chair's shape, seat = its cushions, ring = [bottom, top] stations with an outrigger rail.
// Matched to photographs of each lift (liftblog.com). Key 6 uses the second entry, so add new ones at the end.
export const LIFTS = [
  // Leitner-Poma six-pack, 2023: 19 towers, about 3,600 riders an hour; floodlit at the top
  { map: 'Mount Hood Express', sign: 'Mt. Hood Express', seats: 6, speed: 5.08, interval: 6, gauge: 3.1, towers: 19, tower: 'truss', lamps: 5, drive: 'top', hood: 'lpa6', site: 'hood', ring: [1, 1], chair: 'six', seat: 0x17191c },
  // Poma quad, 1998: Challenger terminals, Omega chairs, about 88 of them; black masts
  { map: 'Shooting Star Express', sign: 'Shooting Star Express', seats: 4, speed: 5.3, interval: 6, gauge: 2.6, towers: 15, tube: 0x1b1c1e, pads: { 1: 0xd9a514 }, drive: 'top', hood: 'challenger', site: 'star', ring: [1, 0], chair: 'omega', seat: 0x121315 },
  // Poma quad, 1993: stations inside buildings round a low steel box, arched chairs, chair parking in the lower building
  { map: 'Cascade Express', sign: 'Cascade Express', seats: 4, speed: 5.0, interval: 6, gauge: 2.6, towers: 18, tube: 0xa9afb3, drive: 'bottom', house: true, hood: 'box', site: 'cascade', chair: 'arceaux', seat: 0x0e0f11 },
  // Poma quad, 1995: 21 towers, about 102 arched chairs; black masts but for the last
  { map: 'Hood River Express', sign: 'Hood River Express', seats: 4, speed: 5.3, interval: 6.8, gauge: 2.6, towers: 21, tube: 0x1b1c1e, odd: { [-1]: 0xaeb3b6 }, drive: 'top', hood: 'challenger', site: 'river', ring: [0, 1], chair: 'arceauxPad', seat: 0x17191c },
  // Leitner-Poma quad, 2011: LPA terminals
  { map: 'Stadium Express', sign: 'Stadium Express', seats: 4, speed: 4.8, interval: 6.5, gauge: 2.6, towers: 10, drive: 'bottom', hood: 'lpa', site: 'stadium', chair: 'omegaPad', seat: 0x181a1e },
  // Leitner-Poma quad, 2004: Omega terminals, chairs parked on a loop behind the lower one
  { map: 'Vista Express', sign: 'Vista Express', seats: 4, speed: 5.5, interval: 6.5, gauge: 2.6, towers: 18, drive: 'bottom', hood: 'omega', site: 'vista', chair: 'omegaBack', seat: 0x2a2d31 },
];
