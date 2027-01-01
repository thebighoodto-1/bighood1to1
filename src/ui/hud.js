// Speed and trick readout.
const MARK = { green: '●', blue: '■', black: '◆', double: '◆◆', park: '⬭' };
const runLabel = r => `${MARK[r.level]} ${r.name || 'Unnamed run'} (${r.level === 'double' ? 'untouched' : r.gladed ? 'glade' : r.groomed ? 'groomed' : 'ungroomed'})`;

export function createHud(el, world) {
  let best = 0;
  return {
    update(s) {
      if (!s.grounded) best = Math.max(best, s.air);
      el.innerHTML = `v65 · ${world.name}${s.run ? ' · ' + runLabel(s.run) : ''} · ${(Math.hypot(...s.v) * 3.6).toFixed(0)} km/h · ${world.core ? Math.round((s.p[1] + 1640) / 0.3048).toLocaleString('en-US') + ' ft · ' : ''}air ${s.air.toFixed(2)} s (best ${best.toFixed(2)}) · spin ${Math.abs(s.spin * 57.3).toFixed(0)}° · flip ${Math.abs(s.flip * 57.3).toFixed(0)}°${s.hint ? '<br><b>' + s.hint + '</b>' : ''}${s.crashed ? '<br><b>Crashed. Press R to get up.</b>' : ''}`;
    },
  };
}
