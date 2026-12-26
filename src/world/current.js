// The loaded world. Physics, rider, effects and camera all read the ground through this.
// A world has: height(x, z), surface(x, z, y) -> { h, f, off }, normal(x, z), featureNormal, hop(x, z), speedLimit, spawns[]
export let world = null;
export const setWorld = w => (world = w);
