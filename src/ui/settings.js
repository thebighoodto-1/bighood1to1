// What the player has chosen about the screen, remembered between visits.
const KEY = 'screen', chosen = { mph: true, mini: true, perf: false, torch: true, music: 0.7 }, listeners = [];
try { const was = JSON.parse(localStorage.getItem(KEY)); for (const k in chosen) if (typeof was?.[k] === typeof chosen[k]) chosen[k] = was[k]; } catch { /* private window, or not a browser */ }

export const settings = chosen;
export function choose(key, value) { chosen[key] = value; try { localStorage.setItem(KEY, JSON.stringify(chosen)); } catch { /* private window */ } for (const fn of listeners) fn(); }
export const onChoice = fn => { listeners.push(fn); fn(); };
