/* =====================================================================
   GRAND PRIX: race display extras, cups, options, changeable keys and controllers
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
/* First races: one tip at a time, when it's useful, with the keys this player is actually using */
let arrows = false, tipNow = null, tipT = 0, tipsDone = {};
window.addEventListener('keydown', e => { if (/^Arrow/.test(e.code)) arrows = true; else if (/^Key[WASD]$/.test(e.code)) arrows = false; });
const tipKey = a => { if (isTouch) return { vac: 'Vacuum', boost: 'Boost', item: 'the power-up button', drift: 'Drift' }[a]; const alt = arrows && !(save.keys || {})[a] && { drift: 'X', item: 'C', gas: '↑', left: '←', right: '→' }[a]; return `<kbd>${alt || keyName(a)}</kbd>`; };
const TIPS = [
  ['go', () => raceTime < 5 && !isTouch && !save.autogas, () => `${tipKey('gas')} gas, ${tipKey('left')} ${tipKey('right')} steer`, p => p.fwd > 30 && raceTime > 2.5],
  ['item', p => !!p.item, p => `${ITEMS[p.item].hint}: ${isTouch ? 'tap' : 'press'} ${tipKey('item')}`, p => !p.item],
  ['vac', p => raceTime > 5 && balls.some(b => b.z < p.z && p.z - b.z < 45 && Math.abs(b.x - p.x) < 12), () => `Hold ${tipKey('vac')} near balls to suck them in`, p => p.vacuum],
  ['boost', p => p.boost > 35, () => `Hold ${tipKey('boost')} to boost`, p => p.boosting],
  ['drift', p => PATH && Math.abs(PATH.k(p.z - 25)) > 0.018 && p.fwd > 25, () => `Hold ${tipKey('drift')} while you steer to drift, let go for a boost`, p => p.drift]
];
function updateTips(dt) {
  if (Object.keys(save.best).filter(k => k > 4).length > 2) return; const el = $('keysHint'), p = player; if (state !== 'racing' && state !== 'countdown') { el.hidden = true; return; } if (paused) return; tipT -= dt;
  if (tipNow) { if (tipNow[3](p)) { tipsDone[tipNow[0]] = (tipsDone[tipNow[0]] || 0) + 1; tipNow = null; tipT = 1.2; el.hidden = true; } else if (tipT < -7) { tipNow = null; tipT = 5; el.hidden = true; } }
  else if (tipT <= 0) { tipNow = TIPS.find(t => (tipsDone[t[0]] || 0) < (t[0] === 'item' ? 4 : 2) && t[1](p)); if (tipNow) { tipT = 0; el.innerHTML = tipNow[2](p); el.hidden = false; } else el.hidden = true; }
}
function updateRaceExtras(dt) {
  if (state === 'menu') return; const p = player;
  if (p.roll > 0) { const ks = Object.keys(ITEMS); showSlot(ks[Math.floor(p.roll * 14) % ks.length], true); } else showSlot(p.item || '', false);
  updateTips(dt); put(lapEl, 'lap', PATH ? 'Lap ' + clamp(p.cp + 1, 1, LAPS) + '/' + LAPS : '');
  if ((mapSkip = (mapSkip + 1) % 2) === 0) drawMap();
  dustyEl.style.opacity = clamp(p.dusty * 1.2, 0, calm() ? 0.45 : 0.78).toFixed(2);
  const m = live.find(o => o.kind === 'missile' && o.tg === p && o.z > p.z - 2), d = m ? Math.max(0, m.z - p.z) : 0; warnEl.hidden = !m;
  if (m) { put(warnEl, 'warn', 'Missile! ' + Math.round(d) + ' m'); if (!paused) warnBeep -= dt; if (warnBeep <= 0 && !paused) { warnBeep = clamp(d / 160, 0.08, 0.5); tone(1250, 0.07, 'square', 0.07); } }
}
const keyName = a => { const c = bindOf(a); return { Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Ctrl', ControlRight: 'Ctrl', AltLeft: 'Alt', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter' }[c] || c.replace(/^Key|^Digit/, ''); };
function hintKeys() { slotShown = null; $('dash').querySelector('.boostRow b').textContent = 'Ready: ' + keyName('boost'); }

/* ---------- cups: three championships over the ten tracks ---------- */
const CUPS = [{ name: 'Home Cup', ids: [5, 6, 9] }, { name: 'Turbo Cup', ids: [7, 8, 10] }, { name: 'Rally Cup', ids: [1, 2, 3, 4] }], CUP_POINTS = [10, 7, 5, 3, 1], CUP_BONUS = [300, 180, 100, 40, 20];
Object.entries({ 5: 2, 6: 2.4, 9: 2.8, 7: 3, 8: 3.4, 10: 4 }).forEach(([id, w]) => LEVELS.find(l => l.id === +id).worth = w);
let cupTab = 0;
const cupOf = id => CUPS.find(c => c.ids.includes(id)), nextTrack = id => { const c = cupOf(id), i = c.ids.indexOf(id); return c.ids[i + 1] || 0; };
function isOpen(id, best = save.best) { const c = cupOf(id), i = c.ids.indexOf(id); return i === 0 || (id <= 4 && id <= save.unlocked) || !!best[c.ids[i - 1]] || !!best[id]; }   // the first track of every cup is open; finishing one opens the next
const cupSvg = p => `<svg class="cupi p${p || 0}" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v2h3v3a4 4 0 0 1-4 4h-.4A5 5 0 0 1 13 15v3h3v3H8v-3h3v-3a5 5 0 0 1-3.600-3H7a4 4 0 0 1-4-4V5h3zm0 4H5v1a2 2 0 0 0 1 1.700zm12 0v2.700A2 2 0 0 0 19 8V7z"/></svg>`;
function renderTracks() {
  const C = CUPS[cupTab]; $('cupTabs').innerHTML = CUPS.map((c, i) => `<button type="button" data-cup="${i}" aria-pressed="${i === cupTab}">${cupSvg((save.cups || {})[i])}${c.name}</button>`).join('');
  $('levelCards').style.gridTemplateColumns = innerWidth > 640 ? `repeat(${C.ids.length},minmax(0,1fr))` : '';
  $('levelCards').innerHTML = C.ids.map(id => {
    const i = LEVELS.findIndex(l => l.id === id), l = LEVELS[i], locked = !isOpen(id), b = save.best[id] || {}, st = b.stars || 0, prev = LEVELS.find(q => q.id === C.ids[C.ids.indexOf(id) - 1]);
    return `<button class="track" type="button" data-level="${i}" aria-pressed="${levelIndex === i}" ${locked ? 'disabled' : ''}><img src="img/track-${id}.jpg" alt="">
      ${locked ? `<span class="lock"><svg class="i" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Finish ${prev.name}</span>` : ''}
      <span class="tx"><span class="nm">${l.name}</span><span>${b.time ? 'Best ' + formatTime(b.time) : l.path ? (l.laps || 3) + ' laps' : (l.length / 1000).toFixed(1) + ' km'}</span><span class="stars" role="img" aria-label="${st} of 3 stars">${[0, 1, 2].map(k => k < st ? '<b>★</b>' : '★').join('')}</span></span></button>`;
  }).join('');
  $('cupBtn').textContent = 'Race the ' + C.name; $('cupBtn').disabled = !modelsReady;
}
$('cupTabs').addEventListener('click', e => { const b = e.target.closest('[data-cup]'); if (!b) return; audioInit(); cupTab = +b.dataset.cup; const id = CUPS[cupTab].ids.find(i => isOpen(i) && !save.best[i]) || CUPS[cupTab].ids[0]; levelIndex = LEVELS.findIndex(l => l.id === id); buildLevel(LEVELS[levelIndex]); setupRacers(); renderMenu(); $('cupTabs').children[cupTab].focus({ preventScroll: true }); tone(500, 0.08, 'triangle', 0.12); });
$('cupBtn').addEventListener('click', () => {
  if (!modelsReady || view) return; const ks = Object.keys(TRUCKS).filter(k => k !== save.truck && !TRUCKS[k].perfect).map(k => [(TRUCK_GLB[k].scene ? 0 : 1) + Math.random() * 0.9, k]).sort((a, b) => a[0] - b[0]).map(a => a[1]).slice(0, 4), C = CUPS[cupTab];
  cup = { i: cupTab, n: 0, rivals: ks, crew: null, pts: Object.fromEntries([save.truck, ...ks].map(k => [k, 0])), sum: Object.fromEntries([save.truck, ...ks].map(k => [k, 0])) }; levelIndex = LEVELS.findIndex(l => l.id === C.ids[0]); startRace();
});
const standings = () => Object.entries(cup.pts).sort((a, b) => b[1] - a[1] || cup.sum[a[0]] - cup.sum[b[0]]).map(e => e[0]);
const standingsHtml = gain => `<div class="cupT">${standings().map((k, i) => `<div class="${k === save.truck ? 'me' : ''}"><i>${i + 1}</i><span>${TRUCKS[k].name}</span><span>${gain && gain[k] ? '+' + gain[k] + ' &nbsp; ' : ''}<b>${cup.pts[k]}</b></span></div>`).join('')}</div>`;
function cupResults(order) {
  const C = CUPS[cup.i], gain = {}; order.forEach((r, i) => { gain[r.key] = CUP_POINTS[i]; cup.pts[r.key] += CUP_POINTS[i]; cup.sum[r.key] += i; }); cup.n++; const last = cup.n >= C.ids.length;
  $('resCup').innerHTML = `<h3>${C.name} · race ${cup.n} of ${C.ids.length}</h3>` + standingsHtml(gain); $('nextBtn').hidden = false; $('nextBtn').textContent = last ? 'Trophy' : 'Next race'; $('nextBtn').classList.remove('alt'); $('againBtn').hidden = true; $('resMenuBtn').textContent = 'Leave cup'; $('resMenuBtn').classList.add('alt');
}
function nextRace() {
  if (!cup) { const id = nextTrack(L.id); if (id) { levelIndex = LEVELS.findIndex(l => l.id === id); startRace(); } return; }
  const C = CUPS[cup.i]; if (cup.n < C.ids.length) { levelIndex = LEVELS.findIndex(l => l.id === C.ids[cup.n]); startRace(); return; }
  const place = standings().indexOf(save.truck) + 1, was = (save.cups || {})[cup.i]; save.cups = { ...save.cups, [cup.i]: was ? Math.min(was, place) : place }; save.points += CUP_BONUS[place - 1]; persist();
  $('results').hidden = true; $('cupEndIn').innerHTML = `${cupSvg(place)}<h2 id="cupEndT">${place === 1 ? 'You won the ' + C.name + '!' : ordinal(place) + ' in the ' + C.name}</h2><p>+${CUP_BONUS[place - 1]} points${place > 3 ? '. The top three win a trophy' : ''}</p>${standingsHtml()}`; $('cupEnd').hidden = false; $('cupEndBtn').focus();
  (place <= 3 ? [523, 659, 784, 1046, 1318] : [440, 392]).forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, null, i * 0.14));
}
$('cupEndBtn').addEventListener('click', goMenu);

/* ---------- options ---------- */
const OPTS = [
  ['skill', 'Rivals', [['easy', 'Easy'], ['normal', 'Normal'], ['hard', 'Hard']], () => save.skill || 'normal'],
  ['help', 'Steering help', [['', 'Off'], ['1', 'On']], () => save.help ? '1' : ''],
  ['autogas', 'Gas', [['', 'Hold a key'], ['1', 'Always on']], () => save.autogas ? '1' : ''],
  ['music', 'Music', [['off', 'Off'], ['low', 'Quiet'], ['full', 'Full']], () => save.music || 'full'],
  ['gfx', 'Graphics', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], () => save.gfx],
  ['motion', 'Camera shake and speed effects', [['full', 'Full'], ['calm', 'Reduced']], () => calm() ? 'calm' : 'full']
];
const KEYS = { gas: 'Gas', brake: 'Brake', left: 'Steer left', right: 'Steer right', drift: 'Drift', vac: 'Vacuum', boost: 'Boost', item: 'Use power-up' };
let binding = null;
function renderOptions() {
  $('setRows').innerHTML = OPTS.filter(o => !(o[0] === 'autogas' && isTouch)).map(([k, name, vals, get]) => `<div class="opt"><span id="o-${k}">${name}</span><div class="seg" role="group" aria-labelledby="o-${k}">${vals.map(([v, t]) => `<button type="button" data-opt="${k}" data-v="${v}" aria-pressed="${get() === v}">${t}</button>`).join('')}</div></div>`).join('');
  $('keyRows').innerHTML = Object.entries(KEYS).map(([a, n]) => `<div class="keyRow"><span>${n}</span><button type="button" data-bind="${a}" class="${binding === a ? 'wait' : ''}">${binding === a ? 'Press a key' : keyName(a)}</button></div>`).join('');
}
$('setRows').addEventListener('click', e => { const b = e.target.closest('[data-opt]'); if (!b) return; const k = b.dataset.opt, v = b.dataset.v; save[k] = k === 'help' || k === 'autogas' ? !!v : v; persist(); if (k === 'gfx') applyQuality(true); renderOptions(); document.querySelector(`[data-opt="${k}"][data-v="${v}"]`).focus(); });
$('optTabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; $('optTabs').querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', q === b)); document.querySelectorAll('#options [data-page]').forEach(p => p.hidden = p.dataset.page !== b.dataset.tab); });
$('keyRows').addEventListener('click', e => { const b = e.target.closest('[data-bind]'); if (!b) return; binding = b.dataset.bind; renderOptions(); });
function setBind(e) {
  e.preventDefault(); if (e.code !== 'Escape' && !/^(KeyP|Tab|Control|Alt|Meta)/.test(e.code)) { const o = Object.keys(KEYS).find(a => a !== binding && bindOf(a) === e.code), old = bindOf(binding); save.keys = { ...save.keys, [binding]: e.code }; if (o) save.keys[o] = old; persist(); }   // a key already in use swaps places
  const was = binding; binding = null; renderOptions(); document.querySelector(`[data-bind="${was}"]`).focus(); hintKeys();
}

/* ---------- controller ---------- */
const PAD = { steer: 0, gas: false, brake: false, drift: false, vac: false, boost: false, item: false }; let padWas = [], padNav = 0;
function readPad() {
  const g = navigator.getGamepads ? [...navigator.getGamepads()].find(p => p && p.connected && p.mapping === 'standard') : null; if (!g) { if (padWas.length) { padWas = []; for (const k in PAD) PAD[k] = k === 'steer' ? 0 : false; } return; }
  const b = g.buttons.map(q => q.pressed || q.value > 0.4), x = g.axes[0] || 0, y = g.axes[1] || 0, tap = i => b[i] && !padWas[i]; PAD.steer = b[14] ? -1 : b[15] ? 1 : Math.abs(x) > 0.16 ? clamp((x - Math.sign(x) * 0.16) / 0.74, -1, 1) : 0;
  Object.assign(PAD, { gas: b[0] || b[7], brake: b[1] || b[6], drift: b[5], vac: b[2], boost: b[3], item: b[4] }); if (b.some((q, i) => q && !padWas[i])) audioInit();
  if (splashUp) { if (b.some((q, i) => q && !padWas[i])) closeSplash(); } else if (tap(9)) { state === 'menu' ? startRace() : togglePause(); }
  else if (state === 'menu' || state === 'results' || paused || !$('cupEnd').hidden) {   // move between buttons
    const dx = b[14] || x < -0.5 ? -1 : b[15] || x > 0.5 ? 1 : 0, dy = b[12] || y < -0.5 ? -1 : b[13] || y > 0.5 ? 1 : 0; padNav -= 1 / 60; if (!dx && !dy) padNav = 0;
    if ((dx || dy) && padNav <= 0) { padNav = 0.22; const root = [$('options'), $('pause'), $('cupEnd'), $('results'), $('menu')].find(q => !q.hidden), all = [...root.querySelectorAll('button:not(:disabled)')].filter(q => q.offsetParent), f = all.includes(document.activeElement) ? document.activeElement : null; if (!f) all[0] && all[0].focus(); else { const c = q => { const r = q.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [fx, fy] = c(f); let best = null, bd = 1e9; for (const q of all) if (q !== f) { const [qx, qy] = c(q), a = (qx - fx) * dx + (qy - fy) * dy, o = Math.abs((qx - fx) * dy) + Math.abs((qy - fy) * dx); if (a > 4 && a + o * 2.2 < bd) { bd = a + o * 2.2; best = q; } } if (best) best.focus(); } }
    if (tap(0) && document.activeElement && document.activeElement.click) document.activeElement.click(); if (tap(1) && !$('options').hidden) closeOptions();
  }
  padWas = b;
}
if (isTouch) { $('howMore').hidden = true; $('optTabs').querySelector('[data-tab=keys]').hidden = true; }
