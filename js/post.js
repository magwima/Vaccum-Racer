/* =====================================================================
   THE FINISHED PICTURE: smooth edges, glow, speed blur and a colour finish for each track.
   The scene is drawn into a buffer first (with the same colour settings as the screen, so no material ever needs
   rebuilding when this is switched on or off), then finished here. Weak devices skip it and draw straight to the screen.
   ===================================================================== */
const POST = { ok: renderer.capabilities.isWebGL2, on: false, w: 0, h: 0, rt: null, glow: [], blur: 0 };
/* Colour finish per track: g glow, s saturation, c contrast, lo and hi tint the shadows and the lights */
const GRADE = {
  1: { g: 0.5, s: 1.06, c: 0.2, lo: '#6a3a6a', hi: '#fff0d0' }, 2: { g: 0.5, s: 1.06, c: 0.2, lo: '#5a3a70', hi: '#ffe8d0' },
  3: { g: 0.95, s: 1.1, c: 0.22, lo: '#2a2a80', hi: '#ffe6ff' }, 4: { g: 0.35, s: 1.06, c: 0.2, lo: '#3a5080', hi: '#fff6e6' },
  5: { g: 0.35, s: 1.08, c: 0.22, lo: '#5a4060', hi: '#fff4dc' }, 6: { g: 0.35, s: 1.06, c: 0.2, lo: '#4a4a80', hi: '#fff6e6' },
  7: { g: 0.6, s: 1.08, c: 0.22, lo: '#4a2a70', hi: '#ffe6c8' }, 8: { g: 1, s: 1.1, c: 0.2, lo: '#2a2a90', hi: '#f0e8ff' },
  9: { g: 0.35, s: 1.08, c: 0.22, lo: '#30506a', hi: '#fff8dc' }, 10: { g: 0.55, s: 1.08, c: 0.24, lo: '#3a4070', hi: '#fff0d8' }
};
const _ps = new THREE.Scene(), _pc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), _pq = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.Mesh(g); m.frustumCulled = false; _ps.add(m); return m; })();
const pass = (u, frag) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])),
  vertexShader: 'varying vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 v; ' + frag });
// what glows: bright and colourful things (neon, flames, lamps) far more than plain white ones (tiles, snow, paint)
const pBright = pass({ t: null, px: new THREE.Vector2() }, `uniform sampler2D t; uniform vec2 px;
  vec3 b(vec2 o) { vec3 c = texture2D(t, v + o * px).rgb; float m = max(c.r, max(c.g, c.b)), n = min(c.r, min(c.g, c.b)), s = (m - n) / max(m, 0.001); return c * smoothstep(0.78, 1.0, m) * mix(0.12, 1.0, smoothstep(0.2, 0.75, s)); }
  void main() { gl_FragColor = vec4((b(vec2(-1.0)) + b(vec2(1.0, -1.0)) + b(vec2(-1.0, 1.0)) + b(vec2(1.0))) * 0.25, 1.0); }`);
const pBlur = pass({ t: null, d: new THREE.Vector2() }, `uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, v).rgb * 0.227; c += (texture2D(t, v + d * 1.385).rgb + texture2D(t, v - d * 1.385).rgb) * 0.3162; c += (texture2D(t, v + d * 3.231).rgb + texture2D(t, v - d * 3.231).rgb) * 0.0703; gl_FragColor = vec4(c, 1.0); }`);
const pFinal = pass({ t: null, g0: null, g1: null, g2: null, glow: 0, speed: 0, sat: 1, con: 0, lo: new THREE.Color(), hi: new THREE.Color(), asp: 1, seed: 0 }, `uniform sampler2D t, g0, g1, g2; uniform float glow, speed, sat, con, asp, seed; uniform vec3 lo, hi;
  void main() {
    vec2 q = v - vec2(0.5, 0.46); vec3 c;
    float edge = smoothstep(0.2, 0.75, length(q * vec2(min(asp, 1.8) * 0.72, 1.0))), rim = smoothstep(0.42, 0.95, length(q * vec2(min(asp, 1.8) * 0.72, 1.0)));
    if (speed * rim > 0.02) { vec2 s = q * speed * rim * -0.0085; float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); c = vec3(0.0); for (int i = 0; i < 7; i++) c += texture2D(t, v + s * (float(i) + j)).rgb; c /= 7.0; } else c = texture2D(t, v).rgb;
    if (glow > 0.0) { vec3 b = (texture2D(g0, v).rgb * 0.5 + texture2D(g1, v).rgb * 0.7 + texture2D(g2, v).rgb * 0.8) * glow; c = 1.0 - (1.0 - c) * (1.0 - min(b, 1.0)); }
    c = mix(c, c * c * (3.0 - 2.0 * c), con);
    float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, sat);
    c += (lo - 0.35) * 0.09 * (1.0 - smoothstep(0.0, 0.5, l)); c *= mix(vec3(1.0), hi, 0.35 * smoothstep(0.45, 1.0, l));
    c *= 1.0 - 0.15 * edge * edge;
    c += (fract(sin(dot(gl_FragCoord.xy + seed, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;   // stops bands in dark skies
    gl_FragColor = vec4(c, 1.0); }`);
function postSize() {
  renderer.getDrawingBufferSize(_v2); const w = _v2.x, h = _v2.y; if (POST.rt && POST.w === w && POST.h === h) return; dropPost(); POST.w = w; POST.h = h;
  const o = { format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
  POST.rt = new THREE.WebGLMultisampleRenderTarget(w, h, { ...o, stencilBuffer: false, encoding: THREE.sRGBEncoding }); POST.rt.samples = 4;
  POST.glow = [4, 8, 16].map(k => [0, 1].map(() => new THREE.WebGLRenderTarget(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)), { ...o, depthBuffer: false })));
}
const _v2 = new THREE.Vector2();
function dropPost() { if (POST.rt) POST.rt.dispose(); POST.glow.forEach(p => p.forEach(q => q.dispose())); POST.rt = null; POST.glow = []; POST.w = 0; }
function runPass(m, to) { _pq.material = m; renderer.setRenderTarget(to); renderer.render(_ps, _pc); }
/* Draws one frame. Everything on screen goes through here */
function renderFrame() {
  if (!POST.on || !POST.ok) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
  postSize(); const auto = renderer.shadowMap.autoUpdate;
  renderer.setRenderTarget(POST.rt); renderer.render(scene, camera); renderer.shadowMap.autoUpdate = false;
  const G = GRADE[L.id] || GRADE[1], U = pFinal.uniforms, bloom = tier === 2;
  if (bloom) {
    let from = POST.rt.texture, fw = POST.w, fh = POST.h;
    POST.glow.forEach(([a, b], i) => {
      if (i === 0) { pBright.uniforms.t.value = from; pBright.uniforms.px.value.set(1 / fw, 1 / fh); runPass(pBright, a); }
      const src = i ? POST.glow[i - 1][0] : a; pBlur.uniforms.t.value = src.texture; pBlur.uniforms.d.value.set(1 / src.width, 0); runPass(pBlur, b);
      pBlur.uniforms.t.value = b.texture; pBlur.uniforms.d.value.set(0, 1 / b.height); runPass(pBlur, a);
    });
    U.g0.value = POST.glow[0][0].texture; U.g1.value = POST.glow[1][0].texture; U.g2.value = POST.glow[2][0].texture;
  }
  const fast = player && state === 'racing' && !calm() ? Math.max(player.boosting ? 0.75 : 0, player.turbo > 0 ? 1 : 0, clamp((player.fwd - 46) / 30, 0, 0.4)) : 0; POST.blur += (fast - POST.blur) * 0.12;
  U.t.value = POST.rt.texture; U.glow.value = bloom ? G.g : 0; U.speed.value = POST.blur < 0.02 ? 0 : POST.blur; U.sat.value = G.s; U.con.value = G.c; U.lo.value.set(G.lo); U.hi.value.set(G.hi); U.asp.value = POST.w / POST.h; U.seed.value = Math.random() * 97;
  runPass(pFinal, null); renderer.shadowMap.autoUpdate = auto;
}
