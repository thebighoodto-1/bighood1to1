// Notices when the graphics card suddenly takes far longer over the same kind of picture, and gives it a moment's rest.
// Seen on the owner's Mac (v69): 17 ms a frame became 57 and stayed there until the drawing paused for half a second. So: notice within
// about a second, try the shortest rest first, remember the length that works, and leave the game alone if resting does not help.
const RESTS = [120, 250, 500], RECENT = 8; // ms; frames looked at
const WORSE = 1.7, SLOW = 40; // times as long as usual, and under 25 fps
const APART = 4000, RELAPSE = 8000, LEAVE = 20000; // ms: between rests; a rest that lasted less than this was too short; after resting failed
const middle = a => [...a].sort((x, y) => x - y)[a.length >> 1];

/** rest(ms) makes the game stand still and draw nothing for that long. */
export function createStall(rest) {
  let gaps = [], cards = [], usual = null, step = 0, trying = -1, started = 0, rested = -Infinity, again = -Infinity, leave = LEAVE, seen = null, times = 0, waiting = false, line = '';
  const slow = () => {
    if (!usual || gaps.length < RECENT) return false;
    const card = cards[cards.length - 1]; // where it is measured, the card itself must be the slow part
    return middle(gaps) > Math.max(SLOW, usual.gap * WORSE) && (card == null || usual.card == null || card > usual.card * WORSE);
  };
  const go = now => { rested = now; gaps = []; cards = []; rest(RESTS[trying]); };
  return {
    get line() { return line; },
    /** True while a slowdown is being dealt with: no time to judge the machine or its sharpness. */
    get busy() { return trying >= 0 || waiting; },
    /** Forget the last few frames: a pause or a new place says nothing. */
    clear() { gaps = []; cards = []; },
    /** Once a frame. card = the latest graphics time, or null. Returns 'rest', 'helped' or 'failed' when something happens. */
    frame(now, gap, card) {
      gaps.push(gap); if (gaps.length > RECENT) gaps.shift();
      if (card != null) { cards.push(card); if (cards.length > RECENT) cards.shift(); }
      waiting = false;
      if (gaps.length < RECENT) return '';
      if (trying >= 0) { // has the last rest worked?
        if (!slow()) { step = trying; trying = -1; times++; leave = LEAVE; line = `graphics slowed down ${times} time${times > 1 ? 's' : ''} (${seen}); a ${RESTS[step]} ms rest put it right`; return 'helped'; }
        if (++trying < RESTS.length) { go(now); return 'rest'; }
        trying = -1; again = now + leave; leave *= 2; line = `graphics slowed down (${seen}); resting did not help`; return 'failed';
      }
      if (!slow()) { if (middle(gaps) < SLOW) { const c = cards.length ? middle(cards) : null, k = usual ? 0.03 : 1; usual = { gap: (usual?.gap ?? 0) * (1 - k) + middle(gaps) * k, card: c == null ? usual?.card ?? null : (usual?.card ?? c) * (1 - k) + c * k }; } return ''; }
      if (now < again) return '';
      if (now < rested + APART) { waiting = true; return ''; }
      const c = cards[cards.length - 1]; seen = `${c != null && usual.card != null ? `${usual.card.toFixed(0)} → ${c.toFixed(0)} ms on the card, ` : ''}${(1000 / usual.gap).toFixed(0)} → ${(1000 / middle(gaps)).toFixed(0)} fps${started ? `, ${((now - started) / 1000).toFixed(0)} s after the last` : ''}`;
      trying = again > 0 && leave > LEAVE ? RESTS.length - 1 : now - rested < RELAPSE ? Math.min(RESTS.length - 1, step + 1) : step; // (after a failure only the longest is worth trying)
      started = now; go(now); return 'rest';
    },
  };
}
