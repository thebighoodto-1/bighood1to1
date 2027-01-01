// Where trees turn white: green below 6,200 ft, snow-covered above 6,600 ft, one smooth climb between. Everything that draws
// forest (each detail level, and the distant canopy painted on the ground) uses this, by real height above the sea.
const FOOT = 0.3048, ORIGIN_ELEV = 1640;
export const SNOW_FROM = 6200 * FOOT, SNOW_FULL = 6600 * FOOT; // metres above the sea
/** 0 = plain green, 1 = loaded with snow, at this height above the sea in metres. */
export const snowLoad = elev => { const t = Math.min(1, Math.max(0, (elev - SNOW_FROM) / (SNOW_FULL - SNOW_FROM))); return t * t * (3 - 2 * t); };
/** The same as shader text: snowLine(y) for a world height (y = 0 at the lodge). */
export const SNOWLINE = `float snowLine(float y) { return smoothstep(${(SNOW_FROM - ORIGIN_ELEV).toFixed(2)}, ${(SNOW_FULL - ORIGIN_ELEV).toFixed(2)}, y); }`;
/** Snow lying on needles, linear colour. */
export const SNOW_ON_TREES = 'vec3(0.80, 0.85, 0.92)';
