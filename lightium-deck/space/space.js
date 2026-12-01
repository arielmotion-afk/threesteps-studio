// space.js · the deck's 3D language, as code.
// One palette, one set of easings, and every element of the dark world as a small factory:
//   const s = starfield(); scene.add(s.object); ... s.update(t)
// Elements and where they come from:
//   starfield ........ space with a few glinting cross-flare stars (ref 7)
//   fiber ............ a glass fiber with pulses of light running along it (ref 4)
//   glassSphere ...... a sphere on a thread with a real thin-film shell (The Art of Waiting)
//   streams .......... drifting blue particle streams (ref 6)
//   waferDies ........ dies that fly from chaos into a 200 mm wafer grid (ref 3)
//   streakPlane ...... a dark floor of faint lines with light streaks running on it (ref 5)
//   helix ............ the path: a helix that unspools into a straight timeline
//   glyphTunnel ...... the work as tiny type: a waveform that twists into a tunnel (refs 1 + 2)
//   filmMaterial ..... the spectral soap-film shader (the intro)
import * as THREE from 'three';

// ------------------------------------------------------------------ palette + motion rules
export const PALETTE = { ink: '#0A0D14', cream: '#F3EEE4', blue: '#DDE8F5', yellow: '#FFC93C', violet: '#6E4BFF', red: '#F2333C', stream: '#8FC7FF' };
// custom shaders write raw values, so colours go in exactly as authored
export const col = (hex) => new THREE.Color(hex);
export const EASE = {
  inOut: (u) => (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  out: (u) => 1 - Math.pow(1 - u, 3),
  in: (u) => u * u * u,
};
export const TIME = { transition: 1.3, build: .8, flight: 1.8 };   // seconds; keep flights under 2 s for screen shares
export const clamp01 = (v) => Math.min(1, Math.max(0, v));

// ------------------------------------------------------------------ stage
export async function createStage(canvas, { background = PALETTE.ink, fov = 40, bloom = { strength: .7, radius: .5, threshold: .2 } } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;   // keeps hues true (the film colours, the yellow)
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  const camera = new THREE.PerspectiveCamera(fov, 16 / 9, .01, 500);
  camera.position.set(0, 0, 10);
  let envMap = null;
  try {   // studio reflections for glass and metal
    const { RoomEnvironment } = await import('./RoomEnvironment.js');
    envMap = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
    scene.environment = envMap;
  } catch (e) { /* glass still renders, just flatter */ }
  // bloom: light that actually glows. RenderPass → UnrealBloom → OutputPass (tone mapping + sRGB, once)
  let composer = null, bloomPass = null;
  if (bloom) { try {
    const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([import('./postprocessing/EffectComposer.js'), import('./postprocessing/RenderPass.js'), import('./postprocessing/UnrealBloomPass.js'), import('./postprocessing/OutputPass.js')]);
    composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), bloom.strength, bloom.radius, bloom.threshold); composer.addPass(bloomPass); composer.addPass(new OutputPass());
  } catch (e) { composer = null; } }
  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); composer?.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();
  return { renderer, scene, camera, envMap, bloomPass, render: () => (composer ? composer.render() : renderer.render(scene, camera)), resize };
}

// ------------------------------------------------------------------ shared GLSL
const FILM_GLSL = /* glsl */`
  float g_(float x, float m, float s1, float s2){ float t = (x-m)/(x<m ? s1 : s2); return exp(-.5*t*t); }
  vec3 cmf(float l){ return vec3(1.056*g_(l,599.8,37.9,31.0) + .362*g_(l,442.0,16.0,26.7) - .065*g_(l,501.1,20.4,26.2),
                                 .821*g_(l,568.8,46.9,40.5) + .286*g_(l,530.9,16.3,31.1),
                                 1.217*g_(l,437.0,11.8,36.0) + .681*g_(l,459.0,26.0,13.8)); }
  // reflectance colour of a soap film d nm thick (Airy formula, 16 wavelengths, CIE fit → linear sRGB)
  vec3 thinFilm(float d, float cosT){ vec3 xyz = vec3(0.); float ys = 0.;
    for (int k = 0; k < 16; k++){ float l = 400. + 300.*float(k)/15.; float c = cos(12.566370*1.33*d*cosT/l); float r2 = .02;
      float R = 2.*r2*(1.-c)/(1. + r2*r2 - 2.*r2*c); vec3 m = cmf(l); xyz += R*m; ys += m.y; }
    xyz /= ys; return max(mat3(3.2406, -.9689, .0557, -1.5372, 1.8758, -.2040, -.4986, .0415, 1.0570) * xyz, 0.); }`;
const NOISE_GLSL = /* glsl */`
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
  float fbm2(vec2 p){ float s = 0., a = .5; for (int k = 0; k < 5; k++){ s += a*n2(p); p = p*2.03 + 17.; a *= .5; } return s; }
  float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm3(vec3 p){ float s = 0., a = .5; for (int k = 0; k < 4; k++){ s += a*n3(p); p = p*2.03 + 7.; a *= .5; } return s; }`;
// round soft point sprite, sized in world units
const POINT_VS = /* glsl */`
  attribute float aSize; attribute float aPhase; uniform float uTime, uPx, uSway; varying float vA;
  void main(){ vec3 p = position; p.x += sin(p.y * .04 + uTime * .25) * uSway; p.y += sin(p.x * .03 + uTime * .2) * uSway * .6;   // a slow current
    vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPx * 300. / max(.1, -mv.z); vA = .55 + .45 * sin(uTime * 1.3 + aPhase); }`;
const pxRatio = () => Math.min(devicePixelRatio || 1, 1.75);

// ------------------------------------------------------------------ starfield (ref 7)
export function starfield({ count = 3500, inner = 60, outer = 170, glints = 34, seed = 7 } = {}) {
  const rnd = seeded(seed), group = new THREE.Group();
  const make = (n, sizeA, sizeB) => { const pos = new Float32Array(n * 3), size = new Float32Array(n), ph = new Float32Array(n);
    for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = inner + rnd() * (outer - inner), q = Math.sqrt(1 - u * u);
      pos.set([Math.cos(a) * q * r, u * r, Math.sin(a) * q * r], i * 3); size[i] = sizeA + rnd() * sizeB; ph[i] = rnd() * 6.28; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1)); return g; };
  const uniforms = { uTime: { value: 0 }, uPx: { value: pxRatio() }, uSway: { value: 1.6 } };
  const dots = new THREE.Points(make(count, .12, .35), new THREE.ShaderMaterial({ uniforms, vertexShader: POINT_VS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float d = length(c); gl_FragColor = vec4(vec3(.92, .95, 1.), smoothstep(.5, .0, d) * vA * .9); }` }));
  const flares = new THREE.Points(make(glints, 1.1, 1.2), new THREE.ShaderMaterial({ uniforms, vertexShader: POINT_VS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    fragmentShader: `varying float vA; void main(){ vec2 c = (gl_PointCoord - .5) * 2.; float core = exp(-dot(c, c) * 60.);
      float cross = exp(-abs(c.x) * 4.) * exp(-abs(c.y) * 90.) + exp(-abs(c.y) * 3.) * exp(-abs(c.x) * 90.);
      gl_FragColor = vec4(vec3(.86, .92, 1.), (core + cross * .8) * vA); }` }));
  group.add(dots, flares);
  return { object: group, update: (t) => { uniforms.uTime.value = t; group.rotation.y = t * .004; } };
}

// ------------------------------------------------------------------ fiber with pulses (ref 4)
export function fiber({ points, color = PALETTE.yellow, radius = .02, pulses = 5, speed = .22, glow = 6 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))));
  const len = curve.getLength(), uniforms = { uTime: { value: 0 }, uOn: { value: 1 }, uReveal: { value: 1 }, uC: { value: col(color) }, uRep: { value: pulses }, uSpeed: { value: speed }, uLen: { value: len } };
  const frag = (core) => `uniform float uTime, uOn, uRep, uSpeed, uLen, uReveal; uniform vec3 uC; varying vec2 vUv;
    void main(){ float d = fract(vUv.x * uRep - uTime * uSpeed * uRep / max(.001, uLen) * 4.); float pulse = exp(-pow((d - .5) * uLen / uRep * 9., 2.));
      float a = ${core ? '.35 + 2.2 * pulse' : '(.06 + .5 * pulse) * (1. - abs(vUv.y - .5) * 2.)'}; gl_FragColor = vec4(uC * (${core ? '1. + pulse' : '1.'}), a * uOn * smoothstep(uReveal, uReveal - .015, vUv.x)); }`;
  const vs = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const segs = Math.max(64, Math.round(len * 24));
  const core = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius, 8), new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: frag(true), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const halo = new THREE.Mesh(new THREE.TubeGeometry(curve, segs, radius * glow, 8), new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader: frag(false), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const group = new THREE.Group(); group.add(halo, core);
  return { object: group, curve, uniforms, update: (t) => { uniforms.uTime.value = t; }, setOn: (v) => { uniforms.uOn.value = v; }, reveal: (v) => { uniforms.uReveal.value = v; } };
}

// ------------------------------------------------------------------ glass sphere on a thread (The Art of Waiting)
export function filmShellMaterial() {
  const uniforms = { uTime: { value: 0 } };
  return { uniforms, material: new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: `varying vec3 vN, vV, vO; void main(){ vO = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `precision highp float; varying vec3 vN, vV, vO; uniform float uTime; ${NOISE_GLSL} ${FILM_GLSL}
      void main(){ vec3 N = normalize(vN), V = normalize(vV); float cosI = abs(dot(N, V)), sinT = sqrt(1. - cosI*cosI) / 1.33, cosT = sqrt(1. - sinT*sinT); vec3 o = normalize(vO);
        float sw = fbm3(o*2.2 + vec3(0., uTime*.08, uTime*.05) + 1.6*vec3(fbm3(o*1.7 + uTime*.04), fbm3(o*1.7 - uTime*.05 + 3.), 0.));
        float d = mix(80., 950., smoothstep(.9, -.9, o.y)) * (.55 + .9*sw); vec3 c = thinFilm(d, cosT) * 7.; c = c/(1. + c);
        float fres = pow(1. - cosI, 2.2); vec3 L = normalize(vec3(-.5, .8, .6)); float spec = pow(max(dot(reflect(-L, N), V), 0.), 120.);
        gl_FragColor = vec4(c + spec, clamp(.12 + .85*fres + spec, 0., .95)); }` }) };
}
export function glassSphere({ radius = 1, thread = 8, magnify = false } = {}) {
  const group = new THREE.Group(), shell = filmShellMaterial();
  const glass = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 72), new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0, transmission: 1, thickness: magnify ? radius * 1.6 : radius * .3, ior: magnify ? 1.45 : 1.12, specularIntensity: .4, envMapIntensity: .3 }));
  const film = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.004, 96, 72), shell.material);
  group.add(glass, film);
  if (thread) { const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, radius, 0), new THREE.Vector3(0, radius + thread, 0)]);
    group.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#fff', transparent: true, opacity: .22 }))); }
  const base = Math.random() * 6.28;
  return { object: group, update: (t) => { shell.uniforms.uTime.value = t; group.rotation.z = Math.sin(t * .5 + base) * .02; } };
}

// ------------------------------------------------------------------ particle streams (ref 6)
export function streams({ count = 1400, box = [30, 18, 14], dir = [1, -.55, 0], speed = 1.4, color = PALETTE.stream, seed = 3 } = {}) {
  const rnd = seeded(seed), pos = new Float32Array(count * 3), size = new Float32Array(count), ph = new Float32Array(count);
  for (let i = 0; i < count; i++) { pos.set([(rnd() - .5) * box[0], (rnd() - .5) * box[1], (rnd() - .5) * box[2]], i * 3); size[i] = .09 + rnd() * rnd() * .45; ph[i] = rnd() * 6.28; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const d = new THREE.Vector3(...dir).normalize();
  const uniforms = { uTime: { value: 0 }, uPx: { value: pxRatio() }, uBox: { value: new THREE.Vector3(...box) }, uDir: { value: d }, uSpeed: { value: speed }, uC: { value: col(color) } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aSize; attribute float aPhase; uniform float uTime, uPx, uSpeed; uniform vec3 uBox, uDir; varying float vA;
      void main(){ vec3 p = mod(position + uDir * uTime * uSpeed * (.6 + .4 * fract(aPhase)) + uBox * .5, uBox) - uBox * .5; vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uPx * 300. / max(.1, -mv.z); vA = .6 + .4 * sin(uTime * 2. + aPhase); }`,
    fragmentShader: `uniform vec3 uC; varying float vA; void main(){ vec2 c = gl_PointCoord - .5; gl_FragColor = vec4(uC, smoothstep(.5, 0., length(c)) * vA); }` }));
  return { object: pts, update: (t) => { uniforms.uTime.value = t; } };
}

// ------------------------------------------------------------------ wafer dies: chaos → order (ref 3)
export function waferDies({ radius = 3.7, die = .34, gap = .05, scatter = 9, seed = 11 } = {}) {
  const rnd = seeded(seed), step = die + gap, cells = [];
  for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) { const x = i * step, y = j * step; if (Math.hypot(Math.abs(x) + die / 2, Math.abs(y) + die / 2) < radius - .08) cells.push([x, y]); }
  const n = cells.length, geo = new THREE.PlaneGeometry(die, die);
  const aGrid = new Float32Array(n * 3), aScat = new Float32Array(n * 3), aSeed = new Float32Array(n);
  cells.forEach(([x, y], k) => { aGrid.set([x, y, .02], k * 3); aScat.set([(rnd() - .5) * scatter * 2, (rnd() - .5) * scatter * 1.2, (rnd() - .5) * scatter], k * 3); aSeed[k] = rnd(); });
  const ig = new THREE.InstancedBufferGeometry().copy(geo); ig.instanceCount = n;
  ig.setAttribute('aGrid', new THREE.InstancedBufferAttribute(aGrid, 3)); ig.setAttribute('aScat', new THREE.InstancedBufferAttribute(aScat, 3)); ig.setAttribute('aSeed', new THREE.InstancedBufferAttribute(aSeed, 1));
  const uniforms = { uOrder: { value: 0 }, uTime: { value: 0 }, uV: { value: col(PALETTE.violet) }, uHi: { value: new THREE.Vector2(9, 9) } };
  const dies = new THREE.Mesh(ig, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aGrid, aScat; attribute float aSeed; uniform float uOrder, uTime; varying float vS; varying vec2 vUv; varying vec3 vG;
      float e(float u){ return u < .5 ? 4.*u*u*u : 1. - pow(-2.*u + 2., 3.) / 2.; }
      void main(){ float k = e(clamp(uOrder * 1.5 - aSeed * .5, 0., 1.)); vec3 c = mix(aScat, aGrid, k); float spin = (1. - k) * (aSeed * 6.28 + uTime);
        vec3 p = vec3(position.x * cos(spin) - position.y * sin(spin), position.x * sin(spin) + position.y * cos(spin), position.z); vS = aSeed; vUv = uv; vG = aGrid;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(c + p, 1.); }`,
    fragmentShader: `uniform vec3 uV; uniform vec2 uHi; uniform float uTime; varying float vS; varying vec2 vUv; varying vec3 vG;
      void main(){ vec2 e = min(vUv, 1. - vUv); float edge = smoothstep(.0, .06, min(e.x, e.y)); float hi = step(distance(vG.xy, uHi), .12);
        vec3 c = mix(vec3(.55, .52, 1.), uV, .5) * (.5 + .5 * vS); gl_FragColor = vec4(mix(c, vec3(1.), hi * .6), (.18 + .2 * vS + hi * .6) * edge + (1. - edge) * .45); }` }));
  // the wafer itself: iridescent metal disc with a notch and a violet rim
  const shape = new THREE.Shape(); shape.absarc(0, 0, radius, -Math.PI / 2 + .02, Math.PI * 1.5 - .02, false); shape.lineTo(0, -radius + .12);
  const disc = new THREE.Mesh(new THREE.ShapeGeometry(shape, 128), new THREE.MeshPhysicalMaterial({ color: '#1A1E2E', metalness: 1, roughness: .25, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [250, 650], transparent: true, opacity: 0 }));
  const rim = new THREE.Mesh(new THREE.RingGeometry(radius, radius + .04, 160), new THREE.MeshBasicMaterial({ color: col(PALETTE.violet), transparent: true, opacity: 0, toneMapped: false }));
  const group = new THREE.Group(); group.add(disc, rim, dies);
  return { object: group, cells, update: (t, order) => { uniforms.uOrder.value = order; uniforms.uTime.value = t; const w = clamp01((order - .55) / .45); disc.material.opacity = w; rim.material.opacity = w; },
    highlight: (x, y) => uniforms.uHi.value.set(x, y) };
}

// ------------------------------------------------------------------ light-streak floor (ref 5)
export function streakPlane({ size = 60, lines = 30, color = '#E8EEFF' } = {}) {
  const uniforms = { uTime: { value: 0 }, uLines: { value: lines }, uC: { value: col(color) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uTime, uLines; uniform vec3 uC; varying vec2 vUv;
      float h(float n){ return fract(sin(n * 91.7) * 43758.5); }
      void main(){ vec2 g = vUv * uLines; vec2 f = abs(fract(g) - .5); float line = max(smoothstep(.035, .0, f.x), smoothstep(.035, .0, f.y));
        float ix = floor(g.x), iy = floor(g.y);
        float sx = fract(vUv.y * 1.3 - uTime * (.08 + .1 * h(ix)) - h(ix + 3.)); float streakX = smoothstep(.035, .0, f.x) * smoothstep(.0, .12, sx) * step(sx, .14) * step(.62, h(ix + 9.));
        float sy = fract(vUv.x * 1.3 - uTime * (.07 + .1 * h(iy + 40.)) - h(iy + 7.)); float streakY = smoothstep(.035, .0, f.y) * smoothstep(.0, .12, sy) * step(sy, .14) * step(.7, h(iy + 21.));
        float fade = smoothstep(.5, .1, distance(vUv, vec2(.5))); gl_FragColor = vec4(uC, (line * .08 + (streakX + streakY) * 1.2) * fade); }` }));
  m.rotation.x = -Math.PI / 2;
  return { object: m, update: (t) => { uniforms.uTime.value = t; } };
}

// ------------------------------------------------------------------ the path: helix → spool
export function helix({ count = 900, length = 12, radius = 1.5, turns = 4.5, chapters = 5 } = {}) {
  const aU = new Float32Array(count), size = new Float32Array(count), ph = new Float32Array(count), pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { aU[i] = i / count; size[i] = .05 + ((i * 7) % 5) * .012; ph[i] = i * .37; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aU', new THREE.BufferAttribute(aU, 1)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const uniforms = { uTime: { value: 0 }, uSpool: { value: 0 }, uPx: { value: pxRatio() }, uL: { value: length }, uR: { value: radius }, uTurns: { value: turns }, uY: { value: col(PALETTE.yellow) }, uAlpha: { value: 1 } };
  const SHAPE = `vec3 shape(float u, out float k){ float a = u * uTurns * 6.2832 + uTime * .6; k = clamp((uSpool * 1.3 - u) * 3., 0., 1.);
    return vec3(-uL * .5 + u * uL, sin(a) * uR * (1. - k), cos(a) * uR * (1. - k)); }`;
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aU, aSize, aPhase; uniform float uTime, uSpool, uPx, uL, uR, uTurns; varying float vK, vA; ${SHAPE}
      void main(){ float k; vec3 p = shape(aU, k); vK = k; vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * (1. + k * .6) * uPx * 300. / max(.1, -mv.z); vA = .45 + .3 * sin(uTime + aPhase); }`,
    fragmentShader: `uniform vec3 uY; uniform float uAlpha; varying float vK, vA; void main(){ vec2 c = gl_PointCoord - .5; gl_FragColor = vec4(mix(vec3(.92, .95, 1.), uY, step(.97, vK)), smoothstep(.5, 0., length(c)) * (vA + vK * .5) * uAlpha); }` }));
  // chapter stars ride the same curve (evaluated in JS so labels can follow them)
  const stars = [], group = new THREE.Group(); group.add(pts);
  const starTex = glowTexture('#FFC93C');
  for (let c = 0; c < chapters; c++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: '#fff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(.75); group.add(s); stars.push(s); }
  const at = (u, t, spool) => { const a = u * turns * Math.PI * 2 + t * .6, k = clamp01((spool * 1.3 - u) * 3); return [new THREE.Vector3(-length / 2 + u * length, Math.sin(a) * radius * (1 - k), Math.cos(a) * radius * (1 - k)), k]; };
  return { object: group, stars, at, uniforms, fade: (a) => { uniforms.uAlpha.value = a; stars.forEach((s) => (s.material.opacity = a)); }, update: (t, spool) => { uniforms.uTime.value = t; uniforms.uSpool.value = spool; stars.forEach((s, c) => { const [p, k] = at((c + .5) / chapters, t, spool); s.position.copy(p); s.scale.setScalar(.4 + k * .22); }); } };
}

// ------------------------------------------------------------------ the work as tiny type: waveform → tunnel (refs 1 + 2)
export function glyphTunnel({ text = 'MAESTRO JAMBA ARDENT NOTCH YAAP WORDTUNE ELEMENTOR ISLAND LIGHTRICKS', cols = 70, rows = 27 } = {}) {
  const chars = [...new Set(text.replace(/\s/g, '').split(''))], grid = Math.ceil(Math.sqrt(chars.length)), cell = 64;
  const cv = document.createElement('canvas'); cv.width = cv.height = grid * cell; const cx = cv.getContext('2d');
  cx.fillStyle = '#fff'; cx.font = `700 ${cell * .72}px ui-monospace, Menlo, monospace`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  chars.forEach((c, i) => cx.fillText(c, (i % grid + .5) * cell, (Math.floor(i / grid) + .5) * cell));
  const atlas = new THREE.CanvasTexture(cv); atlas.minFilter = THREE.LinearMipMapLinearFilter;
  const n = cols * rows, sig = new Float32Array(n * 3), tun = new Float32Array(n * 3), gl = new Float32Array(n), al = new Float32Array(n), size = new Float32Array(n), ph = new Float32Array(n);
  const flat = text.replace(/\s/g, '');
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const k = i * rows + j, u = i / (cols - 1), amp = (Math.abs(Math.sin(u * Math.PI * 2.2)) * Math.sin(u * Math.PI) * 2.6 + .12) / (rows / 2);
    const x = -6.5 + u * 13, y = (j - rows / 2) * amp; sig.set([x, y, 0], k * 3);
    const ring = (k % 40) / 40, depth = Math.floor(k / 40), ang = ring * Math.PI * 2 + depth * .25, R = 1.2 + 4.2 * Math.pow(1 - depth / (n / 40), 1.4);
    tun.set([Math.cos(ang) * R * 1.4, Math.sin(ang) * R, -depth * .45], k * 3);
    gl[k] = chars.indexOf(flat[(i * 7 + j) % flat.length]); al[k] = .45 + .55 * (1 - Math.abs(j - rows / 2) / (rows / 2)); size[k] = .34; ph[k] = k * .13; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(sig, 3)); g.setAttribute('aTun', new THREE.BufferAttribute(tun, 3));
  g.setAttribute('aGlyph', new THREE.BufferAttribute(gl, 1)); g.setAttribute('aAlpha', new THREE.BufferAttribute(al, 1)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const uniforms = { uTime: { value: 0 }, uTwist: { value: 0 }, uPx: { value: pxRatio() }, uAtlas: { value: atlas }, uGrid: { value: grid } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 aTun; attribute float aGlyph, aAlpha, aSize, aPhase; uniform float uTime, uTwist, uPx; varying float vG, vA;
      void main(){ float e = uTwist < .5 ? 4.*uTwist*uTwist*uTwist : 1. - pow(-2.*uTwist + 2., 3.) / 2.; vec3 t = aTun; float r = uTime * .25; t.xy = mat2(cos(r), -sin(r), sin(r), cos(r)) * t.xy;
        vec3 p = mix(position, t, e); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uPx * 300. / max(.1, -mv.z);
        vG = aGlyph; vA = aAlpha * (.75 + .25 * sin(uTime * 2. + aPhase)); }`,
    fragmentShader: `uniform sampler2D uAtlas; uniform float uGrid; varying float vG, vA;
      void main(){ vec2 cell = vec2(mod(vG, uGrid), floor(vG / uGrid)); vec2 uv = (cell + vec2(gl_PointCoord.x, gl_PointCoord.y)) / uGrid; float a = texture2D(uAtlas, uv).a;
        gl_FragColor = vec4(vec3(.93, .95, 1.), a * vA); }` }));
  return { object: pts, update: (t, twist) => { uniforms.uTime.value = t; uniforms.uTwist.value = twist; } };
}

// ------------------------------------------------------------------ the soap film (the intro), as a material for any plane
export function filmMaterial() {
  const uniforms = { uTime: { value: 0 }, uCalm: { value: 0 }, uAsp: { value: 16 / 9 } };
  return { uniforms, material: new THREE.ShaderMaterial({ uniforms, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `precision highp float; varying vec2 vUv; uniform float uTime, uCalm, uAsp; ${NOISE_GLSL} ${FILM_GLSL}
      void main(){ vec2 p = vec2((vUv.x - .5) * uAsp, vUv.y - .5); float t = uTime;
        vec2 w = vec2(fbm2(p*1.3 + vec2(0., -t*.06)), fbm2(p*1.3 + vec2(5.2, 1.3) + t*.05)); float sw = fbm2(p*1.7 + 2.2*w + vec2(t*.03, -t*.08));
        float d = mix(mix(1100., 70., smoothstep(-.55, .55, p.y)) * (.45 + 1.1*sw), mix(1300., 120., smoothstep(-.6, .6, p.y)) + 25.*sin(p.x*3. + t*.3), uCalm);
        vec3 c = thinFilm(d, 1.) * 5.; c = c/(1. + c) * .55; gl_FragColor = vec4(c * smoothstep(1.25, .2, length(p * vec2(.8, 1.))), 1.); }` }) };
}

// ------------------------------------------------------------------ the hero: a ray of light
// A manta ray made of ~60k particles: broad wings flapping with a travelling wave, glowing leading edges,
// yellow speckles on its back, and a long tail that sheds a trail of light (the beam that threads the deck).
export function lightRay({ body = 56000, tail = 7000, span = 4.2, chord = 3.8, seed = 21 } = {}) {
  const rnd = seeded(seed), n = body + tail;
  const aA = new Float32Array(n), aB = new Float32Array(n), aR = new Float32Array(n), aR2 = new Float32Array(n), aKind = new Float32Array(n), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const isTail = i >= body;
    // body: a = span position (-1..1), b = chord position (0 nose/leading edge .. 1 trailing edge), denser near the edges
    if (!isTail) { const sgn = rnd() < .5 ? -1 : 1; aA[i] = sgn * Math.pow(rnd(), .85); aB[i] = Math.pow(rnd(), .9); }
    else { aA[i] = rnd(); aB[i] = rnd(); }
    aR[i] = rnd(); aR2[i] = rnd(); aKind[i] = isTail ? 1 : 0; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aA', new THREE.BufferAttribute(aA, 1)); g.setAttribute('aB', new THREE.BufferAttribute(aB, 1));
  g.setAttribute('aR', new THREE.BufferAttribute(aR, 1)); g.setAttribute('aR2', new THREE.BufferAttribute(aR2, 1)); g.setAttribute('aKind', new THREE.BufferAttribute(aKind, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);
  const uniforms = { uTime: { value: 0 }, uPx: { value: pxRatio() }, uSpan: { value: span }, uChord: { value: chord }, uY: { value: col(PALETTE.yellow) }, uB: { value: col('#5FB4FF') }, uFlap: { value: 1 }, uForm: { value: 1 } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute float aA, aB, aR, aR2, aKind; uniform float uTime, uPx, uSpan, uChord, uFlap, uForm; varying vec3 vC; varying float vAl; uniform vec3 uY, uB;
      void main(){
        vec3 p; float bright, size; float s = abs(aA);
        if (aKind < .5) {
          // planform: chord shrinks toward the wingtips, the leading edge sweeps back
          float ch = uChord * pow(1. - s, 1.25) + .05, lead = -.8 * pow(s, 1.15) * uChord;
          float x = lead - aB * ch + uChord * .45;
          float flap = sin(uTime * 1.35 - s * 2.3) * pow(s, 1.5) * 1.05 * uFlap;               // wings beat with a wave toward the tips
          float camber = (1. - s) * .22 * sin(aB * 3.1416) - aB * .08;                       // a slightly domed back
          p = vec3(aA * uSpan, flap + camber, x);                                           // span across x, nose toward +z
          p += (vec3(aR, aR2, fract(aR * 7.31)) - .5) * .05;                                  // a little depth, so it reads as a volume
          float lead_ = smoothstep(.09, .0, aB), trail = smoothstep(.9, 1., aB) * .5, tip = smoothstep(.85, 1., s);
          float speck = step(.993, aR), gold = step(.9975, aR);                                // speckles: mostly cool, a few yellow
          bright = .13 + .6 * lead_ + trail * .4 + tip * .3 + speck * 1.1; size = .02 + speck * .04 + lead_ * .01;
          vC = mix(uB, vec3(.85, .95, 1.), lead_ * .6 + speck * .6); vC = mix(vC, uY, gold);
        } else {
          // tail: a thin line behind the body that sheds glittering particles
          float u = aA, drift = fract(aR2 + uTime * .07);
          float x = uChord * .45 - uChord - u * 5.5 - drift * 1.4;
          float sway = sin(uTime * 1.35 - u * 3. - 2.3) * .25 * u;
          float spread = drift * drift * .9 + .015;
          p = vec3((aR - .5) * spread, sway + (aB - .5) * spread, x);
          bright = (.22 + .8 * step(.93, aR2)) * (1. - drift) * (1. - u * .5); size = .018 + step(.93, aR2) * .03;
          vC = mix(uB, uY, step(.85, aR));
        }
        float f = clamp(uForm * 1.6 - aR2 * .6, 0., 1.); f = f < .5 ? 4.*f*f*f : 1. - pow(-2.*f + 2., 3.) / 2.;   // form from one point, staggered
        vec3 seedP = (vec3(aR, aR2, fract(aR * 13.7)) - .5) * .25 * (1. - f);
        p = mix(seedP, p, f); bright *= mix(2.5, 1., f);
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = size * uPx * 300. / max(.1, -mv.z); vAl = bright * (.8 + .2 * sin(uTime * 3. + aR * 40.)) * smoothstep(0., .08, uForm);
      }`,
    fragmentShader: /* glsl */`varying vec3 vC; varying float vAl;
      void main(){ vec2 c = gl_PointCoord - .5; float d = length(c); gl_FragColor = vec4(vC, smoothstep(.5, .0, d) * vAl); }` }));
  const group = new THREE.Group(); group.add(pts);
  return { object: group, uniforms, update: (t) => { uniforms.uTime.value = t; } };
}

// ------------------------------------------------------------------ the underwater layer: space that moves like the deep sea
// coral: branching forms of light that breathe (a slow inhale/exhale), sway in a current and pulse at their tips
export function coral({ branches = 26, perBranch = 360, height = 3.2, spread = 1.6, tint = '#7FC8FF', tip = PALETTE.yellow, seed = 5 } = {}) {
  const rnd = seeded(seed), n = branches * perBranch, pos = new Float32Array(n * 3), aH = new Float32Array(n), aBr = new Float32Array(n), aR = new Float32Array(n);
  for (let b = 0; b < branches; b++) {
    // each branch: a soft curve from the base, leaning outward, with one or two bends
    const ang = rnd() * Math.PI * 2, lean = .25 + rnd() * .75, h = height * (.45 + rnd() * .55), bend = (rnd() - .5) * 1.2, ph = rnd();
    for (let i = 0; i < perBranch; i++) { const k = b * perBranch + i, u = i / (perBranch - 1);
      const r = spread * lean * Math.pow(u, 1.3) + Math.sin(u * 3.1 + bend * 3) * .18 * u, a = ang + bend * u;
      pos.set([Math.cos(a) * r + (rnd() - .5) * .04, u * h, Math.sin(a) * r + (rnd() - .5) * .04], k * 3); aH[k] = u; aBr[k] = ph; aR[k] = rnd(); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aH', new THREE.BufferAttribute(aH, 1)); g.setAttribute('aBr', new THREE.BufferAttribute(aBr, 1)); g.setAttribute('aR', new THREE.BufferAttribute(aR, 1));
  const uniforms = { uTime: { value: 0 }, uPx: { value: pxRatio() }, uBreath: { value: 1 }, uC: { value: col(tint) }, uTip: { value: col(tip) }, uH: { value: height } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`attribute float aH, aBr, aR; uniform float uTime, uPx, uBreath, uH; varying float vT, vA;
      void main(){ float br = .5 + .5 * sin(uTime * .55 + aBr * .6);                       // the breath: ~11 s in and out
        vec3 p = position; float h = aH;
        p.xz *= 1. + (br - .5) * .22 * uBreath * h;                                          // inhale: the branches open
        p.y *= 1. + (br - .5) * .06 * uBreath;
        p.x += sin(uTime * .45 + aBr * 6.28 + h * 1.6) * pow(h, 1.6) * .32;                  // the current
        p.z += cos(uTime * .38 + aBr * 6.28 + h * 1.3) * pow(h, 1.6) * .22;
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        float tip = smoothstep(.88, 1., h); vT = tip;
        gl_PointSize = (.03 + tip * .09 + step(.992, aR) * .05) * uPx * 300. / max(.1, -mv.z);
        vA = (.12 + .35 * h + tip * (.6 + .6 * br)) * (.8 + .2 * sin(uTime * 2. + aR * 30.)); }`,
    fragmentShader: /* glsl */`uniform vec3 uC, uTip; varying float vT, vA; void main(){ vec2 c = gl_PointCoord - .5; gl_FragColor = vec4(mix(uC, uTip, vT), smoothstep(.5, 0., length(c)) * vA); }` }));
  return { object: pts, uniforms, update: (t) => { uniforms.uTime.value = t; } };
}
// marine snow: slow, buoyant particles drifting up, wobbling as they go
export function marineSnow({ count = 1400, box = [34, 20, 20], rise = .12, seed = 9 } = {}) {
  const rnd = seeded(seed), pos = new Float32Array(count * 3), size = new Float32Array(count), ph = new Float32Array(count);
  for (let i = 0; i < count; i++) { pos.set([(rnd() - .5) * box[0], (rnd() - .5) * box[1], (rnd() - .5) * box[2]], i * 3); size[i] = .035 + rnd() * rnd() * .12; ph[i] = rnd() * 6.28; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1));
  const uniforms = { uTime: { value: 0 }, uPx: { value: pxRatio() }, uBox: { value: new THREE.Vector3(...box) }, uRise: { value: rise } };
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float aSize, aPhase; uniform float uTime, uPx, uRise; uniform vec3 uBox; varying float vA;
      void main(){ vec3 p = position; p.y += uTime * uRise * (.5 + fract(aPhase)); p.x += sin(uTime * .5 + aPhase * 3.) * .35; p.z += cos(uTime * .4 + aPhase * 2.) * .25;
        p = mod(p + uBox * .5, uBox) - uBox * .5; vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPx * 300. / max(.1, -mv.z); vA = .35 + .25 * sin(uTime + aPhase); }`,
    fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord - .5; gl_FragColor = vec4(vec3(.8, .9, 1.), smoothstep(.5, 0., length(c)) * vA); }` }));
  return { object: pts, update: (t) => { uniforms.uTime.value = t; } };
}

// ------------------------------------------------------------------ helpers
export function glowTexture(hex = '#ffffff') {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.12, hex); g.addColorStop(.4, hex + '55'); g.addColorStop(1, hex + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function seeded(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
