// The lifts that are built. `map` is the name in the map data; sizes in metres and seconds.
// chair / hood pick each lift's own shapes; seat is its cushion colour.
export const LIFTS = [
  // Leitner-Poma six-pack, 2023: 19 towers, about 3,600 riders an hour
  { map: 'Mount Hood Express', sign: 'Mt. Hood Express', seats: 6, speed: 5.08, interval: 6, gauge: 3.1, towers: 19, tower: 'truss', lamps: 5, roof: 0x2a2422, chair: 'six', hood: 'lpa6', seat: 0x17191c },
  // Poma quad, 1998: Challenger terminals, Omega chairs, about 88 of them
  { map: 'Shooting Star Express', sign: 'Shooting Star Express', seats: 4, speed: 5.3, interval: 6, gauge: 2.6, towers: 15, tube: 0x1b1c1e, pads: { 1: 0xd9a514 }, roof: 0x1f3a5c, chair: 'omega', hood: 'challenger', seat: 0x121315 },
  // Poma quad, 1993: stations inside buildings with short hoods, arched chairs, chair parking rails
  { map: 'Cascade Express', sign: 'Cascade Express', seats: 4, speed: 5.0, interval: 6, gauge: 2.6, towers: 18, tube: 0xa9afb3, roof: 0x2b333a, house: true, chair: 'arceaux', hood: 'challenger', seat: 0x0e0f11 },
  // Poma quad, 1995: 21 towers, about 102 arched chairs
  { map: 'Hood River Express', sign: 'Hood River Express', seats: 4, speed: 5.3, interval: 6.8, gauge: 2.6, towers: 21, tube: 0x1b1c1e, odd: { [-1]: 0xaeb3b6 }, roof: 0x5a2226, chair: 'arceauxPad', hood: 'competition', seat: 0x17263f },
  // Leitner-Poma quad, 2011: LPA terminals
  { map: 'Stadium Express', sign: 'Stadium Express', seats: 4, speed: 4.8, interval: 6.5, gauge: 2.6, towers: 10, roof: 0xc9ced3, chair: 'omegaPad', hood: 'lpa', seat: 0x181a1e },
  // Leitner-Poma quad, 2004
  { map: 'Vista Express', sign: 'Vista Express', seats: 4, speed: 5.5, interval: 6.5, gauge: 2.6, towers: 18, roof: 0x24473a, chair: 'omegaBack', hood: 'omegaLP', seat: 0x2a2d31 },
];
