/* =====================================================================
   CIRCUITS: closed 3D race tracks with laps, hills, banked bends and side routes.

   The driving code works in "road space": z runs along the road (forward is minus z), x is the
   distance from the middle, y is the height above the surface. On the four rally tracks that is
   also the real world. On a circuit the road is a closed curve, and everything is moved into
   the world through the road's frame at that point: W() for points, toWorld() for objects.
   Laps simply carry on along z, so nothing special happens at the start line.
   ===================================================================== */
let PATH = null;
const F = { p: [0, 0, 0], r: [1, 0, 0], u: [0, 1, 0], t: [0, 0, -1] };   // the last frame looked up
const pathCache = {};
const wrapN = (i, n) => ((i % n) + n) % n;

function makePath(L) {
  if (pathCache[L.id]) return pathCache[L.id];
  const curve = new THREE.CatmullRomCurve3(L.path.map(p => new THREE.Vector3(p[0], p[2] || 0, p[1])), true, 'centripetal');
  let pts = curve.getPoints(1600).slice(0, 1600).map(p => [p.x, p.y, p.z]);
  // even out the spacing to one metre, then round off the kinks
  const even = src => { const n = src.length, d = [0]; for (let i = 0; i < n; i++) { const a = src[i], b = src[(i + 1) % n]; d.push(d[i] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); } const len = d[n], N = Math.round(len), out = []; let j = 0; for (let i = 0; i < N; i++) { const s = i / N * len; while (d[j + 1] < s) j++; const t = (s - d[j]) / (d[j + 1] - d[j] || 1), a = src[j], b = src[(j + 1) % n]; out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]); } return out; };
  const blur = (src, w, ax) => { const n = src.length, out = src.map(p => [...p]); for (const a of ax) { let sum = 0; for (let i = -w; i <= w; i++) sum += src[wrapN(i, n)][a]; for (let i = 0; i < n; i++) { out[i][a] = sum / (2 * w + 1); sum += src[wrapN(i + w + 1, n)][a] - src[wrapN(i - w, n)][a]; } } return out; };
  pts = even(pts); for (let k = 0; k < 3; k++) pts = blur(pts, 7, [0, 2]); for (let k = 0; k < 3; k++) pts = blur(pts, 11, [1]); pts = even(pts);
  const n = pts.length, D = new Float32Array(n * 12), K = new Float32Array(n), H2 = new Float32Array(n), dir = i => { const a = pts[wrapN(i - 2, n)], b = pts[wrapN(i + 2, n)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; };
  const T = pts.map((_, i) => dir(i)), smoothArr = (A, w) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { let s = 0; for (let k = -w; k <= w; k++) s += A[wrapN(i + k, n)]; o[i] = s / (2 * w + 1); } return o; };
  for (let i = 0; i < n; i++) { const a = T[wrapN(i - 3, n)], b = T[wrapN(i + 3, n)], h1 = Math.atan2(a[2], a[0]), h2 = Math.atan2(b[2], b[0]); let d = h2 - h1; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; K[i] = d / 6; H2[i] = (b[1] - a[1]) / 6; }
  const k = smoothArr(K, 4), h2 = smoothArr(H2, 3), roll = smoothArr(smoothArr(k, 14), 10);
  for (let i = 0; i < n; i++) {
    const t = T[i], l = Math.hypot(t[0], t[2]), rf = [-t[2] / l, 0, t[0] / l], u0 = [rf[1] * t[2] - rf[2] * t[1], rf[2] * t[0] - rf[0] * t[2], rf[0] * t[1] - rf[1] * t[0]];
    const f = clamp(roll[i] * (L.bank === undefined ? 11 : L.bank), -0.36, 0.36), c = Math.cos(f), s = Math.sin(f);
    pts[i][1] += Math.abs(s) * 13;   // tilt about the inside edge, so a banked bend never dips into the floor
    D.set([...pts[i], rf[0] * c - u0[0] * s, rf[1] * c - u0[1] * s, rf[2] * c - u0[2] * s, u0[0] * c + rf[0] * s, u0[1] * c + rf[1] * s, u0[2] * c + rf[2] * s, ...t], i * 12);
  }
  const P = { n, len: n, D, K: k, H2: h2, pts, branches: [], s: z => wrapN(-z, n) };
  P.at = (A, z) => { const s = wrapN(-z, n), i = Math.floor(s) % n, t = s - Math.floor(s); return A[i] + (A[(i + 1) % n] - A[i]) * t; };
  P.k = z => P.at(k, z); P.h2 = z => P.at(h2, z); P.grade = z => D[Math.floor(wrapN(-z, n)) % n * 12 + 10];
  /* Side routes: a second, narrower road that leaves one side and comes back. off = how far out, lift = how high */
  P.branches = (L.branches || []).map(b => {
    const w = b.w || 5, sg = b.side, ramp = b.ramp || 46;
    const c = s => { const a = Math.min(smooth(b.a, b.a + ramp, s), 1 - smooth(b.b - ramp, b.b, s)); return sg * lerp(6.4, b.off, a); };
    const h = s => { const a = Math.min(smooth(b.a + ramp * 0.62, b.a + ramp * 1.7, s), 1 - smooth(b.b - ramp * 1.7, b.b - ramp * 0.62, s)); return (b.lift || 0) * a; };
    return { ...b, w, sg, c, h, inside: s => s > b.a && s < b.b, joined: s => Math.abs(c(s)) - w < 10.4 };
  });
  // which way a side route turns away from the main road here, for someone at x on it
  P.sideTurn = (x, z) => { const s = P.s(z), b = P.branches.length && P.branchAt(s); if (!b) return 0; const f = clamp((b.sg * x - 9) / 3, 0, 1); return f && f * Math.atan((b.c(s + 1.5) - b.c(s - 1.5)) / 3 / clamp(1 - P.k(z) * x, 0.3, 2.2)); };
  P.branchAt = s => P.branches.find(b => b.inside(s));
  // which floor height applies this far from the middle
  P.lift = (x, z) => { if (Math.abs(x) < 10.5) return 0; const s = P.s(z), b = P.branchAt(s); return b && Math.sign(x) === b.sg ? b.h(s) : 0; };
  // how far left and right someone at x may go
  P.bounds = (x, z) => { const s = P.s(z), b = P.branchAt(s); if (!b) return [-10, 10]; const c = b.c(s), e = b.sg * lerp(10, b.sg * c + b.w, clamp((b.b - s) / 14, 0, 1)); if (b.joined(s)) return b.sg > 0 ? [-10, Math.max(10, e)] : [Math.min(-10, e), 10]; return b.sg * x > 10.2 ? [c - b.w + 0.2, c + b.w - 0.2] : [-10, 10]; };
  // distance from a world point to the nearest bit of road, and that road's height. Checked on a coarse grid for speed
  const cell = 16, grid = new Map(), key = (a, b) => a * 4096 + b, bp = [];
  for (let i = 0; i < n; i += 2) bp.push([pts[i][0], pts[i][2], pts[i][1], 0, i]);
  for (const b of P.branches) for (let s = b.a; s < b.b; s += 3) { frameAt(-s, P); const q = posAt(b.c(s), b.h(s)); bp.push([q[0], q[2], q[1], 6, -1]); }
  bp.forEach(q => { const a = Math.floor(q[0] / cell) + 2048, b = Math.floor(q[1] / cell) + 2048, kk = key(a, b); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(q); });
  // height of the (banked) road surface carried on sideways from point q to (x, z)
  const surf = (q, x, z) => { if (q[4] < 0) return q[2]; const a = q[4] * 12, rx = D[a + 3], ry = D[a + 4], rz = D[a + 5], h = Math.hypot(rx, rz), l = clamp(((x - q[0]) * rx + (z - q[1]) * rz) / h, -17, 17); return q[2] + l * ry / h; };
  P.near = (x, z, rad = 60) => {
    let d = 1e9, y = 0, lo = 1e9, i0 = 0; const m = Math.ceil(rad / cell), a = Math.floor(x / cell) + 2048, b = Math.floor(z / cell) + 2048;
    for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) { const g = grid.get(key(a + i, b + j)); if (g) for (const q of g) { const e = Math.hypot(q[0] - x, q[1] - z) + q[3]; if (e < d) { d = e; y = surf(q, x, z); i0 = q[4]; } if (e < 24) lo = Math.min(lo, surf(q, x, z)); } }
    return { d, y, lo: lo < 1e8 ? Math.min(lo, y) : y, i: i0 };
  };
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of bp) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } P.box = [x0, x1, z0, z1];
  return pathCache[L.id] = P;
}
// distance along the road between two spots, whichever lap they are on
const gapZ = (a, b) => { const d = a - b; if (!PATH) return d; const n = PATH.n; return wrapN(d + n / 2, n) - n / 2; };
function frameAt(z, P = PATH) {
  const s = wrapN(-z, P.n), i = Math.floor(s) % P.n, t = s - Math.floor(s), a = i * 12, b = (i + 1) % P.n * 12, D = P.D;
  for (let k = 0; k < 3; k++) { F.p[k] = D[a + k] + (D[b + k] - D[a + k]) * t; F.r[k] = D[a + 3 + k] + (D[b + 3 + k] - D[a + 3 + k]) * t; F.u[k] = D[a + 6 + k] + (D[b + 6 + k] - D[a + 6 + k]) * t; F.t[k] = D[a + 9 + k] + (D[b + 9 + k] - D[a + 9 + k]) * t; }
  return F;
}
// road space to world
function W(x, y, z, out) {
  if (!PATH) return out.set(x, y, z);
  if (PATH.branches.length) y += PATH.lift(x, z);
  return W0(x, y, z, out);
}
/* Beyond the road's edge the ground is level: the tilt of a banked bend stops there, so side routes don't dive into the floor */
function posAt(x, y) {
  const e = clamp(x, -13, 13), d = x - e, h = Math.hypot(F.r[0], F.r[2]);
  return [F.p[0] + F.r[0] * e + F.u[0] * y + F.r[0] / h * d, F.p[1] + F.r[1] * e + F.u[1] * y, F.p[2] + F.r[2] * e + F.u[2] * y + F.r[2] / h * d];
}
function W0(x, y, z, out) {   // the same without the side route's extra height
  frameAt(z); if (Math.abs(x) > 13) return out.set(...posAt(x, y));
  return out.set(F.p[0] + F.r[0] * x + F.u[0] * y, F.p[1] + F.r[1] * x + F.u[1] * y, F.p[2] + F.r[2] * x + F.u[2] * y);
}
const _fm = new THREE.Matrix4(), _fq = new THREE.Quaternion(), _fv = new THREE.Vector3();
function frameQuat(z, x = 0) {
  frameAt(z); const t = smooth(11, 15.5, Math.abs(x));
  if (t > 0) { const h = Math.hypot(F.r[0], F.r[2]); F.r[1] *= 1 - t; F.r[0] = lerp(F.r[0], F.r[0] / h, t); F.r[2] = lerp(F.r[2], F.r[2] / h, t); const r = F.r, q = F.t; F.u[0] = r[1] * q[2] - r[2] * q[1]; F.u[1] = r[2] * q[0] - r[0] * q[2]; F.u[2] = r[0] * q[1] - r[1] * q[0]; }
  _fm.set(F.r[0], F.u[0], -F.t[0], 0, F.r[1], F.u[1], -F.t[1], 0, F.r[2], F.u[2], -F.t[2], 0, 0, 0, 0, 1); return _fq.setFromRotationMatrix(_fm); }
// move an object that was positioned in road space into the world
function toWorld(o) { if (!PATH) return o; const { x, y, z } = o.position; o.quaternion.premultiply(frameQuat(z, x)); W(x, y, z, o.position); return o; }
// the same, but as one rigid piece hung on the road at zRef (used for the garage)
function rigid(o, zRef) { if (!PATH) return o; const { x, y, z } = o.position; o.quaternion.premultiply(frameQuat(zRef)); const d = z - zRef; o.position.set(F.p[0] + F.r[0] * x + F.u[0] * y - F.t[0] * d, F.p[1] + F.r[1] * x + F.u[1] * y - F.t[1] * d, F.p[2] + F.r[2] * x + F.u[2] * y - F.t[2] * d); return o; }
