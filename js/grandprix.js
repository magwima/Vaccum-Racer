/* =====================================================================
   RACE DISPLAY EXTRAS: power-up slot, minimap, laps, missile warning, dust on the screen
   ===================================================================== */
const itemBox = $('itemBox'), itemIc = $('itemIc'), itemNm = $('itemNm'), tItem = $('tItem'), lapEl = $('lap'), mapEl = $('map'), warnEl = $('warn'), dustyEl = $('dusty');
let slotShown = null, mapBase = null, mapFor = 0, warnBeep = 0;
function showSlot(k, rolling) {
  const key = k + (rolling ? '~' : ''); if (slotShown === key) return; slotShown = key; const c = k ? ITEMS[k].c : '#56618a', svg = k ? itemIcon(k) : '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="12" height="14" rx="3" stroke-dasharray="3 3"/></svg>';
  itemBox.style.setProperty('--ic', c); tItem.style.setProperty('--ic', c); itemIc.innerHTML = svg; tItem.firstElementChild.innerHTML = svg; itemBox.classList.toggle('has', !!k && !rolling); tItem.classList.toggle('has', !!k && !rolling); itemNm.textContent = rolling ? '' : k ? ITEMS[k].s + ' · ' + keyName('item') : '';
}
/* The minimap is drawn once per track, then the racers go on top each frame */
function drawMapBase() {
  const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'), [x0, x1, z0, z1] = PATH.box, k = 256 / Math.max(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, P = (x, z) => [150 + (x - mx) * k, 150 + (z - mz) * k];
  const line = (pts, w, col, close) => { g.beginPath(); pts.forEach(p => g.lineTo(...p)); if (close) g.closePath(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }; g.lineJoin = g.lineCap = 'round'; const main = PATH.pts.filter((_, i) => i % 5 === 0).map(p => P(p[0], p[2]));
  for (const b of PATH.branches) { const q = []; for (let s = b.a; s <= b.b; s += 5) { const w = pt(b.c(s), 0, s); q.push(P(w[0], w[2])); } line(q, 9, 'rgba(16,22,42,.85)'); line(q, 4, '#c5cbe0'); }
  line(main, 17, 'rgba(16,22,42,.85)', true); line(main, 9, '#fff3d6', true); const a = pt(-20, 0, 0), b = pt(20, 0, 0); line([P(a[0], a[2]), P(b[0], b[2])], 6, '#e8413a'); mapBase = [c, P]; mapFor = L.id;
}
function drawMap() {
  $('mapBox').hidden = !PATH; if (!PATH) return; if (mapFor !== L.id) drawMapBase(); const g = mapEl.getContext('2d'); g.clearRect(0, 0, 300, 300); g.drawImage(mapBase[0], 0, 0);
  for (const r of [...racers].reverse()) { const p = r.m.group.position, [x, y] = mapBase[1](p.x, p.z); g.beginPath(); g.arc(x, y, r === player ? 13 : 9, 0, 7); g.fillStyle = r.def.css; g.fill(); g.lineWidth = r === player ? 5 : 3; g.strokeStyle = r === player ? '#fff' : '#182034'; g.stroke(); }
  for (const o of live) if (o.kind === 'missile' && o.mesh) { const [x, y] = mapBase[1](o.mesh.position.x, o.mesh.position.z); g.fillStyle = '#ff4a5e'; g.fillRect(x - 5, y - 5, 10, 10); }
}
let mapSkip = 0;
function updateRaceExtras(dt) {
  if (state === 'menu') return; const p = player;
  if (p.roll > 0) { const ks = Object.keys(ITEMS); showSlot(ks[Math.floor(p.roll * 14) % ks.length], true); } else showSlot(p.item || '', false);
  put(lapEl, 'lap', PATH ? 'Lap ' + clamp(p.cp + 1, 1, LAPS) + '/' + LAPS : '');
  if ((mapSkip = (mapSkip + 1) % 2) === 0) drawMap();
  dustyEl.style.opacity = clamp(p.dusty * 1.2, 0, calm() ? 0.45 : 0.78).toFixed(2);
  const m = live.find(o => o.kind === 'missile' && o.tg === p && o.z > p.z - 2), d = m ? Math.max(0, m.z - p.z) : 0; warnEl.hidden = !m;
  if (m) { put(warnEl, 'warn', 'Missile! ' + Math.round(d) + ' m'); warnBeep -= dt; if (warnBeep <= 0) { warnBeep = clamp(d / 160, 0.08, 0.5); tone(1250, 0.07, 'square', 0.07); } }
}
const keyName = a => 'E';
