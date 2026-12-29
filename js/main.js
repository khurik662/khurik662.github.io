import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { PROFILE, PROJECTS, I18N, TECH } from './content.js';
import { Mannequin } from './character.js';
import { UI } from './ui.js';

// ── Utilities ─────────────────────────────────────────────
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
const isNarrow = () => innerWidth < 860;
const isCompact = () => isNarrow() || innerHeight <= 560; // phones, upright or on their side
const baseFov = () => (isNarrow() ? 62 : 48);
const QS = new URLSearchParams(location.search);
const HIGH = QS.has('low') ? false : QS.has('high') || (!IS_TOUCH && !/Mobi|Android/i.test(navigator.userAgent));
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ── Language ──────────────────────────────────────────────
let lang = (() => {
  try { const s = localStorage.getItem('lang'); if (s) return s; } catch (e) { /* ignore */ }
  return (navigator.language || 'en').toLowerCase().startsWith('ru') ? 'ru' : 'en';
})();

// ── WebGL check ───────────────────────────────────────────
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

const ui = new UI({ PROFILE, PROJECTS, I18N, TECH, getLang: () => lang });

if (!webglOK()) {
  ui.showFallback();
} else {
  start();
}

function start() {
  // ── Renderer ────────────────────────────────────────────
  const canvas = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !HIGH, powerPreference: 'high-performance' });
  const PR = Math.min(devicePixelRatio, HIGH ? 1.75 : 1.5);
  renderer.setPixelRatio(PR);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const BG = new THREE.Color('#07070a');
  scene.background = BG;
  scene.fog = new THREE.Fog(BG, 14, 46);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.18;

  const camera = new THREE.PerspectiveCamera(baseFov(), innerWidth / innerHeight, 0.1, 120);
  camera.position.set(0, 1.6, -4);

  // Post-processing (desktop only)
  let composer = null;
  let bloom = null;
  if (HIGH) {
    const rt = new THREE.WebGLRenderTarget(innerWidth * PR, innerHeight * PR, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, rt);
    composer.setPixelRatio(PR);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.42, 0.5, 0.92);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  // ── Loading ─────────────────────────────────────────────
  const manager = new THREE.LoadingManager();
  const texLoader = new THREE.TextureLoader(manager);
  const imgLoader = new THREE.ImageLoader(manager);
  let loadedFrac = 0;
  manager.onProgress = (_, done, total) => { loadedFrac = done / total; };
  const loadTex = (url) => {
    const t = texLoader.load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  };

  // ── Gallery layout ──────────────────────────────────────
  const HALF_W = 5;
  const HEIGHT = 6;
  const EX_Z = PROJECTS.map((_, i) => -14 - i * 16);
  const FINAL_Z = EX_Z[EX_Z.length - 1] - 15;
  const END_Z = FINAL_Z - 8;
  const START_Z = 7;
  const LEN = START_Z - END_Z;
  const MID_Z = (START_Z + END_Z) / 2;

  // Materials
  const wallMat = new THREE.MeshStandardMaterial({ color: '#17161a', roughness: 0.92, metalness: 0 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#0e0e11', roughness: 0.5, metalness: 0.6 });
  const warmGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffe2b0').multiplyScalar(2.4), toneMapped: false });
  const accentGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#5cf2ff').multiplyScalar(1.6), toneMapped: false });

  // Floor: real-time reflection under a dark glossy overlay
  if (HIGH) {
    const mirror = new Reflector(new THREE.PlaneGeometry(HALF_W * 2, LEN), {
      clipBias: 0.003, textureWidth: innerWidth * 0.5, textureHeight: innerHeight * 0.5, color: 0x8a8a8a,
    });
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.set(0, -0.002, MID_Z);
    scene.add(mirror);
  }
  const floorTex = makeFloorTexture();
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(HALF_W * 2 / 2.5, LEN / 2.5);
  floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(HALF_W * 2, LEN),
    new THREE.MeshStandardMaterial({
      color: HIGH ? '#5a5a60' : '#34343a', map: floorTex, roughness: 0.32, metalness: 0.15,
      transparent: HIGH, opacity: HIGH ? 0.86 : 1,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, MID_Z);
  floor.receiveShadow = true;
  scene.add(floor);

  // Walls & ceiling
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(LEN, HEIGHT), wallMat);
    wall.position.set(s * HALF_W, HEIGHT / 2, MID_Z);
    wall.rotation.y = -s * Math.PI / 2;
    wall.receiveShadow = true;
    scene.add(wall);
    // skirting LED
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, LEN), accentGlow);
    led.position.set(s * (HALF_W - 0.03), 0.06, MID_Z);
    scene.add(led);
    // upper cornice
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, LEN), trimMat);
    cornice.position.set(s * (HALF_W - 0.06), HEIGHT - 0.6, MID_Z);
    scene.add(cornice);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, LEN), new THREE.MeshStandardMaterial({ color: '#0b0b0d', roughness: 1 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, HEIGHT, MID_Z);
  scene.add(ceil);

  // Pilasters & ceiling light bars, every 8m, halfway between exhibits so they never cover a frame
  const pilGeo = new THREE.BoxGeometry(0.35, HEIGHT, 0.6);
  const barGeo = new THREE.BoxGeometry(HALF_W * 2 - 0.6, 0.04, 0.12);
  for (let z = START_Z - 1; z > END_Z + 2; z -= 8) {
    for (const s of [-1, 1]) {
      const p = new THREE.Mesh(pilGeo, trimMat);
      p.position.set(s * (HALF_W - 0.17), HEIGHT / 2, z);
      p.receiveShadow = true;
      scene.add(p);
    }
    const bar = new THREE.Mesh(barGeo, warmGlow);
    bar.position.set(0, HEIGHT - 0.03, z);
    scene.add(bar);
  }

  // End walls
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, HEIGHT), wallMat);
  backWall.position.set(0, HEIGHT / 2, START_Z);
  backWall.rotation.y = Math.PI;
  scene.add(backWall);
  const endWall = new THREE.Mesh(new THREE.PlaneGeometry(HALF_W * 2, HEIGHT), wallMat);
  endWall.position.set(0, HEIGHT / 2, END_Z);
  scene.add(endWall);

  // Lights
  scene.add(new THREE.HemisphereLight('#6b6f86', '#0a0a0a', 0.55));

  // Signs (canvas neon) — redrawn on language change
  const entranceSign = makeSign(2048, 512);
  entranceSign.mesh.position.set(0, 3.55, START_Z - 0.02);
  entranceSign.mesh.rotation.y = Math.PI;
  entranceSign.mesh.scale.setScalar(7.2);
  scene.add(entranceSign.mesh);
  const entranceSpot = new THREE.SpotLight('#ffdcae', 70, 14, 0.7, 0.8, 1.6);
  entranceSpot.position.set(0, 5.6, START_Z - 4);
  entranceSpot.target.position.set(0, 2.2, START_Z);
  scene.add(entranceSpot, entranceSpot.target);

  const endSign = makeSign(2048, 512);
  endSign.mesh.position.set(0, 3.7, END_Z + 0.02);
  endSign.mesh.scale.setScalar(7.6);
  scene.add(endSign.mesh);
  const endSpot = new THREE.SpotLight('#ffdcae', 90, 16, 0.75, 0.8, 1.6);
  endSpot.position.set(0, 5.7, END_Z + 6);
  endSpot.target.position.set(0, 1.5, END_Z);
  scene.add(endSpot, endSpot.target);

  // Follow spot — the stage light that tracks the guide
  const follow = new THREE.SpotLight('#fff1dc', 55, 12, 0.32, 0.65, 1.2);
  follow.castShadow = true;
  follow.shadow.mapSize.set(HIGH ? 1024 : 512, HIGH ? 1024 : 512);
  follow.shadow.bias = -0.0004;
  follow.shadow.radius = 4;
  follow.shadow.camera.near = 1;
  follow.shadow.camera.far = 12;
  scene.add(follow, follow.target);

  // ── Frames ──────────────────────────────────────────────
  const imageVert = /* glsl */`
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const imageFrag = /* glsl */`
    uniform sampler2D uA; uniform sampler2D uB;
    uniform float uMix, uTime, uHover, uReveal, uScan;
    uniform vec2 uMouse; uniform vec3 uAccent;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
    float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++){ v += a*noise(p); p *= 2.03; a *= 0.5; } return v; }
    void main(){
      vec2 uv = vUv;
      vec2 d = uv - uMouse; d.x *= 1.78;
      float dist = length(d);
      float ripple = sin(dist * 42.0 - uTime * 7.0) * 0.0045 * uHover * (1.0 - smoothstep(0.0, 0.4, dist));
      uv += normalize(d + 1e-5) * ripple;
      uv = (uv - 0.5) * (1.0 - 0.035 * uHover) + 0.5 + (uMouse - 0.5) * 0.02 * uHover;

      float n = fbm(vUv * vec2(5.0, 3.0) + 7.3);
      float shift = 0.004 * uHover;
      vec3 a = vec3(texture2D(uA, uv + vec2(shift, 0)).r, texture2D(uA, uv).g, texture2D(uA, uv - vec2(shift, 0)).b);
      vec3 b = texture2D(uB, uv).rgb;
      float t = mix(0.15, 0.85, uMix);
      float showB = 1.0 - smoothstep(t - 0.025, t + 0.025, n);
      vec3 col = mix(a, b, showB);
      float edge = (1.0 - smoothstep(0.0, 0.012, abs(n - t))) * step(0.001, uMix) * step(uMix, 0.999);
      col += uAccent * edge * 0.9;

      // EmoDet scanner
      float line = fract(uTime * 0.22);
      float band = 1.0 - smoothstep(0.0, 0.035, abs(vUv.y - line));
      float trail = (1.0 - smoothstep(0.0, 0.25, line - vUv.y)) * step(vUv.y, line);
      float grid = step(0.94, fract(vUv.x * 48.0)) + step(0.92, fract(vUv.y * 27.0));
      col += uAccent * uScan * (band * 0.55 + trail * grid * 0.12);

      // reveal
      float r = mix(0.15, 0.85, uReveal);
      float shown = 1.0 - smoothstep(r - 0.02, r + 0.02, n);
      float rEdge = (1.0 - smoothstep(0.0, 0.015, abs(n - r))) * step(0.001, uReveal) * step(uReveal, 0.999);
      vec3 veil = vec3(0.02) + vec3(0.015) * fbm(vUv * 14.0 + uTime * 0.05);
      col = mix(veil, col, shown) + uAccent * rEdge * 2.0;

      // soft vignette + hover lift
      vec2 q = vUv - 0.5;
      col *= 1.0 - dot(q, q) * 0.45;
      col *= 0.84 + 0.12 * uHover;
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`;

  const coneMat = (color, intensity) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    uniforms: { uColor: { value: new THREE.Color(color) }, uI: { value: intensity } },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uI; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        vec3 n = vN / max(length(vN), 1e-4);
        vec3 v = vV / max(length(vV), 1e-4);
        float f = pow(clamp(abs(dot(n, v)), 0.0, 1.0) + 1e-5, 2.2);
        float a = f * (0.15 + 0.85 * pow(clamp(vUv.y, 0.0, 1.0) + 1e-5, 1.4)) * uI;
        a = clamp(a, 0.0, 2.0);
        if (a != a) a = 0.0;
        gl_FragColor = vec4(uColor * a, 1.0); }`,
  });
  const makeCone = (from, to, radius, color, intensity) => {
    const h = from.distanceTo(to);
    const g = new THREE.ConeGeometry(radius, h, 40, 1, true);
    g.translate(0, -h / 2, 0);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, coneMat(color, intensity));
    m.position.copy(from);
    m.lookAt(to);
    m.renderOrder = 2;
    return m;
  };

  const frameMat = new THREE.MeshStandardMaterial({ color: '#141417', roughness: 0.28, metalness: 0.9 });
  const lipMat = new THREE.MeshStandardMaterial({ color: '#d9b46a', roughness: 0.25, metalness: 1 });
  const matteMat = new THREE.MeshStandardMaterial({ color: '#b9b4aa', roughness: 0.95 });

  const exhibits = PROJECTS.map((p, i) => {
    const side = p.side;
    const z = EX_Z[i];
    const IW = 3.7, IH = IW * 9 / 16;
    const M = 0.22, B = 0.13, DEPTH = 0.1;

    const group = new THREE.Group();
    group.position.set(side * (HALF_W - 0.02), 2.45, z);
    group.rotation.y = -side * Math.PI / 2;
    scene.add(group);
    const tilt = new THREE.Group();
    tilt.position.z = DEPTH;
    group.add(tilt);

    // frame bars
    const OW = IW + 2 * M, OH = IH + 2 * M;
    const bars = [
      [OW + 2 * B, B, 0, OH / 2 + B / 2], [OW + 2 * B, B, 0, -OH / 2 - B / 2],
      [B, OH, -OW / 2 - B / 2, 0], [B, OH, OW / 2 + B / 2, 0],
    ];
    for (const [w, h, x, y] of bars) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, DEPTH * 1.6), frameMat);
      bar.position.set(x, y, 0);
      bar.castShadow = true;
      tilt.add(bar);
    }
    // gold lip
    const lipGeo = (w, h) => new THREE.BoxGeometry(w, h, DEPTH * 1.7);
    const lw = 0.018;
    [[OW, lw, 0, OH / 2 - lw / 2], [OW, lw, 0, -OH / 2 + lw / 2], [lw, OH, -OW / 2 + lw / 2, 0], [lw, OH, OW / 2 - lw / 2, 0]]
      .forEach(([w, h, x, y]) => { const m = new THREE.Mesh(lipGeo(w, h), lipMat); m.position.set(x, y, 0); tilt.add(m); });
    const matte = new THREE.Mesh(new THREE.PlaneGeometry(OW, OH), matteMat);
    matte.position.z = -0.01;
    tilt.add(matte);

    // image
    const texA = p.id === 'cars' ? composeCarsTexture(p.images[0]) : loadTex(p.images[0]);
    const many = p.effect === 'slideshow' && p.images.length > 1;
    const slides = [texA]; // the other slides load when the guide comes near
    const uniforms = {
      uA: { value: texA }, uB: { value: texA }, uMix: { value: 0 }, uTime: { value: 0 },
      uHover: { value: 0 }, uReveal: { value: 0 }, uScan: { value: p.effect === 'scan' ? 1 : 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) }, uAccent: { value: new THREE.Color(p.accent) },
    };
    const image = new THREE.Mesh(
      new THREE.PlaneGeometry(IW, IH),
      new THREE.ShaderMaterial({ uniforms, vertexShader: imageVert, fragmentShader: imageFrag, toneMapped: false }),
    );
    image.position.z = 0.004;
    image.userData.exhibit = i;
    tilt.add(image);

    // plaque
    const plaque = makePlaque();
    plaque.mesh.position.set(side * (OW / 2 + B + 0.55), -0.85, 0.02);
    group.add(plaque.mesh);

    // floor marker
    const marker = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 0.03),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(p.accent).multiplyScalar(2), toneMapped: false, transparent: true, opacity: 0 }),
    );
    marker.rotation.x = -Math.PI / 2;
    marker.rotation.z = Math.PI / 2;
    marker.position.set(side * (HALF_W - 1.15), 0.01, z);
    scene.add(marker);

    // lamp + visible beam (the light itself comes from the shared pool below)
    const from = V(side * 1.2, HEIGHT - 0.1, z + 0.4);
    const to = V(side * (HALF_W - 0.1), 2.3, z);
    const cone = makeCone(from, to, 2.4, '#ffd9a0', 0.0);
    scene.add(cone);
    const fixture = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.28, 18), frameMat);
    fixture.position.copy(from);
    fixture.lookAt(to);
    fixture.rotateX(Math.PI / 2);
    scene.add(fixture);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.085, 18), warmGlow);
    lens.position.copy(from).lerp(to, 0.03);
    lens.lookAt(to);
    scene.add(lens);

    return {
      i, p, side, z, group, tilt, image, uniforms, slides, plaque, marker, from, to, cone, rest: many ? p.images.slice(1) : null,
      hover: 0, reveal: 0, light: 0, slide: 0, slideT: 0, mouse: new THREE.Vector2(0.5, 0.5),
      center: V(side * (HALF_W - 0.1), 2.45, z),
      outer: { w: OW + 2 * B, h: OH + 2 * B },
    };
  });

  // A few real lights serve all exhibits: each one shines on one of the nearest frames.
  const lampPool = Array.from({ length: Math.min(4, exhibits.length) }, () => {
    const spot = new THREE.SpotLight('#ffe3b8', 0, 13, 0.5, 0.55, 1.4);
    scene.add(spot, spot.target);
    return { spot, ex: null };
  });
  const assignLamps = (z) => {
    const near = [...exhibits].sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z)).slice(0, lampPool.length);
    const free = lampPool.filter((l) => !near.includes(l.ex));
    near.forEach((ex) => {
      if (lampPool.some((l) => l.ex === ex)) return;
      const lamp = free.pop();
      lamp.ex = ex;
      lamp.spot.position.copy(ex.from);
      lamp.spot.target.position.copy(ex.to);
    });
    lampPool.forEach((l) => { l.spot.intensity = l.ex.light * 62; });
  };
  const slideLoader = new THREE.TextureLoader();
  const loadRest = (ex) => {
    const urls = ex.rest;
    ex.rest = null;
    urls.forEach((url) => slideLoader.load(url, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      ex.slides.push(t);
      if (ex.slides.length === 2) ex.uniforms.uB.value = t;
    }));
  };

  // ── Final hall: floating tech crystals ──────────────────
  const crystals = [];
  const crystalGeos = [
    new THREE.IcosahedronGeometry(0.32, 0), new THREE.OctahedronGeometry(0.34, 0), new THREE.TorusKnotGeometry(0.2, 0.065, 90, 12),
    new THREE.DodecahedronGeometry(0.3, 0), new THREE.TorusGeometry(0.24, 0.08, 16, 40), new THREE.TetrahedronGeometry(0.38, 0),
  ];
  const pedestalGeo = new THREE.CylinderGeometry(0.34, 0.4, 1.05, 32);
  TECH.forEach((name, k) => {
    const s = k % 2 === 0 ? -1 : 1;
    const row = Math.floor(k / 2);
    const x = s * 3.4;
    const z = FINAL_Z + 0.8 - row * 2.6;
    const ped = new THREE.Mesh(pedestalGeo, frameMat);
    ped.position.set(x, 0.525, z);
    ped.castShadow = ped.receiveShadow = true;
    scene.add(ped);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.008, 8, 48), accentGlow);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 1.06, z);
    scene.add(ring);
    const hue = [0.52, 0.12, 0.95, 0.33, 0.6, 0.08][k % 6];
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color().setHSL(hue, 0.7, 0.6), emissive: new THREE.Color().setHSL(hue, 0.9, 0.45),
      emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.2, transmission: 0.2, thickness: 0.5,
    });
    const gem = new THREE.Mesh(crystalGeos[k % crystalGeos.length], mat);
    gem.position.set(x, 1.6, z);
    gem.castShadow = true;
    scene.add(gem);
    const label = makeLabel(name);
    label.position.set(x, 2.25, z);
    scene.add(label);
    crystals.push({ gem, label, base: 1.6, k });
  });

  // ── Dust motes ──────────────────────────────────────────
  const DUST = HIGH ? 1400 : 500;
  const dustGeo = new THREE.BufferGeometry();
  const dpos = new Float32Array(DUST * 3);
  const dseed = new Float32Array(DUST);
  for (let k = 0; k < DUST; k++) {
    dpos[k * 3] = (Math.random() * 2 - 1) * (HALF_W - 0.3);
    dpos[k * 3 + 1] = Math.random() * HEIGHT;
    dpos[k * 3 + 2] = END_Z + Math.random() * LEN;
    dseed[k] = Math.random();
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  dustGeo.setAttribute('aSeed', new THREE.BufferAttribute(dseed, 1));
  const dustMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uPR: { value: PR } },
    vertexShader: /* glsl */`
      uniform float uTime, uPR; attribute float aSeed; varying float vA;
      void main(){
        vec3 p = position;
        float t = uTime * (0.05 + aSeed * 0.08);
        p.x += sin(t * 3.0 + aSeed * 40.0) * 0.35;
        p.y = mod(p.y + t * 1.2, 6.0);
        p.z += cos(t * 2.0 + aSeed * 20.0) * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (2.0 + aSeed * 3.5) * uPR * (6.0 / -mv.z);
        vA = (0.35 + 0.65 * sin(uTime * (0.6 + aSeed) + aSeed * 30.0) * 0.5 + 0.5) * (1.0 - smoothstep(4.0, 40.0, -mv.z));
      }`,
    fragmentShader: /* glsl */`
      varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = (1.0 - smoothstep(0.0, 0.5, d)) * vA * 0.45;
        gl_FragColor = vec4(vec3(1.0, 0.9, 0.75) * a, 1.0); }`,
  });
  scene.add(new THREE.Points(dustGeo, dustMat));

  // ── Character ───────────────────────────────────────────
  const guide = new Mannequin('#5cf2ff');
  guide.setAccent('#5cf2ff');
  scene.add(guide.root);

  // ── Timeline (scroll → story) ───────────────────────────
  const SEGS = [];
  SEGS.push({ type: 'intro', len: 1.1 });
  let zPrev = 0;
  PROJECTS.forEach((_, i) => {
    SEGS.push({ type: 'walk', a: zPrev, b: EX_Z[i], len: 1.25 });
    SEGS.push({ type: 'view', i, len: 1.8 });
    zPrev = EX_Z[i];
  });
  SEGS.push({ type: 'walk', a: zPrev, b: FINAL_Z, len: 1.25 });
  SEGS.push({ type: 'final', len: 1.3 });
  let acc = 0;
  SEGS.forEach((s) => { s.start = acc; acc += s.len; });
  const TOTAL = acc;

  // Navigation stops (in timeline units)
  const STOPS = [0];
  SEGS.forEach((s) => { if (s.type === 'view') STOPS.push(s.start + s.len * 0.5); });
  STOPS.push(TOTAL);

  const walkCamOffset = () => (isNarrow() ? V(0.5, 2.9, 7.2) : V(0.95, 2.45, 5.3));
  const walkLookOffset = V(0, 1.25, -6);

  // On phones the text card covers part of the screen, so the camera is fitted
  // to show the whole frame in the space the card leaves free.
  const compactCam = (ex) => V(-ex.side * 3.6, 3.2, ex.z + 1.1);
  const fitCam = new THREE.PerspectiveCamera();
  let fitKey = '';
  let fit = null;
  function fitExhibit(i) {
    const free = ui.freeRect(i, exhibits[i].side);
    const key = [i, innerWidth, innerHeight, free.left, free.top, free.right, free.bottom].join();
    if (key === fitKey) return fit;
    fitKey = key;
    const ex = exhibits[i];
    fitCam.position.copy(compactCam(ex));
    fitCam.lookAt(ex.center);
    fitCam.updateMatrixWorld();
    const { w, h } = ex.outer;
    const xs = [], ys = [];
    for (const dz of [-w / 2, w / 2]) for (const dy of [-h / 2, h / 2]) {
      const c = ex.center.clone().add(V(0, dy, dz)).applyMatrix4(fitCam.matrixWorldInverse);
      xs.push(c.x / -c.z); ys.push(c.y / -c.z);
    }
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const fw = free.right - free.left, fh = free.bottom - free.top;
    // tangent of half the vertical field of view
    const T = clamp(innerHeight * Math.max((x1 - x0) / 2 / (fw * 0.95), (y1 - y0) / 2 / (fh * 0.94)), 0.3, 1.3);
    const px = innerHeight / 2 / T;
    fit = {
      fov: THREE.MathUtils.radToDeg(Math.atan(T)) * 2,
      x: innerWidth / 2 + (x0 + x1) / 2 * px - (free.left + free.right) / 2,
      y: innerHeight / 2 - (y0 + y1) / 2 * px - (free.top + free.bottom) / 2,
    };
    return fit;
  }

  function evaluate(p) {
    p = clamp(p, 0, TOTAL - 1e-6);
    const seg = SEGS.find((s) => p >= s.start && p < s.start + s.len) || SEGS[SEGS.length - 1];
    const t = clamp((p - seg.start) / seg.len, 0, 1);
    const out = { pos: V(), yaw: Math.PI, cam: V(), look: V(), view: -1, viewAmt: 0, finalAmt: 0, introAmt: 0, present: 0, headTarget: null, fit: null, fitAmt: 0 };
    const narrow = isNarrow();
    const compact = isCompact();

    const walkCam = (pos) => ({ cam: pos.clone().add(walkCamOffset()), look: pos.clone().add(walkLookOffset) });

    if (seg.type === 'intro') {
      const e = easeInOut(t);
      out.pos.set(0, 0, 0);
      const front = narrow ? V(0.9, 1.45, -5.6) : V(-0.6, 1.55, -4.9);
      const back = walkCamOffset();
      const a0 = Math.atan2(front.x, front.z), a1 = Math.atan2(back.x, back.z);
      const r0 = Math.hypot(front.x, front.z), r1 = Math.hypot(back.x, back.z);
      const a = lerp(a0, a1, e), r = lerp(r0, r1, e) * (1 - 0.42 * Math.sin(Math.PI * e)), h = lerp(front.y, back.y, e);
      out.cam.set(Math.sin(a) * r, h, Math.cos(a) * r);
      const lookFront = narrow ? V(0, 1.45, 0) : V(1.55, 1.4, 0);
      out.look.copy(lookFront).lerp(walkLookOffset, e).lerp(V(0, 1.3, 0), Math.sin(Math.PI * e) * 0.75);
      out.introAmt = 1 - smooth(0.0, 0.35, t);
      out.headTarget = 'camera';
    } else if (seg.type === 'walk') {
      const e = smooth(0, 1, t);
      out.pos.set(0, 0, lerp(seg.a, seg.b, e));
      const w = walkCam(out.pos);
      out.cam.copy(w.cam); out.look.copy(w.look);
    } else if (seg.type === 'view') {
      const ex = exhibits[seg.i];
      const s = ex.side;
      const v = smooth(0, 0.24, t) * (1 - smooth(0.78, 1, t));
      const stand = compact ? V(s * 2.6, 0, ex.z + 1.7) : V(s * 2.1, 0, ex.z + 1.25);
      out.pos.set(0, 0, ex.z).lerp(stand, v);
      const w = walkCam(V(0, 0, ex.z));
      let vc, vl;
      if (compact) {
        vc = compactCam(ex);
        vl = ex.center.clone();
        out.fit = fitExhibit(seg.i);
        out.fitAmt = easeInOut(v);
      } else {
        vc = V(-s * 0.55, 2.0, ex.z + 4.4);
        vl = V(s * 3.9, 1.95, ex.z - 1.35);
      }
      out.cam.copy(w.cam).lerp(vc, easeInOut(v));
      out.look.copy(w.look).lerp(vl, easeInOut(v));
      const toFrame = Math.atan2(ex.center.x - out.pos.x, ex.center.z - out.pos.z);
      out.yaw = v > 0.55 ? toFrame : Math.PI;
      out.view = seg.i;
      out.viewAmt = v;
      out.present = smooth(0.35, 0.5, t) * (1 - smooth(0.62, 0.72, t));
      out.headTarget = v > 0.5 ? 'frame' : null;
    } else {
      const v = smooth(0, 0.45, t);
      out.pos.set(0, 0, FINAL_Z);
      const w = walkCam(out.pos);
      const fc = narrow ? V(0, 1.9, FINAL_Z + 8.2) : V(-0.6, 1.8, FINAL_Z + 6.6);
      const fl = narrow ? V(0, 2.35, FINAL_Z - 2) : V(-2.3, 2.35, FINAL_Z - 2);
      out.cam.copy(w.cam).lerp(fc, easeInOut(v));
      out.look.copy(w.look).lerp(fl, easeInOut(v));
      out.yaw = v > 0.4 ? 0 : Math.PI;
      out.finalAmt = smooth(0.35, 0.8, t);
      out.headTarget = v > 0.4 ? 'camera' : null;
    }
    return out;
  }

  // ── Scroll space ────────────────────────────────────────
  const scrollSpace = document.getElementById('scroll-space');
  let viewW = innerWidth;
  let viewH = innerHeight;
  const unit = () => viewH * (viewW < 860 ? 0.9 : 1);
  const layoutScroll = () => { scrollSpace.style.height = `${TOTAL * unit() + innerHeight}px`; };
  layoutScroll();
  let target = 0;
  let progress = 0;
  const readScroll = () => { target = clamp(scrollY / unit(), 0, TOTAL); };
  addEventListener('scroll', readScroll, { passive: true });
  const jumpTo = (p) => scrollTo({ top: p * unit(), behavior: 'smooth' });
  const currentStop = () => {
    let best = 0;
    STOPS.forEach((s, k) => { if (Math.abs(s - target) < Math.abs(STOPS[best] - target)) best = k; });
    return best;
  };

  // ── Pointer & raycasting ────────────────────────────────
  const mouse = new THREE.Vector2(0, 0);
  const mouseSmooth = new THREE.Vector2(0, 0);
  const ray = new THREE.Raycaster();
  let hovered = -1;
  let hoverGuide = false;
  let pointerInside = false;
  addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    pointerInside = true;
    ui.moveCursor(e.clientX, e.clientY);
  });
  document.addEventListener('pointerleave', () => { pointerInside = false; });

  const pick = () => {
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects([...exhibits.map((e) => e.image), ...guide.pickables], false);
    if (!hits.length) return { ex: -1, guide: false };
    const h = hits[0];
    if (h.object.userData.exhibit !== undefined) return { ex: h.object.userData.exhibit, uv: h.uv, guide: false };
    return { ex: -1, guide: true };
  };

  canvas.addEventListener('click', (e) => {
    mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    const r = pick();
    if (r.ex >= 0) ui.openModal(r.ex);
    else if (r.guide) {
      guide.wave();
      const lines = I18N[lang].clicks;
      ui.say(lines[Math.floor(Math.random() * lines.length)], 2600, true);
    }
  });

  // ── UI wiring ───────────────────────────────────────────
  ui.init({
    stops: STOPS, total: TOTAL,
    onJump: (k) => jumpTo(k === 'last' ? TOTAL : STOPS[k]),
    onLang: (l) => { lang = l; try { localStorage.setItem('lang', l); } catch (e) { /* ignore */ } drawText(); },
  });

  addEventListener('keydown', (e) => {
    if (ui.modalOpen()) { if (e.key === 'Escape') ui.closeModal(); return; }
    const k = currentStop();
    if (['ArrowDown', 'PageDown', ' ', 'ArrowRight'].includes(e.key)) { e.preventDefault(); jumpTo(STOPS[Math.min(STOPS.length - 1, k + (STOPS[k] <= target + 0.05 ? 1 : 0))]); }
    if (['ArrowUp', 'PageUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); jumpTo(STOPS[Math.max(0, k - (STOPS[k] >= target - 0.05 ? 1 : 0))]); }
    if (e.key === 'Enter' && hovered >= 0) ui.openModal(hovered);
  });

  // ── Canvas text (signs, plaques, labels) ────────────────
  function drawText() {
    const L = I18N[lang];
    entranceSign.draw((ctx, w, h) => {
      neonText(ctx, lang === 'ru' ? 'ГАЛЕРЕЯ РАБОТ' : 'GALLERY OF WORKS', w / 2, h * 0.42, 150, '#ffe7c2', 'Instrument Serif');
      ctx.font = `500 46px "JetBrains Mono"`;
      ctx.fillStyle = 'rgba(242,238,230,0.75)';
      ctx.textAlign = 'center';
      ctx.fillText(`${PROFILE.handle.toUpperCase()}  ·  ${PROJECTS.length} ${lang === 'ru' ? 'ЭКСПОНАТОВ' : 'EXHIBITS'}`, w / 2, h * 0.78);
    });
    endSign.draw((ctx, w, h) => {
      neonText(ctx, lang === 'ru' ? 'Поговорим?' : 'Let’s talk.', w / 2, h * 0.5, 230, '#5cf2ff', 'Instrument Serif', true);
    });
    exhibits.forEach((ex, i) => {
      const c = ex.p[lang];
      ex.plaque.draw((ctx, w, h) => {
        ctx.fillStyle = '#ece8df';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = ex.p.accent;
        ctx.fillRect(0, 0, 10, h);
        ctx.fillStyle = '#1a1a1a';
        ctx.textAlign = 'left';
        ctx.font = '500 30px "JetBrains Mono"';
        ctx.fillText(`N° ${String(i + 1).padStart(2, '0')}`, 56, 74);
        ctx.font = '400 96px "Instrument Serif"';
        ctx.fillText(c.title, 52, 180);
        ctx.font = 'italic 400 46px "Instrument Serif"';
        ctx.fillStyle = '#5a554d';
        wrap(ctx, c.subtitle, 56, 240, w - 100, 50);
        ctx.font = '500 26px "JetBrains Mono"';
        ctx.fillStyle = '#3a3630';
        wrap(ctx, c.medium, 56, 352, w - 100, 34);
        ctx.font = '500 22px "JetBrains Mono"';
        ctx.fillStyle = '#8a857c';
        ctx.fillText(lang === 'ru' ? 'нажми на раму ↗' : 'click the frame ↗', 56, h - 44);
      });
    });
  }

  // ── Resize ──────────────────────────────────────────────
  addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = baseFov();
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    if (composer) composer.setSize(innerWidth, innerHeight);
    // A phone browser hides its address bar while scrolling: same width, so the walk keeps its scale
    if (IS_TOUCH && innerWidth === viewW) return;
    // Rotated or resized: stay at the same place in the hall
    const at = target;
    viewW = innerWidth;
    viewH = innerHeight;
    layoutScroll();
    scrollTo({ top: at * unit(), behavior: 'instant' });
    readScroll();
  });

  // ── Main loop ───────────────────────────────────────────
  const clock = new THREE.Clock();
  const prevPos = V();
  const camPos = V();
  const camLook = V();
  const lens = { fov: baseFov(), x: 0, y: 0 };
  const lensNow = { ...lens };
  let first = true;
  let introStart = -1;
  let lastView = -1;
  let finalSaid = false;
  let lastActiveStop = -1;
  const tmp = V();
  const tmp2 = V();

  function frame() {
    const dt = Math.min(clock.getDelta(), 1 / 20);
    const time = clock.elapsedTime;

    progress = damp(progress, target, REDUCED ? 20 : 3.6, dt);
    const st = evaluate(progress);

    // intro swoop after loading
    let swoop = 0;
    if (introStart >= 0) swoop = 1 - easeOut(clamp((time - introStart) / 2.8, 0, 1));
    else swoop = 1;

    // character motion
    const vel = tmp.copy(st.pos).sub(prevPos);
    const dist = first ? 0 : Math.hypot(vel.x, vel.z);
    const speed = dist / Math.max(dt, 1e-4);
    let yaw = st.yaw;
    if (speed > 0.35 && st.viewAmt < 0.98) yaw = Math.atan2(vel.x, vel.z);
    if (!first && st.view >= 0 && st.viewAmt > 0.55 && speed < 0.35) yaw = st.yaw;
    guide.root.position.copy(st.pos);

    // head look target (world → local yaw/pitch)
    const head = tmp2.copy(st.pos).add(V(0, 1.65, 0));
    let lookAt;
    if (st.headTarget === 'frame') lookAt = exhibits[st.view].center.clone().add(V(0, 0.2, 0));
    else if (st.headTarget === 'camera' || (speed < 0.2 && pointerInside)) {
      lookAt = camera.position.clone().add(V(mouseSmooth.x * 2.5, mouseSmooth.y * 1.5, 0));
    } else lookAt = st.pos.clone().add(V(0, 1.5, -6).applyAxisAngle(V(0, 1, 0), guide.yaw - Math.PI));
    const dir = lookAt.sub(head);
    const localYaw = Math.atan2(dir.x, dir.z) - guide.yaw;
    const look = {
      yaw: Math.atan2(Math.sin(localYaw), Math.cos(localYaw)),
      pitch: -Math.atan2(dir.y, Math.hypot(dir.x, dir.z)),
    };
    // which arm presents (the one nearer the camera)
    const camLocal = camera.position.clone().sub(st.pos).applyAxisAngle(V(0, 1, 0), -guide.yaw);
    guide.update(dt, { speed, dist, yaw, look, present: st.present, presentSide: camLocal.x >= 0 ? 1 : -1 });
    prevPos.copy(st.pos);

    // follow spot
    follow.position.set(st.pos.x * 0.6, HEIGHT - 0.2, st.pos.z + 1.6);
    follow.target.position.copy(st.pos);

    // camera
    mouseSmooth.x = damp(mouseSmooth.x, IS_TOUCH ? 0 : mouse.x, 3, dt);
    mouseSmooth.y = damp(mouseSmooth.y, IS_TOUCH ? 0 : mouse.y, 3, dt);
    const desired = st.cam.clone().add(V(mouseSmooth.x * 0.35, mouseSmooth.y * 0.2, 0));
    desired.add(V(swoop * 1.5, swoop * 3.2, -swoop * 7.5));
    if (first) { camPos.copy(desired); camLook.copy(st.look); }
    camPos.lerp(desired, 1 - Math.exp(-6 * dt));
    camLook.lerp(st.look, 1 - Math.exp(-6 * dt));
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    const f = st.fit || { fov: baseFov(), x: 0, y: 0 };
    lens.fov = lerp(baseFov(), f.fov, st.fitAmt);
    lens.x = f.x * st.fitAmt;
    lens.y = f.y * st.fitAmt;
    const kLens = first ? 1 : 1 - Math.exp(-6 * dt);
    lensNow.fov = lerp(lensNow.fov, lens.fov, kLens);
    lensNow.x = lerp(lensNow.x, lens.x, kLens);
    lensNow.y = lerp(lensNow.y, lens.y, kLens);
    camera.fov = lensNow.fov;
    if (Math.abs(lensNow.x) + Math.abs(lensNow.y) > 0.5) camera.setViewOffset(innerWidth, innerHeight, lensNow.x, lensNow.y, innerWidth, innerHeight);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();

    // hover picking
    let hoverRes = { ex: -1, guide: false };
    if (!IS_TOUCH && pointerInside && !ui.modalOpen()) hoverRes = pick();
    hovered = hoverRes.ex;
    hoverGuide = hoverRes.guide;
    ui.setCursor(hovered >= 0 ? 'big' : hoverGuide ? 'link' : '', I18N[lang].view);

    // exhibits
    exhibits.forEach((ex, i) => {
      const near = Math.abs(st.pos.z - ex.z) < 10.5 || st.view === i;
      if (near && ex.rest && introStart >= 0) loadRest(ex);
      if (near && introStart >= 0) ex.reveal = Math.min(1, ex.reveal + dt * 0.55);
      ex.uniforms.uReveal.value = easeInOut(ex.reveal);
      ex.uniforms.uTime.value = time;
      const isHover = hovered === i;
      ex.hover = damp(ex.hover, isHover ? 1 : 0, 6, dt);
      ex.uniforms.uHover.value = ex.hover;
      if (isHover && hoverRes.uv) ex.mouse.lerp(hoverRes.uv, 0.25);
      ex.uniforms.uMouse.value.copy(ex.mouse);
      // tilt toward the pointer
      const tx = isHover ? (ex.mouse.y - 0.5) * -0.12 : 0;
      const ty = isHover ? (ex.mouse.x - 0.5) * 0.16 : 0;
      ex.tilt.rotation.x = damp(ex.tilt.rotation.x, tx, 6, dt);
      ex.tilt.rotation.y = damp(ex.tilt.rotation.y, ty, 6, dt);
      ex.tilt.position.z = damp(ex.tilt.position.z, 0.1 + ex.hover * 0.12, 6, dt);
      // lighting follows attention
      const active = st.view === i ? st.viewAmt : 0;
      const lightTarget = 0.35 + 0.65 * Math.max(active, smooth(14, 4, Math.abs(st.pos.z - ex.z)));
      ex.light = damp(ex.light, lightTarget * ex.reveal, 3, dt);
      ex.cone.material.uniforms.uI.value = ex.light * 0.16 * (HIGH ? 1 : 0.7);
      ex.marker.material.opacity = active * 0.9;
      // slideshow
      if (ex.slides.length > 1) {
        ex.slideT += dt;
        if (ex.slideT > 3.4) {
          const u = ex.uniforms;
          u.uMix.value = Math.min(1, u.uMix.value + dt * 0.9);
          if (u.uMix.value >= 1) {
            ex.slide = (ex.slide + 1) % ex.slides.length;
            u.uA.value = ex.slides[ex.slide];
            u.uB.value = ex.slides[(ex.slide + 1) % ex.slides.length];
            u.uMix.value = 0;
            ex.slideT = 0;
          }
        }
      }
    });

    assignLamps(st.pos.z);

    // crystals
    crystals.forEach((c) => {
      c.gem.rotation.y = time * (0.4 + c.k * 0.07);
      c.gem.rotation.x = time * 0.3 + c.k;
      c.gem.position.y = c.base + Math.sin(time * 1.3 + c.k) * 0.08;
      c.label.position.y = 2.25 + Math.sin(time * 1.3 + c.k) * 0.04;
    });
    dustMat.uniforms.uTime.value = time;

    // UI state
    ui.setHero(st.introAmt, introStart >= 0);
    if (st.view >= 0 && st.viewAmt > 0.62) {
      ui.showPanel(st.view, exhibits[st.view].side);
      if (lastView !== st.view) {
        lastView = st.view;
        if (!isCompact()) ui.say(PROJECTS[st.view][lang].bubble, 3800); // on phones it would cover the frame
      }
    } else {
      ui.hidePanel();
      if (st.viewAmt < 0.3) lastView = -1;
    }
    ui.setFinal(st.finalAmt > 0.5);
    if (st.finalAmt > 0.5 && !finalSaid) { finalSaid = true; guide.wave(); if (!isCompact()) ui.say(I18N[lang].finalBubble, 3600); }
    if (st.finalAmt < 0.2) finalSaid = false;
    const stop = STOPS.reduce((b, s, k) => (progress >= s - 0.6 ? k : b), 0);
    if (stop !== lastActiveStop) { ui.setStop(stop); lastActiveStop = stop; }
    ui.setProgress(progress / TOTAL);
    if (speed > 0.6) ui.hush();

    // bubble follows the guide's head
    tmp.copy(st.pos).add(V(0.15, 2.15, 0)).project(camera);
    ui.placeBubble((tmp.x * 0.5 + 0.5) * innerWidth, (-tmp.y * 0.5 + 0.5) * innerHeight, tmp.z < 1);

    if (composer) composer.render(dt); else renderer.render(scene, camera);
    first = false;
    requestAnimationFrame(frame);
  }

  // ── Boot ────────────────────────────────────────────────
  const fontsReady = Promise.all([
    document.fonts.load('400 96px "Instrument Serif"'),
    document.fonts.load('italic 400 46px "Instrument Serif"'),
    document.fonts.load('500 30px "JetBrains Mono"'),
  ]).catch(() => {});
  const assetsReady = new Promise((res) => {
    manager.onLoad = res;
    setTimeout(res, 12000); // never hang on a slow image
  });
  ui.trackLoading(() => loadedFrac);

  fontsReady.then(() => { drawText(); crystals.forEach((c, k) => redrawLabel(c.label, TECH[k])); });
  Promise.all([fontsReady, assetsReady]).then(() => {
    readScroll();
    progress = target;
    renderer.compile(scene, camera);
    requestAnimationFrame(frame);
    ui.finishLoading(() => {
      introStart = clock.elapsedTime;
      setTimeout(() => {
        if (progress < 0.3) { guide.wave(); ui.say(I18N[lang].hi, 4200); }
      }, 1900);
    });
  });

  // ── Helpers needing renderer / loaders ──────────────────
  function composeCarsTexture(url) {
    const c = document.createElement('canvas');
    c.width = 1600; c.height = 900;
    const ctx = c.getContext('2d');
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const paint = (img) => {
      const g = ctx.createRadialGradient(800, 560, 50, 800, 520, 900);
      g.addColorStop(0, '#24323f'); g.addColorStop(0.55, '#111820'); g.addColorStop(1, '#07090c');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1600, 900);
      // floor glow
      const f = ctx.createRadialGradient(800, 760, 10, 800, 760, 600);
      f.addColorStop(0, 'rgba(92,242,255,0.28)'); f.addColorStop(1, 'rgba(92,242,255,0)');
      ctx.fillStyle = f; ctx.fillRect(0, 500, 1600, 400);
      ctx.font = '400 150px "Instrument Serif"';
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.textAlign = 'center';
      ctx.fillText('RENT · DRIVE · GO', 800, 300);
      if (img) {
        const w = 1320, h = (img.height / img.width) * w;
        ctx.drawImage(img, 800 - w / 2, 790 - h, w, h);
      }
      ctx.font = '500 28px "JetBrains Mono"';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.textAlign = 'left';
      ctx.fillText('khurik662.github.io/cars', 60, 850);
      tex.needsUpdate = true;
    };
    paint(null);
    imgLoader.load(url, (img) => fontsReady.then(() => paint(img)));
    return tex;
  }
}

// ── Canvas helpers ────────────────────────────────────────
function makeFloorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#121215';
  ctx.fillRect(0, 0, 512, 512);
  // subtle stone noise
  const img = ctx.getImageData(0, 0, 512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 7;
    img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = 'rgba(0,0,0,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  ctx.strokeRect(2, 2, 508, 508);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSign(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false });
  mat.color.setScalar(1.6);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, h / w), mat);
  return {
    mesh,
    draw(fn) { ctx.clearRect(0, 0, w, h); fn(ctx, w, h); tex.needsUpdate = true; },
  };
}

function makePlaque() {
  const w = 560, h = 520;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.62 * h / w, 0.02),
    [null, null, null, null, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }), null].map((m) => m || new THREE.MeshStandardMaterial({ color: '#cfcac0' })),
  );
  return { mesh, draw(fn) { fn(ctx, w, h); tex.needsUpdate = true; } };
}

function neonText(ctx, text, x, y, size, color, family, italic = false) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${italic ? 'italic ' : ''}400 ${size}px "${family}"`;
  ctx.shadowColor = color;
  for (const [blur, alpha] of [[60, 0.5], [24, 0.8], [6, 1]]) {
    ctx.shadowBlur = blur;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fffaf0';
  ctx.fillText(text, x, y);
  ctx.textBaseline = 'alphabetic';
}

function wrap(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); line = word; y += lh; } else line = test;
  }
  ctx.fillText(line, x, y);
}

function makeLabel(text) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(1.3, 0.325, 1);
  s.userData.canvas = c;
  s.userData.tex = tex;
  redrawLabel(s, text);
  return s;
}
function redrawLabel(sprite, text) {
  const c = sprite.userData.canvas;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.font = '500 44px "JetBrains Mono"';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 56;
  ctx.fillStyle = 'rgba(10,10,14,0.75)';
  ctx.strokeStyle = 'rgba(242,238,230,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect((c.width - w) / 2, 22, w, 84, 42);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2eee6';
  ctx.fillText(text, c.width / 2, 66);
  sprite.userData.tex.needsUpdate = true;
}
