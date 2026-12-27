/* =====================================================================
   GETTING A TRACK READY behind a card, so nothing is left to build or upload once the race is on.
   Materials are built once and kept: a graphics card can take a tenth of a second for each, and there are dozens.
   ===================================================================== */
let loading = null;   // { t: frames so far, job: the work, minT: seconds the card stays up }
const CARD_TIPS = ['Hold the vacuum near balls to charge your boost', 'Drift through a bend, then let go for a boost', 'Tuck in behind a rival to get pulled along', 'Boost into a rival to make them drop their balls', 'Save your points: some cars have to be unlocked', 'Green signs point the way to a shortcut', 'A shield blocks one hit, so keep it for the last lap', 'The further behind you are, the better the power-ups'];
function openCurtain() {
  const T = LEVELS[levelIndex], C = $('curtain'); C.style.setProperty('--pic', `url(img/track-${T.id}.jpg)`);
  $('curTop').textContent = cup ? CUPS[cup.i].name + ' · race ' + (cup.n + 1) + ' of ' + CUPS[cup.i].ids.length : T.path ? (T.laps || 3) + ' laps' : (T.length / 1000).toFixed(1) + ' km rally';
  $('curName').textContent = T.name; $('curTip').textContent = CARD_TIPS[Math.floor(Math.random() * CARD_TIPS.length)]; $('curBar').style.transform = 'scaleX(.04)';
  if (document.activeElement) document.activeElement.blur();
  C.classList.remove('out'); C.hidden = false; loading = { n: 0, t0: performance.now(), job: null };
}
// nothing behind the card can be pressed by accident
for (const t of ['keydown', 'click']) window.addEventListener(t, e => { if (loading && (t === 'click' || /^(Enter|Space|Tab)$/.test(e.code))) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
/* One slice of the work each frame, so the page stays alive */
function runLoading() {
  const Q = loading; if (Q.n++ < 3) return;   // let the card appear first
  if (!Q.job) { beginRace(); Q.job = warmUp(); return; }
  const t = Date.now(); let s; do s = Q.job.next(); while (!s.done && Date.now() - t < 22);
  if (!s.done) { $('curBar').style.transform = `scaleX(${0.1 + 0.9 * s.value})`; return; }
  $('curBar').style.transform = 'scaleX(1)'; if (performance.now() - Q.t0 < 900) { Q.job = (function* () {})(); return; }
  loading = null; const C = $('curtain'); C.classList.add('out'); setTimeout(() => { if (!loading) C.hidden = true; }, 380); tone(440, 0.15, 'square', 0.12);
}
/* Keeps every material program the graphics card has built, even when the track that used it is gone */
let pinned = 0;
function pinPrograms() { const P = renderer.info.programs; if (P.length === pinned) return; for (const p of P) if (!p.kept) { p.kept = true; p.usedTimes++; } pinned = P.length; }

/* Things that only turn up later in a race: missiles, traps, soap, rings, shields */
let spare = null;
const tiny = new THREE.WebGLRenderTarget(32, 18, { format: THREE.RGBAFormat, encoding: THREE.sRGBEncoding, generateMipmaps: false });
function spares() {
  if (spare) return spare; spare = new THREE.Group(); spare.visible = false; scene.add(spare); const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; spare.add(o); };
  for (const k of ['missile', 'bomb', 'trap']) add(itemGeo(k), itemMat); add(soapGeo, soapMat); add(bubbleGeo, bubbleMat);
  add(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); return spare;
}
function* warmUp() {
  spares(); updateCamera(0, true); scene.updateMatrixWorld(true);
  const meshes = [], maps = new Set(boardMaps()); scene.traverse(o => { if (o.material && (o.isMesh || o.isPoints || o.isSprite)) meshes.push(o); });
  for (const o of meshes) for (const m of [].concat(o.material)) for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap']) if (m[k] && m[k].image) maps.add(m[k]);
  const total = maps.size + meshes.length * 2; let n = 0;
  // 1. pictures
  for (const t of maps) { renderer.initTexture(t); yield ++n / total; }
  // 2. materials, a few objects at a time, with this track's real lights and fog
  const part = Object.create(scene); let list = []; part.traverse = f => list.forEach(f);
  for (let i = 0; i < meshes.length; i += 4) { list = meshes.slice(i, i + 4); renderer.compile(part, camera); yield (n += list.length) / total; }
  // 3. shapes: draw every object once, hidden behind the card, so its data is on the graphics card
  const seen = []; scene.traverse(o => { seen.push([o, o.visible, o.layers.mask, o.frustumCulled]); if (o.isLight || o === scene) return; o.visible = true; o.frustumCulled = false; if (o.material) o.layers.mask = 0; });
  try {
    for (let i = 0; i < meshes.length; i += 30) { const some = meshes.slice(i, i + 30); some.forEach(o => o.layers.mask = 1); renderer.setRenderTarget(tiny); renderer.render(scene, camera); renderer.setRenderTarget(null); some.forEach(o => o.layers.mask = 0); yield Math.min(0.98, (n += some.length) / total); }
  } finally { for (const [o, v, l, f] of seen) { o.visible = v; o.layers.mask = l; o.frustumCulled = f; } }
  pinPrograms(); updateCamera(0, true); renderFrame();
  const gl = renderer.getContext(), px = new Uint8Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);   // wait until the graphics card has really finished
  yield 1;
}
