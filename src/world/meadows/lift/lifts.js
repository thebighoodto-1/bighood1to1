// The lifts that are built. `map` is the name in the map data; sizes in metres and seconds.
export const LIFTS = [
  // Leitner-Poma six-pack: 19 towers, about 3,600 riders an hour
  { map: 'Mount Hood Express', sign: 'Mt. Hood Express', seats: 6, speed: 5.08, interval: 6, gauge: 3.1, towers: 19, roof: 0x2a2422 },
  // Poma high-speed quad from 1998: about 88 chairs
  { map: 'Shooting Star Express', sign: 'Shooting Star Express', seats: 4, speed: 5.3, interval: 6, gauge: 2.6, towers: 14, roof: 0x1f3a5c },
  // Poma high-speed quad: stations inside buildings with short Poma hoods, snowshed on top, braced towers, chair parking rails
  { map: 'Cascade Express', sign: 'Cascade Express', seats: 4, speed: 5.0, interval: 6, gauge: 2.6, towers: 18, roof: 0x2b333a, house: true },
];
