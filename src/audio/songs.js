// The songs, all by HoliznaCC0 and given to the public domain (CC0 1.0), from https://freemusicarchive.org/music/holiznacc0/ :
// the first four from the album Winter Lofi, the rest from Public Domain Lofi. tools/bake-music.sh made the files in public/music.
const song = (file, name) => ({ file, name, by: 'HoliznaCC0' });
/** Skiing has the songs with more of a beat, the chair the gentle ones. The first one also plays while the mountain loads. */
export const SONGS = {
  ski: [song('first-snow', 'First Snow'), song('2-hour-delay', '2 Hour Delay'), song('snow-drift', 'Snow Drift'), song('walking-away', 'Walking Away'), song('dreamy-reverie', 'Dreamy Reverie'), song('projector-screen', 'Projector Screen')],
  lift: [song('fire-place', 'Fire Place'), song('calm-currents', 'Calm Currents'), song('into-the-mist', 'Into the Mist'), song('peaceful-drift', 'Peaceful Drift')],
};
