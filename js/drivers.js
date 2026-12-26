/* =====================================================================
   DRIVERS
   Three characters who can sit in any vehicle. Nothing here is a recorded animation: every frame the car's real motion
   (bends, speed, bumps, jumps) pushes on springs, the springs move the body, and the arms and legs reach for the wheel
   and pedals by themselves. So a driver always fits the car they're in and always moves with what it's doing.

   "Body space" below: the seat is at 0, +z is forward, +y is up, +x is the driver's LEFT. One unit is about one metre;
   SEATS says how big the driver is in each car.
   ===================================================================== */
const DRIVERS = {
  // stats: added to the car. feel: k and c are how stiff and how damped the body is, lean how far it goes into bends, up how much it bounces
  milo:  { name: 'Milo',  nick: 'The Duke', kind: 'Heavy', css: '#6fb0c9', sub: 'Heavy: faster and hard to shove, slower off the line',
           stats: { maxSpeed: 1, accel: -3, turn: -0.07, mass: 0.35 }, feel: { k: 95, c: 13, lean: 0.62, up: 0.6, head: 0.7, boost: -0.13 } },
  lupe:  { name: 'Lupe',  nick: 'Lucky',    kind: 'Light', css: '#ffd23f', sub: 'Light: sharper in bends, easy to shove',
           stats: { turn: 0.12, grip: 0.6, accel: 1, maxSpeed: -0.4, mass: -0.12 }, feel: { k: 72, c: 8, lean: 1.2, up: 1, head: 1.1, boost: -0.3 } },
  bobby: { name: 'Bobby', nick: 'Bolt',     kind: 'Quick', css: '#ff7a4a', sub: 'Quick: jumps off the line and sucks harder',
           stats: { accel: 5, pull: 10, turn: -0.03 }, feel: { k: 120, c: 7.5, lean: 0.9, up: 1.5, head: 0.95, boost: 0.24 } }
};
for (const k in DRIVERS) DRIVERS[k].key = k;
if (!DRIVERS[save.driver]) save.driver = 'lupe';

/* Where each car's driver sits. at: seat [forward, up, right] in the car, s: the driver's size, wheel: middle of the steering wheel,
   tilt: how far the wheel leans back, r: its size, rec: how far the driver leans forward (minus is back), feet: [forward, down, apart] in body space.
   hatch: stands in a roof hatch instead of sitting. bars: handlebar grips [forward, up, apart] instead of a wheel. */
const SEATS = {
  avocado:   { at: [-0.92, 1.92, 0],    s: 1.95, wheel: [-0.02, 2.88, 0],    tilt: 0.5,  r: 0.36, rec: -0.1 },
  pineapple: { at: [0.72, 3.2, 0],      s: 1.9,  wheel: [1.55, 4.36, 0],     tilt: 0.6,  r: 0.36, rec: 0.04, hatch: 3.76 },
  dragon:    { at: [-0.42, 1.98, 0],    s: 2,    wheel: [0.55, 2.98, 0],     tilt: 0.55, r: 0.38, rec: -0.08 },
  citrus:    { at: [-0.8, 1.84, 0],     s: 1.95, wheel: [0.12, 2.72, 0],     tilt: 0.55, r: 0.37, rec: -0.08 },
  sunset:    { at: [-0.72, 2.06, -0.48], s: 1.95, wheel: [0.16, 2.92, -0.48], tilt: 0.55, r: 0.37, rec: -0.08 },
  mantis:    { at: [-0.95, 2.62, 0],    s: 2,    bars: [0.52, 3.05, 0.98],    rec: 0.66, feet: [0.12, -0.56, 0.27] },
  coco:      { at: [-1, 2.15, 0],       s: 2,    wheel: [0, 3.1, 0],         tilt: 0.5,  r: 0.38, rec: -0.1 },
  grape:     { at: [-0.36, 2.6, 0],     s: 1.95, wheel: [0.46, 3.42, 0],     tilt: 0.55, r: 0.35, rec: -0.06 },
  mite:      { at: [-0.5, 3.94, 0],     s: 1.75, wheel: [0.3, 5.02, 0],      tilt: 0.6,  r: 0.34, rec: 0.04, hatch: 4.47 },
  dune:      { at: [-0.72, 1.64, -0.52], s: 1.95, wheel: [0.2, 2.64, -0.54], tilt: 0.55, r: 0.36, rec: -0.1 }
};
const POD_SEAT = { at: [0.2, 2.2, 0], s: 1.9, wheel: [1.05, 3.1, 0], tilt: 0.55, r: 0.36, rec: 0 };

/* ---------- loading, and a second outfit so no two racers look the same ---------- */
const CAST = {};
function loadDrivers(onLoad) {
  if (!THREE.GLTFLoader) return Promise.resolve();
  const loader = new THREE.GLTFLoader(), one = k => new Promise(res => loader.load(`models/${k}.glb`, g => {
    let mesh; g.scene.traverse(o => { if (o.isMesh) mesh = o; }); const m = mesh.material; m.metalness = Math.min(m.metalness, 0.25); m.userData.shared = true; mesh.geometry.userData.shared = true;
    CAST[k] = { scene: g.scene, looks: [m, null] }; res();
  }, undefined, () => { CAST[k] = { failed: true }; res(); })).then(() => onLoad(k));
  return one(save.driver).then(() => Promise.all(Object.keys(DRIVERS).filter(k => k !== save.driver).map(one)));
}
const driverReady = () => !!CAST[save.driver];
/* The second outfit: only the main cloth colour changes. Skin, hair, leather and white stay.
   hue it looks for, how far either side, least saturation, brightness from and to; then the hue shift, and saturation and brightness multipliers */
const CLOTH = { milo: [187, 26, 0.12, 0.1, 0.6, 170, 2.6, 1.25], lupe: [40, 7, 0.6, 0.3, 1, 150, 0.8, 0.82], bobby: [13, 9, 0.64, 0.2, 1, 200, 0.85, 0.95] };
function lookMat(k, n) {
  const C = CAST[k]; if (!n) return C.looks[0]; if (C.looks[1]) return C.looks[1];
  const src = C.looks[0].map.image, w = 512, c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, w, w);
  const im = g.getImageData(0, 0, w, w), d = im.data, [hc, hw, s0, v0, v1, sh, sm, vm] = CLOTH[k], c01 = v => clamp(v, 0, 1);
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gr = d[i + 1], b = d[i + 2], mx = Math.max(r, gr, b), D = mx - Math.min(r, gr, b); if (!D) continue; const V = mx / 255, S = D / mx;
    let h = (mx === r ? ((gr - b) / D + 6) % 6 : mx === gr ? (b - r) / D + 2 : (r - gr) / D + 4) * 60; const dh = Math.abs((h - hc + 540) % 360 - 180);
    const W = c01((hw * 1.6 - dh) / (hw * 0.6)) * c01((S - s0 + 0.06) / 0.12) * c01((V - v0 + 0.05) / 0.1) * c01((v1 + 0.1 - V) / 0.1); if (!W) continue;   // soft edges, so no speckles
    h = ((h + sh) % 360) / 60; const M = c01(V * vm) * 255, C2 = M * c01(S * sm), lo = M - C2, x = C2 * (1 - Math.abs(h % 2 - 1)), q = [[C2, x, 0], [x, C2, 0], [0, C2, x], [0, x, C2], [x, 0, C2], [C2, 0, x]][h | 0];
    d[i] += (q[0] + lo - r) * W; d[i + 1] += (q[1] + lo - gr) * W; d[i + 2] += (q[2] + lo - b) * W;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c), o = C.looks[0].map; t.flipY = o.flipY; t.encoding = o.encoding; t.wrapS = o.wrapS; t.wrapT = o.wrapT; t.anisotropy = 4;
  const m = C.looks[0].clone(); m.map = t; m.userData.shared = true; return C.looks[1] = m;
}

/* ---------- small maths helpers (they reuse the same few objects, so nothing piles up while racing) ---------- */
const _dm = new THREE.Matrix4(), _dq = new THREE.Quaternion(), _dq2 = new THREE.Quaternion(), _de = new THREE.Euler(0, 0, 0, 'YXZ'), _dv = Array.from({ length: 10 }, () => new THREE.Vector3());
const turnQ = (q, pitch, yaw, roll) => q.setFromEuler(_de.set(pitch, yaw, roll));
const frameQ = (q, dir, n) => { const x = _dv[8].copy(dir).normalize(), y = _dv[9].copy(n).addScaledVector(x, -n.dot(x)).normalize(); _dv[7].crossVectors(x, y); return q.setFromRotationMatrix(_dm.makeBasis(x, y, _dv[7])); };
class Spring { constructor(x = 0) { this.x = x; this.v = 0; } to(t, k, c, dt) { this.v += ((t - this.x) * k - this.v * c) * dt; this.x += this.v * dt; return this.x; } }

/* ---------- a character ready to be posed ---------- */
const WHEEL_GEO = {};
function wheelGeo(r) {
  if (WHEEL_GEO[r]) return WHEEL_GEO[r];
  const k = new Kit(); k.geo(new THREE.TorusGeometry(r, 0.055, 8, 28), 0x2b2430); for (const a of [0, 2.1, -2.1]) k.geo(new THREE.BoxGeometry(0.07, r, 0.04), 0x8f97a6, at(Math.sin(a) * r * -0.5, Math.cos(a) * r * -0.5, 0, 0, 0, -a)); k.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14), 0xe8b02a, at(0, 0, 0.01, Math.PI / 2));
  const g = k.build(0); g.userData.shared = true; return WHEEL_GEO[r] = g;
}
let wheelMat = null, hatchGeo = null;
function seatDriver(m, carKey, who, look) {
  const C = CAST[who]; if (!C || !C.scene) return null;
  const S = m.glb ? SEATS[carKey] : POD_SEAT, F = DRIVERS[who].feel;
  // copy the character with a skeleton of its own
  const body = C.scene.clone(true), bones = {}; let src, mesh; C.scene.traverse(o => { if (o.isSkinnedMesh) src = o; }); body.traverse(o => { if (o.isSkinnedMesh) mesh = o; if (o.isBone) bones[o.name.replace('mixamorig', '')] = o; });
  mesh.skeleton = new THREE.Skeleton(src.skeleton.bones.map(b => bones[b.name.replace('mixamorig', '')]), src.skeleton.boneInverses); mesh.material = lookMat(who, look); mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.shared = true;
  const root = new THREE.Group(); root.add(body); body.updateMatrixWorld(true);
  const B = n => bones[n], sp = B('Spine1') ? ['Spine', 'Spine1', 'Spine2'] : ['Spine02', 'Spine01', 'Spine'], rest = new Map();
  for (const n in bones) { const b = bones[n]; rest.set(b, { q: b.getWorldQuaternion(new THREE.Quaternion()), p: new THREE.Vector3().setFromMatrixPosition(b.matrixWorld), wq: new THREE.Quaternion(), wp: new THREE.Vector3(), d: new THREE.Quaternion() }); }
  const hips = B('Hips'), armature = hips.parent; const D = { who, look, F, S, root, mesh, rest, hips, armInv: new THREE.Matrix4().copy(armature.matrixWorld).invert(), armQ: armature.getWorldQuaternion(new THREE.Quaternion()),
    spine: sp.map(B), neck: B('Neck') || B('neck'), head: B('Head'), side: {}, tails: [], fingers: { 1: [], '-1': [] } };
  const limb = (a, b, c, n) => { const A = rest.get(a), Bm = rest.get(b), E = rest.get(c), d1 = Bm.p.clone().sub(A.p), d2 = E.p.clone().sub(Bm.p); return { a, b, c, l1: d1.length(), l2: d2.length(), q1: frameQ(new THREE.Quaternion(), d1, n).invert().clone(), q2: frameQ(new THREE.Quaternion(), d2, n).invert().clone() }; };
  for (const [s, L] of [[1, 'Left'], [-1, 'Right']]) D.side[s] = { shoulder: B(L + 'Shoulder'), arm: limb(B(L + 'Arm'), B(L + 'ForeArm'), B(L + 'Hand'), new THREE.Vector3(0, -s, 0)), leg: limb(B(L + 'UpLeg'), B(L + 'Leg'), B(L + 'Foot'), new THREE.Vector3(1, 0, 0)), toe: B(L + 'ToeBase'), at: new THREE.Vector3(s * 0.2, 0.5, 0.35), curl: -1 };
  for (const n in bones) { const q = n.match(/^(Left|Right)Hand(Index|Middle|Ring|Pinky)(\d)/); if (q) { const s = q[1] === 'Left' ? 1 : -1, b = bones[n], P = rest.get(b.parent); D.fingers[s].push({ b, a: P.q.clone().invert(), q: rest.get(b).q, n: Object.keys(bones).filter(x => x.startsWith(q[1] + 'Hand' + q[2])).length }); } }
  for (const [n, g] of [['Bone_043', 1], ['Bone_042', 1.2], ['Bone_045', 0.35], ['Bone_044', 0.45], ['Bone_047', 0.35], ['Bone_046', 0.45]]) if (B(n)) D.tails.push({ b: B(n), g, s: new Spring(), r: new Spring(), ph: n.charCodeAt(7) });
  // into the car: turned to face forward, at the seat
  root.scale.setScalar(S.s); root.rotation.y = Math.PI / 2; root.position.set(...S.at); m.model.add(root);
  wheelMat = wheelMat || (() => { const w = smat({ color: 0xffffff, vertexColors: true, roughness: 0.5 }); w.userData.shared = true; return w; })();
  if (S.wheel) {
    D.wheel = new THREE.Group(); D.wheel.position.set(...S.wheel); const cT = Math.cos(S.tilt), sT = Math.sin(S.tilt); D.wheel.quaternion.setFromRotationMatrix(_dm.makeBasis(_dv[0].set(0, 0, 1), _dv[1].set(sT, cT, 0), _dv[2].set(-cT, sT, 0))); m.model.add(D.wheel);
    const put = (g, z) => { const w = new THREE.Mesh(g, wheelMat); w.castShadow = true; w.userData.shared = true; w.position.z = z || 0; D.wheel.add(w); return w; };
    D.rim = put(wheelGeo(S.r)); WHEEL_GEO.stalk = WHEEL_GEO.stalk || (() => { const g = new Kit().geo(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 10), 0x4a4552, at(0, 0, -0.35, Math.PI / 2)).build(0); g.userData.shared = true; return g; })(); if (!S.hatch) put(WHEEL_GEO.stalk); else { const p = new THREE.Mesh(WHEEL_GEO.stalk, wheelMat), h = S.wheel[1] - S.hatch + 0.1; p.rotation.x = -Math.PI / 2; p.scale.z = h / 0.7; p.position.set(S.wheel[0] + 0.04, S.wheel[1], S.wheel[2]); p.castShadow = true; p.userData.shared = true; m.model.add(p); }   // through a hatch the wheel stands on a post
  }
  if (S.hatch) {   // a round hatch in the roof
    hatchGeo = hatchGeo || (() => { const g = new Kit().geo(new THREE.TorusGeometry(0.82, 0.13, 10, 32).rotateX(Math.PI / 2), 0x5a4a52).geo(new THREE.CylinderGeometry(0.8, 0.8, 0.05, 28), 0x1a1620, at(0, 0.02, 0)).build(0); g.userData.shared = true; return g; })();
    const h = new THREE.Mesh(hatchGeo, wheelMat); h.position.set(S.at[0] + 0.05, S.hatch, S.at[2]); h.castShadow = h.receiveShadow = true; h.userData.shared = true; m.model.add(h);
  }
  // the body's springs
  Object.assign(D, { roll: new Spring(), pitch: new Spring(), up: new Spring(), yaw: new Spring(), hRoll: new Spring(), hPitch: new Spring(), hYaw: new Spring(), turnW: new Spring(), act: null, look1: 0, lookT: 0, lookCd: random(1, 4), lastVy: 0, t: random(0, 9), hand: { 1: 1, '-1': 1 } });
  return D;
}
function act(r, k, d) { const D = r.m.driver; if (D && (!D.act || D.act.k !== 'win')) D.act = { k, t: 0, d }; }

/* ---------- posing ---------- */
const _tw = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()], _hq = new THREE.Quaternion();
/* turn a bone by d, measured from the standing pose, and work out where it ends up */
function setBone(D, b, parent, d) {
  const R = D.rest.get(b), P = D.rest.get(parent); R.d.copy(d); R.wq.copy(d).multiply(R.q); b.quaternion.copy(_dq2.copy(P.wq).invert()).multiply(R.wq);
  R.wp.copy(R.p).sub(P.p).applyQuaternion(P.d).add(P.wp); return R;
}
/* two-bone reach: upper and lower part bend so that the end lands on the target; pole = where the elbow or knee points */
function reach(D, limb, parent, target, pole) {
  const P = D.rest.get(parent), A = D.rest.get(limb.a), a = _dv[0].copy(A.p).sub(P.p).applyQuaternion(P.d).add(P.wp), T = _dv[1].copy(target).sub(a), len = clamp(T.length(), 0.08, (limb.l1 + limb.l2) * 0.998); T.normalize();
  const out = _dv[2].copy(pole).addScaledVector(T, -pole.dot(T)).normalize(), c = clamp((limb.l1 * limb.l1 + len * len - limb.l2 * limb.l2) / (2 * limb.l1 * len), -1, 1), s = Math.sqrt(1 - c * c);
  const u = _dv[3].copy(T).multiplyScalar(c).addScaledVector(out, s), e = _dv[4].copy(u).multiplyScalar(limb.l1), f = _dv[5].copy(T).multiplyScalar(len).sub(e), n = _dv[6].crossVectors(out, T).normalize();
  setBone(D, limb.a, parent, frameQ(_dq, u, n).multiply(limb.q1)); setBone(D, limb.b, limb.a, frameQ(_dq, f, n).multiply(limb.q2));
}
function curl(D, s, k) {   // 0 open hand, 1 fist
  const H = D.side[s]; if (Math.abs(H.curl - k) < 0.02) return; H.curl = k;
  for (const f of D.fingers[s]) f.b.quaternion.copy(f.a).multiply(_dq.setFromAxisAngle(_dv[0].set(0, 0, 1), -s * (0.12 + k * 1.15) * 3 / Math.max(2, f.n))).multiply(f.q);
}
const _t = new THREE.Vector3(), _p = new THREE.Vector3();
function poseDriver(r, dt) {
  const D = r.m.driver; if (!D) return;
  if (!r.m.group.visible || (r !== player && r.m.group.position.distanceToSquared(camera.position) > 8100)) return;
  dt = Math.min(dt, 0.05); const S = D.S, F = D.F, sp = Math.hypot(r.vx, r.vz), ratio = clamp(sp / 45, 0, 1), menu = state === 'menu', bike = !!S.bars, T = D.t += dt, live = calm() ? 0.35 : 1;
  const steer = r.steerVis, air = !r.loop && r.y > 0.5 && r.airTime > 0.25, hit = r.spin > 0, back = r.fwd < -2 && !menu;

  /* 1. What the car is doing to the body */
  const vy = r.vy + r.bobV * 0.5, jolt = dt > 0 ? clamp(vy - D.lastVy, -14, 14) : 0; D.lastVy = vy;
  D.up.v -= jolt * 0.045 * F.up * live;                                        // a hard landing squashes, a drop floats them off the seat
  if (r.bonkCd > 0.48 && !D.bonked) { D.pitch.v += 5.5; D.hPitch.v += 7; D.bonked = true; } else if (r.bonkCd <= 0) D.bonked = false;
  let roll = (0.4 * steer * (0.3 + 0.7 * ratio) + 0.3 * r.drift) * F.lean, pitch = clamp(-(r.push || 0) * 0.0045, -0.16, 0.2) + (r.boosting || r.turbo > 0 ? F.boost : 0) + (air ? clamp(-r.vy * 0.02, -0.15, 0.2) : 0);
  let up = 0, yaw = -0.1 * steer, hYaw = -(0.5 * steer * (0.4 + 0.6 * ratio) + 0.42 * r.drift) * F.head, hPitch = 0, hRoll = 0;
  if (bike) { roll *= 1.35; pitch *= 0.6; }

  /* 2. Things they do on their own */
  const L = _t, tgt = { 1: null, '-1': null }, open = { 1: 1, '-1': 1 };   // hand targets, if they let go of the wheel
  if (!menu && !hit && !back && !air && state === 'racing') {   // a glance at whoever is alongside, or behind
    D.lookCd -= dt; if (D.lookT > 0) D.lookT -= dt; else if (D.lookCd <= 0) {
      D.lookCd = random(1.6, 3.5); const x0 = latOf(r.x, r.z); let side = 0, rear = 0;
      for (const o of racers) if (o !== r) { const g = gapZ(o.z, r.z), dx = latOf(o.x, o.z) - x0; if (Math.abs(g) < 6 && Math.abs(dx) < 10) side = -Math.sign(dx) * 0.95; else if (g > 5 && g < 20) rear = -Math.sign(dx || 1) * 1.35; }
      if (Math.abs(steer) < 0.35 && !r.drift && (side || rear)) { D.look1 = side || rear; D.lookT = side ? random(0.6, 1.1) : 0.7; }
    }
    if (D.lookT > 0) { hYaw += D.look1; yaw += D.look1 * 0.22; }
  }
  if (back) { hYaw = -1.25; yaw = -0.45; pitch = 0.05; }
  if (state === 'countdown' || menu) {   // waiting
    if (D.who === 'milo') { hPitch += Math.sin(T * 2.2) * 0.05; hYaw += Math.sin(T * 0.5) * 0.16; } else if (D.who === 'lupe') { hYaw += Math.sin(T * 0.9) * 0.4; hRoll += Math.sin(T * 1.8) * 0.06; roll += Math.sin(T * 1.8) * 0.05; } else { up += Math.abs(Math.sin(T * 5)) * 0.028; hYaw += Math.sin(T * 1.3) * 0.22; pitch += Math.sin(T * 5) * 0.03; }
  }
  if (r.finished && !menu && (!D.act || D.act.k !== 'win' && D.act.k !== 'lose')) D.act = { k: r.place <= 3 ? 'win' : 'lose', t: 0, d: 99 };
  const A = D.act; if (A && (A.t += dt) > A.d) D.act = null;
  const set = (s, x, y, z, o = 0) => { tgt[s] = [x * s, y, z]; open[s] = o; }, w = Math.sin(T * 9), cel = A && (A.k === 'win' || A.k === 'cheer');
  if (hit) { const q = T * 17; set(1, 0.42 + 0.08 * Math.sin(q), 0.98 + 0.12 * Math.cos(q), 0.12, 0); set(-1, 0.42 + 0.08 * Math.cos(q), 0.98 + 0.12 * Math.sin(q * 1.1), 0.12, 0); hRoll += Math.sin(q * 0.8) * 0.35; hYaw += Math.cos(q * 0.6) * 0.5; roll += Math.sin(q * 0.5) * 0.18; }
  else if (r.zap > 0) { roll += Math.sin(T * 71) * 0.07; hRoll += Math.sin(T * 83) * 0.12; hPitch -= 0.15; }
  else if (cel) {
    if (D.who === 'milo') { set(-1, 0.44, 1.16 + 0.05 * Math.sin(T * 4), 0.14, 1); up += 0.03; hPitch += 0.1 * Math.sin(T * 4); hYaw += 0.3; }                                        // one cool fist
    else if (D.who === 'lupe') { set(1, 0.46 + 0.09 * w, 1.2, 0.06); set(-1, 0.46 - 0.09 * w, 1.2, 0.06); roll += 0.15 * Math.sin(T * 4.5); hRoll -= 0.12 * Math.sin(T * 4.5); up += 0.09; }   // both arms up, swaying
    else { set(1, 0.42, 0.86 + 0.36 * Math.max(0, w), 0.2, 1); set(-1, 0.42, 0.86 + 0.36 * Math.max(0, -w), 0.2, 1); up += 0.05 + 0.08 * Math.abs(w); pitch -= 0.05; }                     // pumping fists, bouncing
  } else if (A && A.k === 'lose') { pitch += 0.26; hPitch += 0.38; hYaw += Math.sin(T * 2.4) * 0.24; }
  else if (A && A.k === 'wave') { set(-1, 0.46 + 0.1 * Math.sin(T * 11), 1.14, 0.14); hYaw -= 0.15; hRoll += 0.1; }
  else if (A && A.k === 'throw') { const q = A.t / A.d; q < 0.42 ? set(-1, 0.4, 0.95, -0.22, 1) : set(-1, 0.16, 0.86, 0.5, 0); yaw += q < 0.42 ? -0.3 : 0.32; pitch += q < 0.42 ? -0.1 : 0.16; }
  else if (A && A.k === 'pump') { set(1, 0.36, 0.86 + 0.14 * Math.sin(A.t * 16), 0.24, 1); hYaw += 0.25; }
  else if (air && r.airTime > 0.4) {   // showing off in the air
    if (D.who === 'milo') { set(-1, 0.17, 0.98, 0.24); hYaw += 0.2; } else if (D.who === 'lupe') { set(1, 0.48, 1.18, 0.02); set(-1, 0.48, 1.18, 0.02); hPitch -= 0.18; up += 0.05; } else { set(1, 0.52, 0.72, -0.05); set(-1, 0.52, 0.72, -0.05); up += 0.1; pitch += 0.1; }
  }

  /* 3. The springs */
  const n = dt > 0.022 ? 2 : 1, h = dt / n, k = F.k, c = F.c; for (let i = 0; i < n; i++) {
    D.roll.to(roll, k, c, h); D.pitch.to(pitch, k, c, h); D.up.to(up, k * 1.7, c * 1.2, h); D.yaw.to(yaw, k, c * 1.3, h); D.turnW.to(clamp(steer + r.drift * 0.35, -1.2, 1.2) * 1.15, 160, 20, h);
    D.hYaw.to(hYaw, k * 1.2, c * 1.35, h); D.hPitch.to(hPitch - (D.pitch.x + S.rec) * (bike ? 0.95 : 0.75) - (bike ? 0.4 : 0.03), k * 0.9, c, h); D.hRoll.to(hRoll - D.roll.x * 0.62 - r.m.model.rotation.x * 0.6, k * 0.9, c, h);   // the head stays level and a beat behind
  }
  D.up.x = clamp(D.up.x, -0.09, 0.24); D.roll.x = clamp(D.roll.x, -0.8, 0.8); D.pitch.x = clamp(D.pitch.x, -0.5, 0.6);
  const shake = r.boosting || r.turbo > 0 ? Math.sin(T * 60) * 0.006 * live : 0, breath = Math.sin(T * 2.1) * 0.012;

  /* 4. Hips and spine */
  const hR = D.rest.get(D.hips), sq = Math.min(0, D.up.x), aP = (S.rec + D.pitch.x) / 3 + -sq * 0.9, aR = D.roll.x / 3.4, aY = D.yaw.x / 3;
  turnQ(hR.d, bike ? 0.35 : -0.05 + S.rec * 0.4, D.yaw.x * 0.3, D.roll.x * 0.25); hR.wq.copy(hR.d).multiply(hR.q); hR.wp.set(-D.roll.x * 0.05, 0.13 + D.up.x + shake, 0);
  D.hips.position.copy(hR.wp).applyMatrix4(D.armInv); D.hips.quaternion.copy(_dq2.copy(D.armQ).invert()).multiply(hR.wq);
  let par = D.hips; const inc = turnQ(_tw[0], aP + breath * 0.4, aY, aR); for (const b of D.spine) { setBone(D, b, par, _tw[1].copy(D.rest.get(par).d).multiply(inc)); par = b; }
  const chest = par, half = turnQ(_tw[0], D.hPitch.x / 2, D.hYaw.x / 2, D.hRoll.x / 2); setBone(D, D.neck, chest, _tw[1].copy(D.rest.get(chest).d).multiply(half)); setBone(D, D.head, D.neck, _tw[1].copy(D.rest.get(D.neck).d).multiply(half));

  /* 5. Hair and scarf: blown back by speed, swinging after the head */
  for (const q of D.tails) { const wind = (0.75 * ratio + (r.boosting ? 0.35 : 0)) * q.g, fl = Math.sin(T * (9 + 8 * ratio) + q.ph) * 0.12 * ratio * q.g; q.s.to(wind - D.hPitch.v * 0.03 + D.up.v * 0.25, 60, 6, dt); q.r.to((-D.hRoll.v - D.roll.v) * 0.09 + D.hYaw.v * 0.05, 55, 5, dt); const p = q.b.parent; setBone(D, q.b, p, _tw[1].copy(D.rest.get(p).d).multiply(turnQ(_tw[0], clamp(q.s.x + fl, -0.4, 1.4), 0, clamp(q.r.x * q.g, -0.7, 0.7)))); }

  /* 6. Hands: on the wheel, unless there's something better to do */
  if (D.rim) D.rim.rotation.z = -D.turnW.x;
  const inv = 1 / S.s, toBody = (v, X, Y, Z) => v.set(-(Z - S.at[2]) * inv, (Y - S.at[1]) * inv, (X - S.at[0]) * inv), fast = 1 - Math.exp(-dt * (hit ? 26 : 17));
  for (const s of [1, -1]) {
    const H = D.side[s]; H.lift = lerp(H.lift || 0, tgt[s] && tgt[s][1] > 0.8 ? 1 : 0, fast); setBone(D, H.shoulder, chest, _tw[1].copy(D.rest.get(chest).d).multiply(turnQ(_tw[0], 0, 0, s * 0.42 * H.lift)));   // raised arms lift the shoulders too
    if (tgt[s]) { L.set(...tgt[s]); L.y += D.up.x; }
    else if (bike) toBody(L, S.bars[0] + s * steer * 0.12, S.bars[1], S.at[2] - s * S.bars[2]);
    else { const a = -s * 1.25 + D.turnW.x, cT = Math.cos(S.tilt), sT = Math.sin(S.tilt), R = S.r; toBody(L, S.wheel[0] + R * Math.cos(a) * sT - 0.12 * cT, S.wheel[1] + R * Math.cos(a) * cT + 0.12 * sT, S.wheel[2] + R * Math.sin(a)); }
    H.free = lerp(H.free || 0, tgt[s] ? 1 : 0, fast); H.at.lerp(L, H.free > 0.03 || tgt[s] ? fast : 1);
    _p.set(s * (tgt[s] ? 0.9 : 0.75), tgt[s] ? -0.5 : -0.75, tgt[s] ? -0.3 : -0.35); reach(D, H.arm, H.shoulder, H.at, _p);
    const fa = D.rest.get(H.arm.b).d; setBone(D, H.arm.c, H.arm.b, _tw[1].copy(fa).multiply(turnQ(_tw[0], tgt[s] ? 0 : -0.35, 0, s * (tgt[s] ? 0.1 : 0.45)))); curl(D, s, tgt[s] ? open[s] : 1);
  }

  /* 7. Legs: forward to the pedals, down through a hatch, or on the bike's pegs */
  const ft = S.feet || (S.hatch ? [0.02, -0.5, 0.1] : [0.5, -0.06, 0.13]);
  for (const s of [1, -1]) {
    const H = D.side[s]; _t.set(s * ft[2], ft[1], ft[0] + (s < 0 && !S.hatch && !bike ? (r.boosting ? 0.04 : 0) : 0)); _p.set(s * (bike ? 0.55 : 0.25), S.hatch ? 0 : 0.8, S.hatch ? 1 : 0.6); reach(D, H.leg, D.hips, _t, _p);
    setBone(D, H.leg.c, H.leg.b, turnQ(_tw[1], bike ? 0.25 : S.hatch ? 0.2 : -0.75, s * 0.12, 0));
  }
}

/* ---------- who drives what ---------- */
const withDriver = (def, who) => { const d = { ...def }, s = DRIVERS[who].stats; for (const p in s) if (!(def.perfect && s[p] < 0)) d[p] = (d[p] || 1) + s[p]; return d; };
function pickCrew(n) {   // rivals: everyone in a different look, never the player's
  const all = []; for (const k in DRIVERS) for (const l of [0, 1]) if (k !== save.driver || l) all.push([k, l]);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } return all.slice(0, n);
}
const face = r => r.who ? `<img class="face" src="img/driver-${r.who}${r.look ? '-2' : ''}.webp" alt="${DRIVERS[r.who].name}">` : '';
function pickDriver(k) { audioInit(); save.driver = k; persist(); renderMenu(); setupRacers(); checkReady(); popT = 0; act(player, 'cheer', 1.8); tone({ milo: 330, lupe: 660, bobby: 520 }[k], 0.1, 'triangle', 0.13, null); tone({ milo: 392, lupe: 880, bobby: 780 }[k], 0.14, 'triangle', 0.13, null, 0.09); }
function renderDrivers() {
  $('driverCards').innerHTML = Object.entries(DRIVERS).map(([k, d]) => `<button class="driver" type="button" data-driver="${k}" aria-pressed="${save.driver === k}" title="${d.sub}" style="--c:${d.css}"><img src="img/driver-${k}.webp" alt=""><span><b>${d.name}</b><i>“${d.nick}”</i><em>${d.kind}</em></span></button>`).join('');
}
$('driverCards').addEventListener('click', e => { const b = e.target.closest('[data-driver]'); if (b) pickDriver(b.dataset.driver); });
