/* =====================================================================
   BUILDING A CIRCUIT: road, barriers, floor, tunnels and the tools the tracks use to place things.
   Items for place() on a circuit: x, y, z in road space, or w: true for real world positions.
   ===================================================================== */
let anims = [];   // moving scenery: { f(t, dt), c: where, rad }
const _w1 = new THREE.Vector3(), _w2 = new THREE.Matrix4(), _w3 = new THREE.Matrix4(), _w4 = new THREE.Quaternion();
const pt = (x, y, s) => { W0(x, y, -s, _w1); return [_w1.x, _w1.y, _w1.z]; };
function itemMatrix(o, out) {
  const s = o.s === undefined ? 1 : o.s, a = Array.isArray(s);
  if (o.w) return out.copy(at(o.x, o.y || 0, o.z, o.rx || 0, o.ry || 0, o.rz || 0, a ? s[0] : s, a ? s[1] : s, a ? s[2] : s));
  _w4.copy(frameQuat(o.z, o.x)); W0(o.x, o.y || 0, o.z, _w1); _w3.compose(_w1, _w4, _w1.clone().set(1, 1, 1));
  return out.multiplyMatrices(_w3, at(0, 0, 0, o.rx || 0, o.ry || 0, o.rz || 0, a ? s[0] : s, a ? s[1] : s, a ? s[2] : s));
}
function placeWorld(geo, items, { material, shadow, receive }) {
  if (tier < 2 && !shadow && material !== glowMat && items.length > 60) items = items.filter((_, i) => i % 2);   // thinner grass and pebbles on lighter graphics settings
  if (material === kitMat) material = kitMany; if (material === glowMat) material = glowMany;
  if (!items.length) return; const groups = new Map(), rad = geo.boundingSphere ? geo.boundingSphere.radius + geo.boundingSphere.center.length() : 5;
  for (const o of items) { itemMatrix(o, _w2); const m = _w2.clone(), k = Math.floor(m.elements[12] / 95) + ',' + Math.floor(m.elements[14] / 95); if (!groups.has(k)) groups.set(k, []); groups.get(k).push([m, o]); }
  for (const list of groups.values()) {
    const im = new THREE.InstancedMesh(geo, material, list.length), c = new THREE.Vector3(); let r = 0;
    list.forEach(([m, o], i) => { (o.im = o.im || []).push([im, i]); im.setMatrixAt(i, m); im.setColorAt(i, lin(o.c === undefined ? 0xffffff : o.c)); c.add(_w1.setFromMatrixPosition(m)); }); c.multiplyScalar(1 / list.length);
    list.forEach(([m, o]) => { const s = o.s === undefined ? 1 : Array.isArray(o.s) ? Math.max(...o.s) : o.s; r = Math.max(r, _w1.setFromMatrixPosition(m).distanceTo(c) + rad * s); });
    im.receiveShadow = receive; im.castShadow = shadow; world.add(im); chunks.push({ m: im, c, rad: r, shadow });
  }
}
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere();
function cullCircuit() {
  camera.updateMatrixWorld(); _pm.multiplyMatrices(camera.projectionMatrix, _w2.copy(camera.matrixWorld).invert()); _fr.setFromProjectionMatrix(_pm); const me = player ? player.m.group.position : camera.position;
  for (const c of chunks) { _sp.center.copy(c.c); _sp.radius = c.rad; const d = c.c.distanceTo(camera.position) - c.rad; c.m.visible = d < L.fogFar && _fr.intersectsSphere(_sp) || (c.shadow && d < 25); c.m.castShadow = c.shadow && c.c.distanceTo(me) - c.rad < 80; }
  if (!paused) for (const a of anims) if (!a.c || a.c.distanceTo(camera.position) - (a.rad || 0) < Math.min(L.fogFar, 320)) a.f(time);
}
// one-off mesh in the world, drawn only when near
function solo(geo, o, material = kitMat, shadow = true) { const m = new THREE.Mesh(geo, material); itemMatrix(o, _w2); _w2.decompose(m.position, m.quaternion, m.scale); m.castShadow = shadow; m.receiveShadow = true; world.add(m); m.updateMatrixWorld(true); if (!geo.boundingSphere) geo.computeBoundingSphere(); chunks.push({ m, c: geo.boundingSphere.center.clone().applyMatrix4(m.matrixWorld), rad: geo.boundingSphere.radius * m.scale.x * 1.1, shadow }); return m; }
const animate = (m, f, rad = 20) => anims.push({ f, c: m.position.clone(), rad });
// a flat picture on a board
function poster(draw, w, h, o, glow = false, px = 512) { const g = new THREE.PlaneGeometry(w, h); return solo(g, o, (glow ? bmat : smat)({ map: canvasTex(px, Math.round(px * h / w), draw), roughness: 0.85, side: o.both ? THREE.DoubleSide : THREE.FrontSide }), false); }

/* Pull a profile [[x, y], ...] along the road between s0 and s1. lat and lift may be functions of s. col(i, edge) picks the colour */
function extrude(prof, s0, s1, col, { lat = 0, lift = 0, step = 4, flip = false, both = false, material, shadow = true } = {}) {
  const L0 = typeof lat === 'function' ? lat : () => lat, H0 = typeof lift === 'function' ? lift : () => lift, n = Math.max(1, Math.round((s1 - s0) / step));
  const ring = s => { const x = L0(s), y = H0(s); return prof.map(q => pt(x + q[0], y + q[1], s)); };
  let k = new Kit(), A = ring(s0), from = 0;
  const flush = () => { if (!k.p.length) return; const g = k.build(0); g.computeBoundingSphere(); const m = new THREE.Mesh(g, material || kitMat); m.castShadow = shadow; m.receiveShadow = true; world.add(m); chunks.push({ m, c: g.boundingSphere.center.clone(), rad: g.boundingSphere.radius, shadow }); k = new Kit(); };
  for (let i = 0; i < n; i++) {
    const B = ring(lerp(s0, s1, (i + 1) / n));
    for (let e = 0; e < prof.length - 1; e++) { const c = col(i, e, lerp(s0, s1, i / n)); if (c === null) continue; const q = [A[e], A[e + 1], B[e + 1], B[e]]; if (flip) k.face([...q].reverse(), c); else k.face(q, c); if (both) k.face(flip ? q : [...q].reverse(), both === true ? c : both); }
    A = B; if ((i + 1 - from) * step >= 90) { flush(); from = i + 1; }
  }
  flush();
}
// a strip of textured road between two lateral lines
function roadStrip(a, b, s0, s1, mat, { lift = () => 0, step = 3, v = 28, rel = false } = {}) {
  const span = 96; for (let q = s0; q < s1; q += span) {
    const e = Math.min(s1, q + span), n = Math.max(1, Math.round((e - q) / step)), pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) { const s = lerp(q, e, i / n), A = a(s), B = b(s), y = lift(s); for (let j = 0; j < 3; j++) { pos.push(...pt(lerp(A, B, j / 2), y, s)); uv.push(j / 2, (rel ? s - s0 : s) / v); } if (i) { const t = (i - 1) * 3; for (let j = 0; j < 2; j++) idx.push(t + j, t + j + 1, t + j + 3, t + j + 1, t + j + 4, t + j + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; world.add(m); chunks.push({ m, c: g.boundingSphere.center.clone(), rad: g.boundingSphere.radius, shadow: false });
  }
}
/* Tunnel: an arch of panels over the road. hole(s, e) can leave windows out */
function tunnel(s0, s1, { w = 14.2, h = 12, lat = 0, lift = 0, inside, outside, rib, hole, seg = 8, step = 4, square = false } = {}) {
  const prof = []; if (square) prof.push([-w, 0], [-w, h - 1.5], [-w + 1.5, h], [w - 1.5, h], [w, h - 1.5], [w, 0]); else for (let i = 0; i <= seg; i++) { const a = Math.PI * (1 - i / seg); prof.push([Math.cos(a) * w, Math.pow(Math.sin(a), 0.7) * h]); }
  const T = prof.map(q => [q[0] * 1.06, q[1] * 1.07]);
  extrude(prof, s0, s1, (i, e, s) => hole && hole(i, e) ? null : inside(i, e), { lat, lift, step, flip: true });
  extrude(T, s0, s1, (i, e, s) => hole && hole(i, e) ? null : outside(i, e), { lat, lift, step, flip: false });
  if (rib) for (const s of [s0, s1]) { const k = new Kit(), x = typeof lat === 'function' ? lat(s) : lat, y = typeof lift === 'function' ? lift(s) : lift; for (let i = 0; i < T.length - 1; i++) k.beam([T[i][0], T[i][1], 0], [T[i + 1][0], T[i + 1][1], 0], 0.75, rib, 7); place(k.build(0.1), [{ x, y, z: -s }]); }
}

/* ---------- floor or land ---------- */
let groundAt = () => 0;
function buildFloor(tex, size, y = -0.3, extra = {}) {
  groundAt = () => y; const [x0, x1, z0, z1] = PATH.box, cxm = (x0 + x1) / 2, czm = (z0 + z1) / 2, R = 420, g = new THREE.PlaneGeometry(R * 2, R * 2); g.rotateX(-Math.PI / 2); g.translate(cxm, y, czm); tex.repeat.set(R * 2 / size, R * 2 / size);
  const m = new THREE.Mesh(g, smat({ map: tex, roughness: 0.9, ...extra })); m.receiveShadow = true; world.add(m);
}
function buildLand(hill, tint, tex) {
  const [x0, x1, z0, z1] = PATH.box, M = 250, C = 7.5, nx = Math.ceil((x1 - x0 + 2 * M) / C), nz = Math.ceil((z1 - z0 + 2 * M) / C), H = new Float32Array((nx + 1) * (nz + 1)), pos = [], uv = [], col = [], idx = [], c = new THREE.Color(), near = [];
  const raw = (x, z) => { const q = PATH.near(x, z, 76), t = smooth(17, 74, q.d); return [lerp(q.lo - 0.75 - 0.5 * smooth(9, 16, q.d), hill(x, z, q.d), t), q.d]; };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 - M + i * C, z = z0 - M + j * C, [y, d] = raw(x, z); H[j * (nx + 1) + i] = y; near.push(d); pos.push(x, y, z); uv.push(x / 14, z / 14); }
  groundAt = (x, z) => { const a = clamp((x - x0 + M) / C, 0, nx - 0.01), b = clamp((z - z0 + M) / C, 0, nz - 0.01), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, w = nx + 1; return lerp(lerp(H[j * w + i], H[j * w + i + 1], u), lerp(H[(j + 1) * w + i], H[(j + 1) * w + i + 1], u), v); };
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, x = pos[k * 3], z = pos[k * 3 + 2], y = H[k], sl = Math.hypot(groundAt(x + 4, z) - y, groundAt(x, z + 4) - y) / 4; tint(c, x, y, z, sl, near[k]); const v = lerp(0.94, 1.06, hash2(i, j)); col.push(c.r * v, c.g * v, c.b * v); if (i < nx && j < nz) { const w = nx + 1; idx.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, smat({ map: tex, vertexColors: true, roughness: 1 })); m.receiveShadow = true; world.add(m);
}
const speckle = (base, n = 1500, a = 0.16) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { const v = sr() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${sr() * a})`; g.beginPath(); g.arc(sr() * w, sr() * h, 0.5 + sr() * 1.6, 0, 7); g.fill(); } }, true);

/* ---------- finding room for scenery ---------- */
// a spot beside the road, standing on the ground; null if another stretch of road is there
function side(s, lat, o = {}) { const q = pt(lat, 0, s), n = PATH.near(q[0], q[2], 50); if (n.d < (o.room || Math.min(Math.abs(lat), 18)) - 0.5) return null; frameAt(-s); return { w: true, x: q[0], z: q[2], y: groundAt(q[0], q[2]) + (o.up || 0), ry: Math.atan2(-F.t[0], -F.t[2]) + (o.turn || 0), ...o }; }
const sides = (list, ...a) => { const q = side(...a); if (q) list.push(q); return q; };
// n random spots between dMin and dMax from the road, at least gap apart
function around(n, dMin, dMax, gap = 0, used = []) { const [x0, x1, z0, z1] = PATH.box, out = []; for (let i = 0; i < n * 12 && out.length < n; i++) { const x = srr(x0 - dMax, x1 + dMax), z = srr(z0 - dMax, z1 + dMax), d = PATH.near(x, z, dMax + 16).d; if (d < dMin || d > dMax) continue; if (gap && used.some(q => Math.hypot(q[0] - x, q[1] - z) < gap)) continue; used.push([x, z]); out.push({ w: true, x, z, y: groundAt(x, z), d, ry: srr(0, 6.28) }); } return out; }
const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
const ball = (r, a = 16, b = 11) => new THREE.SphereGeometry(r, a, b);

/* ---------- course pieces, copied for every lap ---------- */
const laps = f => { for (let i = 0; i < LAPS; i++) f(-LAP * i, i); };
let kinds = {};
// a solid obstacle. Its look comes from L.props[kind]: [hx, hz, height, build(kit, glow)]
// (about a third are left out at random, so no two races are quite the same)
function ob(kind, s, lat) { const p = L.props[kind], it = { x: lat, z: -s, ry: random(-0.12, 0.12) }; if (Math.random() < 0.3) return; (kinds[kind] = kinds[kind] || []).push(it); laps(o => obstacles.push({ it, lat, z: -s + o, hx: p[0], hz: p[1], h: p[2] })); }
function ramp(s, lat, hw = 3.5, len = 9, h = 1.9) { stamp('ramp', lat, -s, { ry: 0, s: [hw / 3.5, h / 1.9, len / 9] }); laps(o => ramps.push({ lat, z0: -s + o, len, h, hw })); }
function trail(s, a, b = a, n = 7, gold = false, y = 1.4) { laps(o => { const g = gold || Math.random() < L.gold; for (let i = 0; i < n; i++) { const t = i / Math.max(1, n - 1), z = -s - i * 4 + o; if (z < FINISH_Z + 6) continue; addBall(lerp(a, b, t * t * (3 - 2 * t)), z, y, g && i === n >> 1); } }); }
function arc(s, lat, n = 7, top = 3.4) { laps(o => { for (let i = 0; i < n; i++) addBall(lat, -s - i * 4 + o, 2.4 + Math.sin(i / (n - 1) * Math.PI) * top, i === n >> 1); }); }
// something that slides or rolls across: base = middle, amp = how far each way
function mover(o) { const base = { base: 0, amp: 8, speed: 1, phase: random(0, 6), lat: 0, ...o }; laps((z, i) => movers.push({ ...base, z: -o.s + z, upd: i === 0 ? (m, dt) => { base.move(m, dt); movers.forEach(q => { if (q.twin === base) { q.lat = m.lat; q.off = m.off; } }); } : () => {}, twin: i ? base : null })); }
const slide = m => { m.lat = m.base + Math.sin(time * m.speed + m.phase) * m.amp; };
function puddle(s, lat, r, type, colors, o = {}) {   // a painted blob on the road with an effect
  const map = canvasTex(192, 192, (g, w) => { g.translate(w / 2, w / 2); const N = 14, R = Array.from({ length: N }, () => srr(0.72, 1)); const blob = k => { g.beginPath(); for (let i = 0; i <= N; i++) { const a = i / N * 6.283, a2 = (i + 1) / N * 6.283, q = R[i % N] * w * 0.48 * k, q2 = R[(i + 1) % N] * w * 0.48 * k, x = Math.cos(a) * q, y = Math.sin(a) * q; if (!i) g.moveTo((x + Math.cos(a2) * q2) / 2, (y + Math.sin(a2) * q2) / 2); else g.quadraticCurveTo(x, y, (x + Math.cos(a2) * q2) / 2, (y + Math.sin(a2) * q2) / 2); } g.closePath(); g.fill(); }; colors.forEach((c, i) => { g.fillStyle = c; blob(1 - i * 0.09); }); g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-w * 0.18 + i * 14, -w * 0.2 + i * 9, 13 - i * 2, 5, -0.5, 0, 7); g.fill(); } });
  roadStrip(() => lat - r, () => lat + r, s - r * 1.3, s + r * 1.3, smat({ map, transparent: true, depthWrite: false, roughness: o.matt ? 0.8 : 0.12, envMap: levelEnv(), envMapIntensity: 0.6 }), { lift: () => 0.05, step: 1.5, v: r * 2.6, rel: true }); addZone(-s + r * 1.05, lat, r * 2.1, r * 0.78, type, { c: colors[0], ...o });
}
// moving stripes on the road that carry you along (k > 0) or hold you back
function belt(s, lat, len, hw, k, c1, c2) {
  addZone(-s, lat, len, hw, 'belt', { k }); const tex = canvasTex(64, 64, g => { g.fillStyle = c1; g.fillRect(0, 0, 64, 64); g.fillStyle = c2; g.beginPath(); g.moveTo(6, 44); g.lineTo(32, 16); g.lineTo(58, 44); g.lineTo(58, 60); g.lineTo(32, 32); g.lineTo(6, 60); g.fill(); }, true), mat = L.night ? bmat({ map: tex }) : smat({ map: tex, roughness: 0.6 });
  roadStrip(() => lat - hw, () => lat + hw, s, s + len, mat, { lift: () => 0.05, v: hw * 2 }); if (k < 0) { tex.repeat.y = -1; } anims.push({ f: t => { tex.offset.y = -(Math.abs(k) * t / (hw * 2)) % 1; } });
  extrude([[-0.25, 0], [-0.25, 0.22], [0.25, 0.22], [0.25, 0]], s, s + len, () => 0xf3c22c, { lat: lat - hw, step: 6, shadow: false }); extrude([[-0.25, 0], [-0.25, 0.22], [0.25, 0.22], [0.25, 0]], s, s + len, () => 0xf3c22c, { lat: lat + hw, step: 6, shadow: false });
}
const jet = (o, f) => anims.push({ f, c: new THREE.Vector3(...pt(o.lat || 0, 0, o.s)), rad: 40 });
// steam or water that bursts out in turns. on(t) matches the hazard area
const pulse = (every, len, ph = 0) => t => (t + ph) % every < len;

/* ---------- the whole circuit ---------- */
function buildCircuit() {
  anims = []; kinds = {}; gateItems = []; const N = PATH.n, B = PATH.branches;
  if (L.ground3) L.ground3(); else buildFloor(speckle(L.ground), 14);
  const roadMat = smat({ map: roadTexture(false), roughness: L.gloss || 0.9 }); if (L.gloss) { roadMat.envMap = levelEnv(); roadMat.envMapIntensity = 0.55; }
  if (L.night) { roadMat.emissiveMap = roadTexture(true); roadMat.emissive = lin(0xffffff); roadMat.emissiveIntensity = 0.8; }
  roadStrip(() => -12, () => 12, 0, N, roadMat); const v = N / Math.round(N / 28); roadMat.map.repeat.y = 28 / v; if (roadMat.emissiveMap) roadMat.emissiveMap.repeat.y = 28 / v;
  // where a side route joins, the barrier on that side is open
  const gap = s => (L.gaps || []).some(g => s > g[0] && s < g[1]), open = (s, sg) => { if (gap(s)) return true; const b = PATH.branchAt(s); return b && b.sg === sg && Math.abs(b.c(s)) + b.w > 12 && Math.abs(b.c(s)) - b.w < 13; }, runs = (test, f) => { let a = null; for (let s = 0; s <= N; s += 3) { const ok = s < N && test(s); if (ok && a === null) a = s; if (!ok && a !== null) { f(a, Math.min(N, s)); a = null; } } if (a !== null) f(a, N); };
  const E = L.edge, rail = L.rail || [[-0.6, 0], [-0.5, 0.5], [-0.3, 1.35], [0.3, 1.35], [0.5, 0.5], [0.6, 0]], railCol = L.railCol || ((i, e) => E[i % 2]);
  const slab = [[0, 0.02], [2.6, -0.35], [2.9, -1.7], [2.5, -2.2]];
  for (const sg of [-1, 1]) {
    runs(s => !open(s, sg), (a, b) => { extrude(rail, a, b, (i, e) => railCol(i, e, sg), { lat: sg * 12.6 }); if (L.neon) extrude([[-0.12, 1.4], [0, 1.62], [0.12, 1.4]], a, b, i => L.neon[Math.floor(i / 6) % 2], { lat: sg * 12.6, material: glowMat, shadow: false, step: 6 }); });
    extrude(slab.map(q => [q[0] * sg, q[1]]), 0, N, (i, e) => e ? L.under || 0x3a3f50 : L.shoulder, { lat: sg * 12, flip: sg < 0, step: 4, shadow: false });
  }
  extrude([[14.5, -2.2], [-14.5, -2.2]], 0, N, () => L.under || 0x3a3f50, { step: 6, shadow: true, flip: false });
  // side routes
  for (const b of B) {
    const mat = b.mat ? b.mat() : roadMat, inner = s => b.sg * Math.max(b.sg * b.c(s) - b.w - 2.1, 11.4), outer = s => b.c(s) + b.sg * (b.w + 2.1); const lo = b.sg > 0 ? inner : outer, hi = b.sg > 0 ? outer : inner;
    roadStrip(lo, hi, b.a + 6, b.b - 6, mat, { lift: s => b.h(s) + 0.03, v: 10 });
    extrude(rail, b.a + 12, b.b - 12, (i, e) => railCol(i, e, b.sg), { lat: s => Math.max(12.6, Math.abs(b.c(s)) + b.w + 1.9) * b.sg, lift: b.h });
    runs(s => b.inside(s) && Math.abs(b.c(s)) - b.w >= 14.4, (p, q) => { extrude(rail, p, q, (i, e) => railCol(i, e, -b.sg), { lat: s => b.c(s) - b.sg * (b.w + 1.9), lift: b.h }); extrude([[-b.w - 2.6, -0.1], [-b.w - 2.4, -1.6], [b.w + 2.4, -1.6], [b.w + 2.6, -0.1]], p, q, () => L.under || 0x3a3f50, { lat: b.c, lift: b.h, step: 5, flip: true }); });
    // SHORTCUT boards well before it opens, in a green used for nothing else, then arrows at the mouth
    for (const [d, w] of [[95, 9], [55, 9]]) { const s = b.a - d, x = b.sg * 15.4; place(new Kit().box(0.7, 9, 0.7, 0x14301f, at(-3.4, 4.5, -0.3), 0.1).box(0.7, 9, 0.7, 0x14301f, at(3.4, 4.5, -0.3), 0.1).box(10.4, 4, 0.5, 0x0f2a1a, at(0, 8.6, -0.3), 0.15).build(0.1), [{ x, z: -s, y: -0.3 }]); const m = new THREE.Mesh(new THREE.PlaneGeometry(9.8, 3.4), bmat({ map: canvasTex(512, 178, (g, w, h) => { g.fillStyle = '#0f3a22'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4dff96'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#4dff96'; g.font = '62px "Bungee","Arial Black"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SHORTCUT', w / 2, 58, w - 50); for (let i = 0; i < 4; i++) { const cx0 = w / 2 + (i - 1.5) * 82, k = b.sg; g.beginPath(); g.moveTo(cx0 - 22 * k, 100); g.lineTo(cx0 + 4 * k, 100); g.lineTo(cx0 + 28 * k, 128); g.lineTo(cx0 + 4 * k, 156); g.lineTo(cx0 - 22 * k, 156); g.lineTo(cx0 + 2 * k, 128); g.fill(); } }) })); m.position.set(x, 8.3, -s + 0.05); world.add(m); track3(m, -s, 8); }
    const bd = new Kit().box(0.4, 3, 0.4, 0x2a2c38, at(0, 1.5, -0.2)).box(4.2, 2.6, 0.3, 0x1c2030, at(0, 3.4, 0)); const q = [{ x: b.sg * 13.6, z: -(b.a - 6), y: 0 }, { x: b.sg * 13.6, z: -(b.a - 26), y: 0 }]; place(bd.build(0.2), q); place(arrowGeo(b.sg, 3.4), q, { material: glowMat, shadow: false, receive: false });
  }
  buildPillars();
  startBoard = addGate(0, 'START', true); const [gate, lamps] = gateGeo(); place(gate, gateItems); place(lamps, gateItems, { material: glowMat, shadow: false, receive: false });
  L.scene(N); L.course(N);
  for (const k in kinds) { const K = new Kit(), G = new Kit(); L.props[k][3](K, G); place(K.build(0.3), kinds[k]); if (G.p.length) place(G.build(0), kinds[k], { material: glowMat, shadow: false, receive: false }); }
  stampCourse(); stampBoosts(); buildBoxes();
}
function buildPillars() {
  const P = L.pillar || [2.2, 0x6b7088], list = []; for (let s = 8; s < PATH.n; s += 22) for (const x of [-9, 9]) { const q = pt(x, -2.2, s), g = groundAt(q[0], q[2]), n = PATH.near(q[0], q[2], 34); if (q[1] - g < 2.2 || n.lo < q[1] - 5) continue; list.push({ w: true, x: q[0], y: g, z: q[2], s: [1, q[1] - g, 1] }); }
  for (const b of PATH.branches) for (let s = b.a + 50; s < b.b - 45; s += 16) { const q = pt(b.c(s), b.h(s) - 1.6, s), g = groundAt(q[0], q[2]); if (q[1] - g > 1) list.push({ w: true, x: q[0], y: g, z: q[2], s: [0.8, q[1] - g, 0.8] }); }
  if (!list.length) return; const k = new Kit(); if (L.pillarGeo) L.pillarGeo(k); else k.cyl(P[0], P[0], 1, P[1], at(0, 0.5, 0), 12); place(k.build(0), list);
}
