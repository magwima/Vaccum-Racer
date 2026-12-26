/* =====================================================================
   POWER-UPS, HAZARD AREAS, DRIFTING AND SLIPSTREAMS
   Everything here works in road space (see circuit.js), so it's the same on rally tracks and circuits.
   ===================================================================== */
const lapZ = z => PATH ? -wrapN(-z, PATH.n) : z;
/* How each rival drives. line: how well they cut corners, wild: how often they make mistakes, pace: raw speed,
   push: how eager they are to boost, aim: how quickly they use a power-up, cut: how often they take a side route */
const PERSON = {
  avocado:   { line: 0.85, wild: 0.8, pace: 1,     push: 0.5, aim: 0.6, cut: 0.4,  type: 'Steady all-rounder' },
  pineapple: { line: 0.7,  wild: 0.9, pace: 0.995, push: 0.8, aim: 0.7, cut: 0.3,  type: 'Bully: collects every ball' },
  dragon:    { line: 0.8,  wild: 1.1, pace: 1.0,   push: 1,   aim: 1,   cut: 0.4,  type: 'Hot-headed: boosts into you' },
  citrus: { line: 1,    wild: 0.5, pace: 1.012, push: 0.7, aim: 0.6, cut: 0.6,  type: 'Clean, fast racing line' },
  sunset: { line: 0.95, wild: 0.6, pace: 0.995, push: 0.5, aim: 0.45, cut: 0.5, type: 'Smooth and patient' },
  mantis: { line: 0.7,  wild: 1.7, pace: 1.015, push: 0.9, aim: 0.85, cut: 0.8, type: 'Wild: loves a shortcut' },
  coco:   { line: 0.8,  wild: 0.7, pace: 1.005, push: 0.7, aim: 0.6, cut: 0.4,  type: 'Unbothered: ploughs on' },
  grape:  { line: 0.85, wild: 0.8, pace: 1,     push: 0.6, aim: 0.7, cut: 0.4,  type: 'Greedy: goes for the balls' },
  mite:   { line: 0.95, wild: 0.9, pace: 1.01,  push: 0.9, aim: 0.8, cut: 0.7,  type: 'Cheeky: squeezes past' },
  dune:   { line: 1,    wild: 0.3, pace: 1.02,  push: 0.8, aim: 0.8, cut: 0.6,  type: 'Only ever driven by the player' }
};
const SKILL = { easy: 0.81, normal: 0.905, hard: 1 };
/* One special talent per vehicle */
const PERKS = {
  avocado: 'Lucky: gets better power-ups', pineapple: 'Heavy: shoves everyone harder', dragon: 'Fired up: balls give 25% more boost',
  citrus: 'Drift king: longer drift boosts', sunset: 'Smooth: mud and slicks do less', mantis: 'Slipstream: stronger tow behind rivals',
  coco: 'Hard shell: hits barely slow it', grape: 'Rich harvest: balls earn double points', mite: 'Dynamo: boost refills by itself', dune: 'Has every talent, smashes blocks, shrugs off hits'
};

/* odds = how likely in first place, in the middle, and in last place */
const ITEMS = {
  dust: { s: 'Dust', name: 'Dust Bomb',      c: '#d9a066', odds: [1, 3, 3], hint: 'Throws a blinding cloud ahead', icon: '<circle cx="11" cy="14" r="6"/><path d="M15 9l2-3M17 6c2-1 3 0 3 2M8 12a3 3 0 0 1 3-2"/>' },
  turbo: { s: 'Turbo', name: 'Turbo Suction',  c: '#ff8a2a', odds: [1, 3, 5], hint: 'A big burst of speed', icon: '<path d="M4 6l6 6-6 6M11 6l6 6-6 6M19 7v10"/>' },
  missile: { s: 'Missile', name: 'Suction Missile', c: '#ff4a5e', odds: [1, 4, 3], hint: 'Chases the racer in front', icon: '<path d="M4 20l4-1 9-9c2-2 3-4 3-6-2 0-4 1-6 3l-9 9-1 4zM8 12l-4 1M12 16l-1 4"/>' },
  shock: { s: 'Shock', name: 'Static Shock',   c: '#ffe04a', odds: [0, 2, 3], hint: 'Slows everyone near you', icon: '<path d="M13 2L5 13h6l-1 9 8-12h-6z"/>' },
  shield: { s: 'Shield', name: 'Bubble Shield',  c: '#7fdcff', odds: [4, 3, 2], hint: 'Blocks one hit', icon: '<circle cx="12" cy="12" r="8.5"/><path d="M7.5 10A5.5 5.5 0 0 1 11 7"/>' },
  trap: { s: 'Trap', name: 'Trash Trap',     c: '#9bd35a', odds: [5, 3, 1], hint: 'Drops junk behind you', icon: '<path d="M5 8h14l-1.5 12h-11zM9 8V5h6v3M10 12v5M14 12v5"/>' },
  push: { s: 'Reverse', name: 'Reverse Suction', c: '#b48cff', odds: [3, 3, 2], hint: 'Blows rivals away', icon: '<path d="M12 12h9M17 8l4 4-4 4M12 12H3M7 8l-4 4 4 4"/>' },
  magnet: { s: 'Magnet', name: 'Magnetic Pulse', c: '#ff5fa0', odds: [3, 3, 2], hint: 'Pulls balls in from far away', icon: '<path d="M5 4v8a7 7 0 0 0 14 0V4h-4v8a3 3 0 0 1-6 0V4zM5 8h4M15 8h4"/>' },
  soap: { s: 'Soap', name: 'Soap Slick',     c: '#6ff0d0', odds: [4, 3, 1], hint: 'Leaves a slippery trail', icon: '<rect x="3" y="12" width="13" height="8" rx="3"/><circle cx="17" cy="7" r="3"/><circle cx="10" cy="6" r="1.8"/>' },
  mega: { s: 'Mega', name: 'Mega Vacuum',    c: '#ffc21f', odds: [0, 1, 4], hint: 'Huge, tough and unstoppable', icon: '<path d="M12 3l2.7 5.8 6.3.7-4.7 4.2 1.3 6.3L12 16.8 6.4 20l1.3-6.3L3 9.5l6.3-.7z"/>' }
};
const itemIcon = k => `<svg viewBox="0 0 24 24">${ITEMS[k].icon}</svg>`;
function rollItem(r) {
  const n = racers.length - 1, p = clamp((r.place - 1) / Math.max(1, n) + (gift(r, 'avocado') ? 0.2 : 0), 0, 1), w = k => { const o = ITEMS[k].odds; return p < 0.5 ? lerp(o[0], o[1], p * 2) : lerp(o[1], o[2], p * 2 - 1); };
  const ks = Object.keys(ITEMS); let t = ks.reduce((s, k) => s + w(k), 0) * Math.random(); for (const k of ks) if ((t -= w(k)) <= 0) return k; return 'turbo';
}

/* ---------- models ---------- */
const itemGroup = new THREE.Group(); scene.add(itemGroup);
let boxes = [], live = [], boxDraw = null;
const IG = {};   // power-up models, made the first time they're needed
function itemGeo(kind) {
  if (IG[kind]) return IG[kind];
  const k = new Kit(), sph = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
  if (kind === 'missile') { k.cyl(0.55, 0.62, 2.4, 0xff4a5e, at(0, 0, 0, Math.PI / 2), 14).geo(sph(0.55), 0xfff3d6, at(0, 0, -1.2, 0, 0, 0, 1, 1, 1.5)).cyl(0.72, 0.5, 0.5, 0x2b2e39, at(0, 0, 1.35, Math.PI / 2), 14).cyl(0.64, 0.64, 0.24, 0xffc21f, at(0, 0, -0.5, Math.PI / 2), 14); for (let i = 0; i < 4; i++) k.box(0.12, 1, 0.9, 0x2b2e39, at(0, 0, 0.9, 0, 0, i * Math.PI / 2).multiply(at(0, 0.8, 0))); for (const s of [-1, 1]) k.geo(sph(0.17, 8, 6), 0x182034, at(s * 0.26, 0.24, -1.78)); }
  if (kind === 'bomb') { k.geo(sph(1), 0xb07a46).cyl(1.04, 1.04, 0.25, 0x5e4630, at(0, 0, 0), 16).cyl(0.3, 0.42, 0.5, 0x3b2a1c, at(0, 1.05, 0), 10); }
  if (kind === 'trap') { const C = [0x8a93a8, 0xd9a441, 0xc4502f, 0x4f8f56, 0x6b5a4a]; for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 0.35 + (i % 4) * 0.45, h = i > 7 ? 0.95 : 0.3; const m = at(Math.cos(a) * d, h, Math.sin(a) * d, i, i * 1.7, i * 0.6); i % 3 ? k.box(0.95, 0.5, 0.7, C[i % 5], m) : k.cyl(0.32, 0.32, 0.8, C[i % 5], m, 10); } k.beam([-0.4, 0.8, 0], [-0.9, 2.1, 0.2], 0.07, 0xf5f2ea).geo(sph(0.24, 8, 6), 0xf5f2ea, at(-0.9, 2.1, 0.2)); }
  return IG[kind] = k.build(kind === 'trap' ? 0.3 : 0.1);
}
const itemMat = smat({ color: 0xffffff, vertexColors: true, roughness: 0.35 });
const glassMat = c => bmat({ color: c, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
const bubbleMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: lin('#7fdcff') } },
  vertexShader: 'varying vec3 vN, vV; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform float uT; uniform vec3 uC; varying vec3 vN, vV; void main() { float f = pow(1.0 - abs(dot(vN, vV)), 2.2); vec3 c = mix(uC, 0.55 + 0.45 * cos(vec3(0.0, 2.1, 4.2) + f * 7.0 + uT * 2.0 + vN.y * 3.0), 0.45); gl_FragColor = vec4(c, 0.1 + f * 0.8); }' });
const bubbleGeo = new THREE.SphereGeometry(4.3, 28, 18), ringGeo = (() => { const g = new THREE.RingGeometry(0.86, 1, 64); g.rotateX(-Math.PI / 2); return g; })();

/* ---------- the canisters you drive through ---------- */
/* A quiet hand for the player: freed if stuck, and a little extra pace when far behind (not on hard) */
function helpPlayer(r, inp, dt) {
  if (state !== 'racing' || r.loop) return; const lead = racers.reduce((m, o) => Math.min(m, o.z), 0);
  r.speedMul = save.skill === 'hard' ? 1 : 1 + clamp((r.z - lead - 70) / 1600, 0, 0.07);
  if (r.farZ === undefined || r.z < r.farZ - 3) { r.farZ = r.z; r.idle = 0; } else if ((inp.throttle || inp.brake) && r.spin <= 0) r.idle = (r.idle || 0) + dt;
  if (r.idle > 2.2) { r.idle = 0; r.farZ = r.z; r.ghost = 1.4; r.angle = roadAngle(r.z); r.vx = Math.cos(r.angle) * 14; r.vz = Math.sin(r.angle) * 14; if (PATH && Math.abs(r.x) <= 10) r.x *= 0.8; }   // no progress for two seconds: turned to face the road and let through
}
function addBoxRow(z, lats = [-7.5, -2.5, 2.5, 7.5]) { for (const lat of lats) boxes.push({ lat, z, off: 0, ph: lat }); }
function buildBoxes() {
  const caps = new Kit(); for (const s of [-1, 1]) caps.cyl(0.95, 0.95, 0.26, 0xe8b02a, at(0, s * 1.05, 0), 18).cyl(0.62, 0.8, 0.22, 0x2b2e39, at(0, s * 1.26, 0, s < 0 ? Math.PI : 0), 18); for (let i = 0; i < 3; i++) { const a = i * 2.094; caps.beam([Math.cos(a) * 0.9, -1, Math.sin(a) * 0.9], [Math.cos(a) * 0.9, 1, Math.sin(a) * 0.9], 0.07, 0xe8b02a, 6); }
  const im = (g, m) => { const o = new THREE.InstancedMesh(g, m, Math.max(1, boxes.length)); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); world.add(o); return o; };
  boxDraw = { caps: im(caps.build(0), smat({ color: 0xffffff, vertexColors: true, roughness: 0.3 })), glass: im(new THREE.CylinderGeometry(0.84, 0.84, 2, 18, 1, true), glassMat(0x9af4f0)), core: im(new THREE.IcosahedronGeometry(0.5, 0), bmat({ color: 0xffffff })) };
  for (let i = 0; i < boxes.length; i++) boxDraw.core.setColorAt(i, lin(0xffffff)); boxDraw.caps.castShadow = true; for (const k in boxDraw) boxDraw[k].frustumCulled = false;
}
const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _be = new THREE.Euler(), _bp = new THREE.Vector3(), _bs = new THREE.Vector3(), _bc = new THREE.Color();
const seeIt = (z, far = 230) => { const c = camZ(), d = PATH ? wrapN(c - z + 30, PATH.n) - 30 : c - z; return d > -12 && d < far; };   // is this bit of road in front of the camera?
function drawBoxes() {
  if (!boxDraw) return; let n = 0; const ks = Object.keys(ITEMS);
  boxes.forEach((b, i) => {
    if (b.off > 0 || !seeIt(b.z)) return; const pop = b.pop === undefined ? 1 : Math.min(1, b.pop);
    _bq.setFromEuler(_be.set(0.16, time * 1.6 + b.ph, 0)); _bm.compose(W(cx(b.z) + b.lat, 2 + Math.sin(time * 2.2 + b.ph) * 0.22, b.z, _bp), PATH ? _bq.premultiply(frameQuat(b.z)) : _bq, _bs.setScalar(1.12 * pop));
    for (const k in boxDraw) boxDraw[k].setMatrixAt(n, _bm); boxDraw.core.setColorAt(n, _bc.set(ITEMS[ks[Math.floor(time * 3 + i) % ks.length]].c).convertSRGBToLinear()); n++;
  });
  for (const k in boxDraw) { boxDraw[k].count = n; boxDraw[k].instanceMatrix.needsUpdate = true; } if (boxDraw.core.instanceColor) boxDraw.core.instanceColor.needsUpdate = true;
}
function clearItems() { live.forEach(o => { if (o.mesh) itemGroup.remove(o.mesh); }); live = []; boxes = []; boxDraw = null; }

/* Rally tracks: rows of canisters and boost strips in the gaps between obstacles, clear of loops and gates */
function addRallyItems() {
  const free = (z, d) => !obstacles.some(o => Math.abs(o.z - z) < d) && !movers.some(o => Math.abs(o.z - z) < d + 4) && !ramps.some(o => z < o.z0 + d && z > o.z0 - o.len - 34) && !oils.some(o => Math.abs(o.z - z) < d) && !(L.loops && L.loops.some(z0 => z < z0 + LOOP_R + 90 && z > z0 - LOOP_R - 20));
  for (let z = -150, i = 0; z > FINISH_Z + 90; z -= 6) { if (!free(z, 13)) continue; if (i % 3 === 1) addBoost(pick(LANES), z); else addBoxRow(z); i++; z -= i % 3 === 2 ? 60 : 105; }
  stampBoosts(); buildBoxes();
}

/* ---------- areas painted on the road: boost strips, mud, slicks, conveyor belts, magnets, wind ---------- */
// type: boost, slow, slick, belt (k = push forward, or back when negative), side (k = push right), zap. on(t) says if it's active now
function addZone(z, lat, len, hw, type, o = {}) { const q = { z0: z, z1: z - len, l0: lat - hw, l1: lat + hw, type, k: 1, ...o }; zones.push(q); return q; }
let boostStamps = [];
function addBoost(lat, z) { addZone(z + 4, lat, 8, 2.6, 'boost'); boostStamps.push({ x: cx(z) + lat, z, y: 0.05, ry: PATH ? 0 : rotY(z) }); }
function stampBoosts() {
  if (!boostStamps.length) return; const k = new Kit(), g = new Kit(); k.box(5.4, 0.1, 8.2, 0x1c2236, at(0, 0, 0), 0.04); for (const s of [-1, 1]) g.box(0.22, 0.14, 8.2, 0x27e0d4, at(s * 2.62, 0.02, 0), 0);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const z = 2.6 - i * 2.4, a = [[s * 2.1, 0.07, z + 0.7], [s * 2.1, 0.07, z - 0.35], [0, 0.07, z - 1.5], [0, 0.07, z - 0.45]]; g.face(s > 0 ? a : a.reverse(), [0xff7a1f, 0xffa62a, 0xffd75a][i]); }
  place(k.build(0), boostStamps, { shadow: false }); place(g.build(0), boostStamps, { material: glowMat, shadow: false, receive: false }); boostStamps = [];
}
function applyZones(r, dt) {
  r.slow = 1; if (r.y > 0.6 || r.loop) return; const z = lapZ(r.z), x = latOf(r.x, r.z), soft = gift(r, 'sunset') ? 0.5 : 1;
  for (const q of zones) {
    if (z > q.z0 || z < q.z1 || x < q.l0 || x > q.l1 || (q.on && !q.on(time))) continue;
    if (q.type === 'boost') { if (r.turbo < 0.5) { if (r === player) { sweep(500, 3200, 0.45, 0.4); tone(440, 0.25, 'sawtooth', 0.07, 1300); } r.turbo = 0.95; } }
    else if (q.type === 'slow') { if (tough(r)) continue; r.slow = Math.min(r.slow, 1 - 0.27 * soft * q.k); if (r.fwd > 8 && Math.random() < 0.4) spawn(r.x + random(-2, 2), r.y + 0.4, r.z + random(1, 3), random(-3, 3), random(3, 7), random(0, 5), q.c || L.dust, 0.6, 16, 0.5, 0, 0.5, 0.9); }
    else if (q.type === 'slick') { if (r.slip <= 0 && r.fwd > 14 && !tough(r) && !(r.slickCd > 0)) { r.slip = 0.75 * soft; r.slickCd = 2.4; if (r === player) { toast(q.say || 'Slippery!', 0.9, q.c || '#9fe8ff'); tone(300, 0.35, 'sine', 0.13, 120); } } }
    else if (q.type === 'belt') r.z -= q.k * dt;
    else if (q.type === 'side') r.x += q.k * dt * soft;
    else if (q.type === 'zap') { if (!(r.safe > 0)) hurt(r, q.say || 'the laser', null); }
    else if (q.type === 'lift') { if (r.y <= 0.1 && r.fwd > 10) { r.vy = q.k; r.y = 0.12; r.airTime = 0; if (r === player) { toast(q.say || 'Whoosh!', 0.9, '#ffe2a0'); sweep(200, 1800, 0.6, 0.4); } } }
  }
}
function zoneScore(r, opt, near, far) {
  // ahead(z, len): is something this long within the stretch being looked at? Works across the lap line
  let s = 0; const z0 = lapZ(near), span = near - far, ahead = (end, len) => { const d = PATH ? wrapN(z0 - end, PATH.n) : z0 - end; return d > 0 && d < span + len; }; for (const q of zones) if (ahead(q.z1, q.z0 - q.z1) && opt > q.l0 - 1 && opt < q.l1 + 1 && !(q.on && !q.on(time + Math.max(0, z0 - 3 - q.z0) / Math.max(18, r.fwd)))) s += { boost: 14, slow: -14, slick: -12, belt: 3 * Math.sign(q.k), side: 0, zap: -60, lift: 2 }[q.type] || 0;
  for (const o of live) if ((o.kind === 'trap' || o.kind === 'soap') && o.z < near && o.z > far && Math.abs(o.lat - opt) < 4) s -= 30;
  if (!r.item) for (const b of boxes) if (b.off <= 0 && ahead(b.z, 0) && Math.abs(b.lat - opt) < 2.6) { s += 7; break; }
  return s;
}

/* ---------- drifting: hold drift and steer into a bend; the longer it lasts, the bigger the boost when you let go ---------- */
const DRIFT = [{ t: 0.6, boost: 0.75, c: '#58c7ff', say: 'Drift boost!' }, { t: 1.15, boost: 1.25, c: '#ffa62a', say: 'Super drift!' }, { t: 1.8, boost: 1.9, c: '#ff4fd0', say: 'Ultra drift!' }];
const driftLevel = r => r.driftT > DRIFT[2].t ? 2 : r.driftT > DRIFT[1].t ? 1 : r.driftT > DRIFT[0].t ? 0 : -1;
function updateDrift(r, inp, fwd, air, dt) {
  const want = (inp.drift || (inp.brake && inp.steer && inp.throttle && fwd > 20)) && fwd > 15 && r.slip <= 0 && r.spin <= 0 && !(r.zap > 0);
  if (!r.drift) { if (want && inp.steer && !air) { r.drift = Math.sign(inp.steer); r.driftT = 0; r.driftL = -1; if (r === player) sweep(1600, 700, 0.25, 0.2, 2); } return; }
  if (!want && !(air && inp.drift)) { const l = driftLevel(r); r.drift = 0; r.align = 0.32; if (l >= 0 && r.spin <= 0 && r.slip <= 0) { const d = DRIFT[l]; r.turbo = Math.max(r.turbo, d.boost * (gift(r, 'citrus') ? 1.25 : 1)); r.boost = Math.min(100, r.boost + 4 + l * 4); if (r === player) { toast(d.say, 0.9, d.c); addPoints('tricks', 2 + l * 3); whoosh(); } } return; }
  if (air || r.scrape > 0) return; r.driftT += dt * (inp.steer * r.drift > 0.3 ? 1 : inp.steer ? 0.55 : 0.8);
  const l = driftLevel(r); if (l > r.driftL) { r.driftL = l; if (r === player) tone(520 + l * 180, 0.12, 'triangle', 0.13, 760 + l * 240); }
  const fx = Math.cos(r.angle), fz = Math.sin(r.angle), s = Math.random() < 0.5 ? -1.6 : 1.6, bx = r.x - fx * 2.8 - fz * s, bz = r.z - fz * 2.8 + fx * s;
  if (Math.random() < 0.8) l >= 0 ? spawn(bx, r.y + 0.3, bz, random(-3, 3) - fx * 6, random(2, 6), random(-3, 3) - fz * 6, DRIFT[l].c, 0.35, 16, 0.42, 1) : dust(bx, r.y + 0.3, bz, random(-1, 1), random(0.5, 2), random(-1, 1), 0.9);
}
/* Slipstream: tuck in behind someone and get pulled along */
function updateDraft(dt) {
  for (const r of racers) {
    const tow = r.fwd > 20 && r.y < 1 && racers.some(o => o !== r && r.z - o.z > 4 && r.z - o.z < 17 && Math.abs(o.x - r.x) < 2.6);
    r.draft = clamp(r.draft + (tow ? 0.9 : -1.3) * dt, 0, gift(r, 'mantis') ? 1.6 : 1);
    if (r === player && r.draft > 0.55 && Math.random() < 0.5) for (const s of [-1, 1]) spawn(r.x + s * random(1.8, 2.8), r.y + random(0.6, 2.6), r.z - 5, r.vx * 0.3, 0, r.vz * 0.25, '#dff6ff', 0.3, 0, 0.16, 1, 0, 0.7);
  }
}

/* ---------- using a power-up ---------- */
const reachOf = r => r.def.vacR * (r.magnet > 0 ? 1.9 : 1);
const nearTo = (a, b, d) => Math.hypot(a.x - b.x, gapZ(a.z, b.z)) < d;
function popShield(r) { r.shield = 0; r.safe = Math.max(r.safe, 0.9); burst(r.x, r.y + 2, r.z, '#9fe8ff', 26, 10, 0.5, 4, 0.4, 1); if (r === player) { toast('Shield blocked it!', 1.1, '#9fe8ff'); tone(1400, 0.25, 'sine', 0.16, 500); shake = Math.max(shake, 0.3); } }
/* A hit: spin, slow down, drop two balls, then a moment when nothing else can hit you */
function hurt(v, what, by) {
  if (v.finished || tough(v) || v.safe > 0 || v.loop) return false; if (v.shield > 0) { popShield(v); return false; }
  const shell = gift(v, 'coco'); v.spin = shell ? 0.4 : 0.85; v.vx *= shell ? 0.75 : 0.42; v.vz *= shell ? 0.75 : 0.42; v.safe = 3.2; v.drift = 0; v.turbo = 0; const n = Math.min(2, v.balls); v.balls -= n; for (let k = 0; k < n; k++) dropBall(v.x, v.z);
  burst(v.x, v.y + 1.8, v.z, '#ffd9a0', 22, 11, 0.55, 14, 0.45, 0.8); for (let i = 0; i < 6; i++) dust(v.x, 1, v.z, random(-6, 6), random(1, 5), random(-6, 6), 1.3);
  if (v === player) { showMessage('HIT!<small>' + (by && by !== v ? by.def.name + '\u2019s ' + what.toLowerCase() : 'Watch out for ' + what) + '</small>', 1.1); crunch(); flashA = 0.3; shake = 1; }
  if (by && by !== v) act(by, 'pump', 0.8);
  if (v !== player && by === player) { toast('Hit ' + v.def.name + '! +15', 1.1, '#ffcc33'); addPoints('smashes', 15); crunch(); }
  return true;
}
function drop(kind, r, o) { const m = o.mesh; if (m) { m.castShadow = true; itemGroup.add(m); } const q = { kind, by: r, lat: latOf(r.x, r.z), z: r.z, y: r.y, t: 0, ...o }; live.push(q); return q; }
const kitMesh = kind => new THREE.Mesh(itemGeo(kind), itemMat);
function useItem(r) {
  const k = r.item; if (!k || r.roll > 0 || r.spin > 0 || r.zap > 0 || r.loop || state !== 'racing') return; r.item = null; act(r, 'throw', 0.55); const me = r === player, hear = me || nearTo(r, player, 60), v = me ? 1 : 0.45;
  if (me) $('itemBox').classList.add('used'), setTimeout(() => $('itemBox').classList.remove('used'), 200);
  if (k === 'turbo') { r.turbo = 1.9; r.vx *= 1.1; r.vz *= 1.1; if (me) { whoosh(); tone(220, 0.6, 'sawtooth', 0.1, 880); flashA = 0.15; } burst(r.x, r.y + 1, r.z, '#ff9a3a', 20, 9, 0.5, 2, 0.5, 1); }
  if (k === 'missile') { const q = drop(k, r, { mesh: kitMesh(k), y: 1.6 + r.y, z: r.z - 5, sp: Math.max(82, r.fwd + 38) }); q.tg = racers.filter(o => o !== r && o.z < r.z - 3 && !o.finished).sort((a, b) => b.z - a.z)[0]; if (hear) { sweep(400, 3000, 0.4, 0.5 * v); tone(180, 0.35, 'sawtooth', 0.14 * v, 60); } if (me) { shake = Math.max(shake, 0.35); r.vx *= 0.98; } burst(r.x, r.y + 1.6, r.z - 4, '#ffb36a', 12, 8, 0.35, 0, 0.5, 1); }
  if (k === 'dust') { const lead = r.place === 1; drop('bomb', r, { mesh: kitMesh('bomb'), y: 3 + r.y, vy: 15, vz: lead ? 12 : -(Math.max(20, r.fwd) + 42) }); if (hear) tone(240, 0.3, 'triangle', 0.16 * v, 520); }
  if (k === 'shock') { drop('ring', r, { max: 28, life: 0.6, c: '#ffe04a', hit: o => { if (o.safe > 0 || tough(o)) return; if (o.shield > 0) return popShield(o); o.zap = 1.5; o.drift = 0; if (o === player) { showMessage('ZAPPED!', 0.8); tone(1500, 0.4, 'square', 0.1, 90); flashA = 0.3; } } }); if (hear) { tone(1800, 0.35, 'sawtooth', 0.1 * v, 120); tone(2400, 0.2, 'square', 0.06 * v, 300, 0.06); } if (me) shake = Math.max(shake, 0.4); }
  if (k === 'push') { drop('ring', r, { max: 22, life: 0.5, c: '#b48cff', hit: o => { if (tough(o)) return; if (o.shield > 0) return popShield(o); const d = Math.max(3, Math.hypot(o.x - r.x, o.z - r.z)); o.vx += (o.x - r.x) / d * 26; o.vz = o.vz * 0.6 + Math.max(0, (o.z - r.z) / d) * 14; o.drift = 0; if (o === player) { toast('Blown away!', 1, '#c9a8ff'); shake = 0.7; } } }); if (hear) sweep(2600, 200, 0.5, 0.6 * v); }
  if (k === 'shield') { r.shield = 9; if (hear) { tone(500, 0.3, 'sine', 0.15 * v, 1100); tone(750, 0.35, 'sine', 0.1 * v, 1500, 0.08); } }
  if (k === 'magnet') { r.magnet = 7; if (hear) tone(330, 0.5, 'triangle', 0.14 * v, 660); }
  if (k === 'trap') { drop('trap', r, { mesh: kitMesh('trap'), z: r.z + 6, y: 0, life: 26, r: 2.6 }); if (hear) thud(0.35 * v, 600); }
  if (k === 'soap') { r.soap = 2.3; r.soapT = 0; if (hear) sweep(1200, 2400, 0.5, 0.25 * v, 3); }
  if (k === 'mega') { r.mega = 6.5; r.zap = r.dusty = 0; if (hear) { tone(130, 0.7, 'sawtooth', 0.14 * v, 390); tone(196, 0.7, 'square', 0.08 * v, 588, 0.1); } if (me) shake = Math.max(shake, 0.5); }
}
const soapGeo = (() => { const g = new THREE.CircleGeometry(2.7, 22); g.rotateX(-Math.PI / 2); return g; })(), soapMat = smat({ color: 0xbff8ea, transparent: true, opacity: 0.62, roughness: 0.08, depthWrite: false });
function tickItems(r, dt) {
  for (const k of ['zap', 'dusty', 'mega', 'magnet', 'safe', 'slickCd']) if (r[k] > 0) r[k] = Math.max(0, r[k] - dt);
  if (r.shield > 0) r.shield = Math.max(0, r.shield - dt);
  if (r.zap > 0 && Math.random() < 0.6) spawn(r.x + random(-2, 2), r.y + random(0.5, 3), r.z + random(-3, 3), random(-3, 3), random(-3, 3), random(-3, 3), '#ffe04a', 0.2, 0, 0.28, 1);
  if (r.magnet > 0 && Math.random() < 0.5) { const a = random(0, 6.28), R = reachOf(r); spawn(r.x + Math.cos(a) * R, 1, r.z + Math.sin(a) * R, -Math.cos(a) * R * 1.8 + r.vx * 0.6, 0, -Math.sin(a) * R * 1.8 + r.vz, '#ff5fa0', 0.45, 0, 0.32, 1); }
  if (r.mega > 0 && Math.random() < 0.5) spawn(r.x + random(-3, 3), r.y + random(0, 4), r.z + random(-3, 3), 0, random(2, 6), 0, '#ffd75a', 0.5, 0, 0.4, 1);
  if (r.soap > 0) { r.soap -= dt; r.soapT -= dt; if (r.soapT <= 0) { r.soapT = 0.42; const m = new THREE.Mesh(soapGeo, soapMat); m.receiveShadow = true; drop('soap', r, { mesh: m, z: r.z + 6, y: 0.06, life: 5.5, r: 2.7 }); } for (let i = 0; i < 2; i++) spawn(r.x + random(-2, 2), 0.8, r.z + 4, random(-3, 3), random(2, 5), random(1, 5), pick(['#ffffff', '#c8fff2', '#ffd9f0']), 0.9, 3, 0.5, 0.2, 0.3, 0.7); }
  if (r.roll > 0) { const b = Math.floor(r.roll * 12); r.roll -= dt; if (r === player && Math.floor(r.roll * 12) !== b) tone(700 + (b % 4) * 90, 0.04, 'square', 0.04); if (r.roll <= 0) { r.roll = 0; r.item = rollItem(r); r.itemWait = random(0.8, 3.2) / (0.4 + (r.ai.aim || 0.5)); r.itemAge = 0; if (r === player) { toast(ITEMS[r.item].name, 1.1, ITEMS[r.item].c); tone(880, 0.16, 'triangle', 0.15, 1320); } } }
  if (!r.item && !(r.roll > 0) && r.y < 3.5) { const z = lapZ(r.z), x = latOf(r.x, r.z); for (const b of boxes) if (b.off <= 0 && Math.abs(b.z - z) < 2.6 && Math.abs(b.lat - x) < (r.magnet > 0 ? 6 : 2.9)) { b.off = 4.5; b.pop = 0; r.roll = 0.9; burst(r.x, 2.2, b.z - (lapZ(r.z) - r.z), '#ffe9a0', 14, 7, 0.45, 6, 0.4, 0.8); if (r === player) { tone(660, 0.1, 'square', 0.08); thud(0.2, 1800); } break; } }
  const bub = r.shield > 0; if (bub && !r.bubble) { r.bubble = new THREE.Mesh(bubbleGeo, bubbleMat); r.bubble.position.y = 1.7; r.bubble.userData.shared = true; r.m.group.add(r.bubble); } if (r.bubble) { r.bubble.visible = bub && (r.shield > 1.6 || Math.sin(time * 26) > -0.2); r.bubble.scale.setScalar(1 + Math.sin(time * 5) * 0.02); }
  r.m.model.visible = !(r.safe > 0 && r.spin <= 0 && r.safe < 1.8 && Math.sin(time * 34) > 0.45);
}
function updateItems(dt) {
  bubbleMat.uniforms.uT.value = time;
  for (const b of boxes) { if (b.off > 0) b.off -= dt; else if (b.pop < 1) b.pop += dt * 4; }
  for (let i = live.length - 1; i >= 0; i--) {
    const o = live[i]; o.t += dt; let gone = false; const X = () => cx(o.z) + o.lat;
    if (o.kind === 'missile') {
      o.z -= o.sp * dt; if (o.tg && !o.tg.finished && o.tg.z < o.z + 4) { const tl = latOf(o.tg.x, o.tg.z); o.lat += clamp((tl - o.lat) * 6, -24, 24) * dt; o.y = lerp(o.y, 1.6 + o.tg.y, Math.min(1, 5 * dt)); }
      spawn(X(), o.y, o.z + 1.6, random(-1, 1), random(-0.5, 1), -o.sp * 0.3, pick(['#ffd75a', '#ff7a2a', '#d8d8e8']), 0.4, -1, 0.5, 0.6, 0.8);
      for (const r of racers) if (!gone && r !== o.by && Math.abs(gapZ(r.z, o.z)) < 3.4 && Math.abs(latOf(r.x, r.z) - o.lat) < 2.9 && Math.abs(r.y + 1.6 - o.y) < 3) { hurt(r, 'Suction Missile', o.by); gone = true; }
      for (const b of obstacles) if (!gone && !b.gone && Math.abs(b.z - o.z) < 2 && Math.abs(b.lat - o.lat) < b.hx && o.y < b.h) gone = true;
      if (Math.abs(o.lat) > 11 && !(PATH && PATH.branches.length)) gone = true; if (o.t > 4.5) gone = true;
      if (gone) { burst(X(), o.y, o.z, '#ffb36a', 24, 12, 0.5, 8, 0.6, 0.9); if (nearTo({ x: X(), z: o.z }, player, 70)) thud(0.5, 700); }
    } else if (o.kind === 'bomb') {
      o.vy -= 30 * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < 0.6) { gone = true; const c = drop('cloud', o.by, { lat: o.lat, z: o.z, y: 0, life: 6, r: 10 }); c.t = 0; if (nearTo({ x: X(), z: o.z }, player, 90)) { thud(0.5, 350); sweep(900, 200, 0.8, 0.35); } for (let j = 0; j < 26; j++) spawn(X(), 1, o.z, random(-14, 14), random(1, 8), random(-14, 14), pick(['#c99b68', '#b78552', '#dcb588']), 1.6, 1, 2.6, 0, 2.4, 0.75); }
    } else if (o.kind === 'cloud') {
      if (Math.random() < 0.75) spawn(X() + random(-8, 8), random(0.5, 4), o.z + random(-8, 8), random(-2, 2), random(0, 1.5), random(-2, 2), pick(['#c99b68', '#b78552', '#dcb588']), 1.4, 0, 3, 0, 1.2, 0.6);
      for (const r of racers) if (r !== o.by && Math.abs(gapZ(r.z, o.z)) < o.r && Math.abs(latOf(r.x, r.z) - o.lat) < o.r && !(r.shield > 0) && !tough(r)) r.dusty = Math.max(r.dusty, 1.1);
      gone = o.t > o.life;
    } else if (o.kind === 'ring') {
      if (!o.mesh) { o.mesh = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: lin(o.c), transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); itemGroup.add(o.mesh); o.done = new Set([o.by]); }
      o.z = o.by.z; o.lat = latOf(o.by.x, o.by.z); const R = o.max * smooth(0, 1, o.t / o.life); for (const r of racers) if (!o.done.has(r) && nearTo(r, o.by, R)) { o.done.add(r); o.hit(r); if (o.by === player && r !== player) addPoints('smashes', 5); }
      if (Math.random() < 0.9) { const a = random(0, 6.28); spawn(o.by.x + Math.cos(a) * R, 1.2, o.by.z + Math.sin(a) * R, 0, 3, 0, o.c, 0.3, 0, 0.5, 1); }
      gone = o.t > o.life;
    } else {   // trap or soap on the road
      for (const r of racers) if (!gone && (r !== o.by || o.t > 1.2) && r.y < 1 && Math.abs(gapZ(r.z, o.z)) < o.r + 0.8 && Math.abs(latOf(r.x, r.z) - o.lat) < o.r) { if (o.kind === 'trap') { if (tough(r)) burst(X(), 1, o.z, '#b0a890', 16, 9, 0.5, 18); else hurt(r, 'Trash Trap', o.by); gone = true; } else if (r.slip <= 0 && !tough(r) && !(r.safe > 0) && !(r.slickCd > 0)) { if (r.shield > 0) popShield(r); else { r.slip = gift(r, 'sunset') ? 0.5 : 1; r.slickCd = 2.4; r.vx *= 0.9; r.vz *= 0.9; if (r === player) { toast('Soap! Slippery!', 1, '#9ff5e2'); tone(300, 0.35, 'sine', 0.13, 120); } else if (o.by === player) addPoints('smashes', 5); } } }
      if (o.t > o.life) gone = true;
    }
    if (o.mesh) {   // put the model in the world
      const m = o.mesh; m.quaternion.identity(); m.position.set(X(), o.y + (o.kind === 'ring' ? 0.5 : 0), o.z);
      if (o.kind === 'missile') m.rotation.set(0, 0, time * 9); if (o.kind === 'bomb') m.rotation.set(time * 7, 0, time * 3); if (o.kind === 'ring') { m.scale.setScalar(Math.max(0.1, o.max * smooth(0, 1, o.t / o.life))); m.material.opacity = 0.85 * (1 - o.t / o.life); } if (o.kind === 'soap' || o.kind === 'trap') m.scale.setScalar(Math.min(1, o.t * 5) * (o.kind === 'soap' && o.life - o.t < 1 ? Math.max(0.05, o.life - o.t) : 1));
      if (PATH) toWorld(m);
    }
    if (gone) { if (o.mesh) { itemGroup.remove(o.mesh); if (o.kind === 'ring') o.mesh.material.dispose(); } live.splice(i, 1); }
  }
  drawBoxes();
}
/* When a rival decides to use what it's holding */
function aiItem(r, dt) {
  if (!r.item || r.roll > 0 || state !== 'racing') return false; r.itemAge += dt * (save.skill === 'hard' ? 1.4 : save.skill === 'easy' ? 0.6 : 1); if (r.itemAge < r.itemWait) return false;
  const ahead = d => racers.some(o => o !== r && r.z - o.z > 6 && r.z - o.z < d), behind = d => racers.some(o => o !== r && o.z - r.z > 5 && o.z - r.z < d), close = d => racers.some(o => o !== r && nearTo(o, r, d)), hunted = live.some(o => o.kind === 'missile' && o.tg === r), straight = !PATH || Math.abs(PATH.k(r.z - 25)) < 0.014;
  const go = { turbo: straight, missile: ahead(110), dust: r.place > 1 ? ahead(80) : behind(40), shock: close(24), push: close(17), shield: hunted || r.itemAge > 6, magnet: true, trap: behind(38) || hunted, soap: behind(38), mega: true }[r.item];
  if (go || r.itemAge > 11) { useItem(r); return true; } return false;
}
/* Which way round? Rivals pick a side route now and then, each to their own taste */
function circuitTarget(r, lat) {
  const a = r.ai, s = PATH.s(r.z), b = PATH.branches.find(q => s > q.a - 80 && s < q.b); a.target = clamp(a.target, -8.4, 8.4); if (!b) { a.br = undefined; return; }
  if (a.br === undefined) a.br = Math.random() < a.cut; const on = b.sg * lat > 10.2;
  if (a.br && !on && s > b.a && !b.joined(s)) a.br = false;
  if (on) a.target = b.c(Math.min(s + 10, b.b)); else if (a.br && s < b.b - 60) { if (s > b.a - 50) a.target = s < b.a - 22 ? b.sg * 8 : s < b.a ? b.sg * 9.5 : b.c(s + 12) + b.sg * 6; }
}
