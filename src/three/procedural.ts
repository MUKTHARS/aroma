// Everything in the bakehouse that is not a scanned model: wheat, flour, dough,
// the laminated layers, the oven with its fire, particles and blob shadows.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* Seeded random so the scene is identical on every load. */
export function rng(seed = 7) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*vnoise(p); p*=2.03; a*=.5; } return v; }
`;

/* ------------------------------ Wheat ------------------------------ */

function wheatStalk(r: () => number) {
  const parts: THREE.BufferGeometry[] = [];
  const stem = new THREE.CylinderGeometry(0.0016, 0.0022, 0.34, 5, 1, true).toNonIndexed();
  stem.translate(0, 0.17, 0);
  parts.push(stem);
  const grain = new THREE.IcosahedronGeometry(0.0062, 1);
  grain.scale(0.75, 1.5, 0.65);
  const awn = new THREE.CylinderGeometry(0.0003, 0.0005, 0.055, 3, 1, true).toNonIndexed();
  awn.translate(0, 0.0275, 0);
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const y = 0.338 + i * 0.0052;
    const g = grain.clone();
    g.rotateZ(side * 0.42);
    g.rotateY((i % 4) * 0.9);
    g.translate(side * 0.0042 * (1 - i / 22), y, 0);
    parts.push(g);
    const a = awn.clone();
    a.rotateZ(side * (0.25 + r() * 0.12));
    a.translate(side * 0.006, y + 0.006, 0);
    parts.push(a);
  }
  return mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
}

export function makeWheat(count: number) {
  const r = rng(11);
  const geo = wheatStalk(r);
  const mat = new THREE.MeshStandardMaterial({ color: 0xd9a65a, roughness: 0.62, metalness: 0 });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (let i = 0; i < count; i++) {
    // A loose sheaf lying across the basket, heads to the right, fanning out.
    const fan = (r() - 0.5) * 0.5;
    e.set((r() - 0.5) * 0.25, fan, -Math.PI / 2 + 0.1 + r() * 0.08);
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(-0.2 - 0.19 + r() * 0.03, 0.05 + r() * 0.045, (r() - 0.5) * 0.1), q, new THREE.Vector3(1, 1, 1));
    mesh.setMatrixAt(i, m);
  }
  mesh.castShadow = true;
  return mesh;
}

/* ------------------------------ Flour and dough ------------------------------ */

export function makeFlour() {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    const r = k * 0.104;
    // A soft cone with a little crater on top, the way milled flour falls.
    const crater = 0.006 * Math.exp(-Math.pow(k / 0.12, 2));
    pts.push(new THREE.Vector2(r, 0.022 + 0.078 * Math.pow(1 - k, 1.35) - crater));
  }
  const geo = mergeVertices(new THREE.LatheGeometry(pts.reverse(), 96));
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const r = rng(3);
  const bumps = Array.from({ length: 22 }, () => [r() * 6.283, 0.2 + r() * 0.8, 0.003 + r() * 0.005]);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
    const ang = Math.atan2(z, x), rad = Math.hypot(x, z) / 0.104;
    let d = Math.sin(x * 210) * Math.cos(z * 190) * 0.0012 + Math.sin(ang * 7 + rad * 9) * 0.0018 * rad;
    for (const [a, rr, amp] of bumps) d += amp * Math.exp(-((Math.cos(ang - a) < 0 ? 9 : Math.pow(Math.sin(ang - a) * 6, 2)) + Math.pow((rad - rr) * 7, 2)));
    pos.setY(i, y + d);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xece2d0, roughness: 0.96 }));
  mesh.receiveShadow = true;
  return mesh;
}

export function makeDough() {
  const geo = mergeVertices(new THREE.IcosahedronGeometry(0.066, 7));
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = Math.sin(v.x * 70) * Math.sin(v.z * 64 + 1.3) * 0.0022 + Math.sin(v.y * 90 + v.x * 30) * 0.0012;
    v.multiplyScalar(1 + n / 0.066);
    if (v.y < 0) v.y *= 0.42; // sits heavy on the board
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  geo.translate(0, 0.028, 0);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xeedcb8, roughness: 0.58 }));
  mesh.castShadow = true;
  return mesh;
}

/** 27 sheets, dough and butter alternating, spread apart to show the lamination. */
export function makeLayers() {
  const geo = new THREE.BoxGeometry(0.2, 0.0018, 0.14, 1, 1, 1);
  geo.translate(0, 0.0009, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  const mesh = new THREE.InstancedMesh(geo, mat, 27);
  const dough = new THREE.Color(0xefdcb6);
  const butter = new THREE.Color(0xf5cf6a);
  for (let i = 0; i < 27; i++) mesh.setColorAt(i, i % 2 ? butter : dough);
  mesh.castShadow = true;
  return mesh;
}

/** Tints a baked texture back to raw dough. uRaw = 1 raw, 0 baked. */
export function rawable(mat: THREE.MeshStandardMaterial) {
  const u = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uRaw = u;
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uRaw;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
         float lum = dot(diffuseColor.rgb, vec3(.3,.59,.11));
         vec3 raw = vec3(.93,.84,.66) * (0.62 + 0.55*lum);
         diffuseColor.rgb = mix(diffuseColor.rgb, raw, uRaw);`,
      );
  };
  mat.customProgramCacheKey = () => "rawable";
  return u;
}

/* ------------------------------ The oven ------------------------------ */

const MOUTH_W = 0.84;
const MOUTH_SIDE = 0.26;
export const OVEN_X = 2.9;
export const WALL_Z = -0.75;

function archPath(w: number, side: number, x0: number) {
  const s = new THREE.Path();
  const r = w / 2;
  s.moveTo(x0 - r, 0);
  s.lineTo(x0 - r, side);
  s.absarc(x0, side, r, Math.PI, 0, true);
  s.lineTo(x0 + r, 0);
  s.lineTo(x0 - r, 0);
  return s;
}

export function makeOven(tex: { brick: THREE.MeshStandardMaterial }) {
  const g = new THREE.Group();

  // Brick wall with the oven mouth cut out.
  const wall = new THREE.Shape();
  wall.moveTo(-2.6, -0.02);
  wall.lineTo(7.4, -0.02);
  wall.lineTo(7.4, 3.2);
  wall.lineTo(-2.6, 3.2);
  wall.lineTo(-2.6, -0.02);
  wall.holes.push(archPath(MOUTH_W, MOUTH_SIDE, OVEN_X));
  const wallGeo = new THREE.ShapeGeometry(wall, 24);
  const wallMesh = new THREE.Mesh(wallGeo, tex.brick);
  wallMesh.position.z = WALL_Z;
  wallMesh.receiveShadow = true;
  g.add(wallMesh);

  // A proud brick arch around the mouth, with depth.
  const ring = new THREE.Shape();
  const R = MOUTH_W / 2 + 0.09;
  ring.moveTo(OVEN_X - R, 0);
  ring.lineTo(OVEN_X - R, MOUTH_SIDE);
  ring.absarc(OVEN_X, MOUTH_SIDE, R, Math.PI, 0, true);
  ring.lineTo(OVEN_X + R, 0);
  ring.lineTo(OVEN_X - R, 0);
  ring.holes.push(archPath(MOUTH_W, MOUTH_SIDE, OVEN_X));
  const ringGeo = new THREE.ExtrudeGeometry(ring, { depth: 0.32, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 28 });
  const ringMat = tex.brick.clone();
  ringMat.color = new THREE.Color(0x8a6a58);
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.z = WALL_Z - 0.3;
  g.add(ringMesh);

  // The dome inside, lit from within.
  const domeMat = tex.brick.clone();
  domeMat.color = new THREE.Color(0x5a3a2a);
  domeMat.side = THREE.BackSide;
  domeMat.emissive = new THREE.Color(0xff5a10);
  domeMat.emissiveIntensity = 0.12;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.scale.set(1, 0.72, 0.9);
  dome.position.set(OVEN_X, 0, WALL_Z - 0.3 - 0.82);
  g.add(dome);

  // Fire and ember bed.
  const fireU = { uTime: { value: 0 }, uHeat: { value: 0.6 } };
  const fire = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 0.62, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: fireU,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uHeat; varying vec2 vUv; ${NOISE}
        void main(){
          vec2 uv = vUv;
          float n = fbm(vec2(uv.x*4.0, uv.y*2.6 - uTime*1.35)) ;
          float n2 = fbm(vec2(uv.x*9.0 + 3.1, uv.y*5.0 - uTime*2.2));
          float edge = smoothstep(0.0,0.18,uv.x)*smoothstep(1.0,0.82,uv.x);
          float f = clamp((1.0-uv.y)*1.25 - n*0.95 - n2*0.25 + 0.18*uHeat, 0.0, 1.0) * edge;
          f = pow(f, 1.5);
          vec3 c = mix(vec3(.55,.07,.0), vec3(1.,.5,.08), smoothstep(.05,.55,f));
          c = mix(c, vec3(1.,.86,.55), smoothstep(.6,1.,f));
          gl_FragColor = vec4(c * f * (0.9 + 1.1*uHeat), f);
        }`,
    }),
  );
  fire.position.set(OVEN_X, 0.3, WALL_Z - 1.5);
  g.add(fire);

  const bed = new THREE.Mesh(
    new THREE.CircleGeometry(0.9, 48),
    new THREE.ShaderMaterial({
      uniforms: fireU,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uHeat; varying vec2 vUv; ${NOISE}
        void main(){
          float back = smoothstep(0.45, 0.95, vUv.y);
          float n = fbm(vUv*14. + vec2(0., uTime*0.15));
          float coal = smoothstep(0.5, 0.75, n) * back;
          vec3 base = vec3(.07,.04,.03);
          vec3 c = base + vec3(1.,.32,.05) * coal * (0.7 + uHeat) + vec3(.25,.06,.01)*back*uHeat;
          gl_FragColor = vec4(c, 1.);
        }`,
    }),
  );
  bed.rotation.x = -Math.PI / 2;
  bed.scale.set(1, 0.9, 1);
  bed.position.set(OVEN_X, 0.001, WALL_Z - 0.3 - 0.82);
  g.add(bed);

  // Hearth in front of the mouth, at bench height.
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(MOUTH_W + 0.3, 0.9, 0.4), ringMat);
  hearth.position.set(OVEN_X, -0.45, WALL_Z - 0.12);
  g.add(hearth);

  // Soft glow spilling out of the mouth.
  const glowTex = radialTexture([
    [0, "rgba(255,150,60,0.9)"],
    [0.35, "rgba(255,95,20,0.35)"],
    [1, "rgba(255,60,0,0)"],
  ]);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.6),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.35 }),
  );
  glow.position.set(OVEN_X, 0.32, WALL_Z + 0.02);
  g.add(glow);

  return { group: g, fireU, glow, dome: domeMat };
}

/* ------------------------------ Particles ------------------------------ */

export type ParticleOpts = {
  count: number;
  origin: [number, number, number];
  spread: [number, number, number];
  rise: number;
  life: number;
  size: number;
  color: number;
  swirl: number;
  additive?: boolean;
  soft?: number; // 0 sharp spark, 1 cloud
};

export function makeParticles(o: ParticleOpts) {
  const r = rng(o.count + o.origin[0] * 100);
  const seeds = new Float32Array(o.count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = r();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(o.count * 3), 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  const u = {
    uTime: { value: 0 },
    uAmount: { value: 0 },
    uPx: { value: 800 },
    uOrigin: { value: new THREE.Vector3(...o.origin) },
    uSpread: { value: new THREE.Vector3(...o.spread) },
    uRise: { value: o.rise },
    uLife: { value: o.life },
    uSize: { value: o.size },
    uSwirl: { value: o.swirl },
    uColor: { value: new THREE.Color(o.color) },
    uSoft: { value: o.soft ?? 0.3 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */ `
      uniform float uTime, uAmount, uPx, uRise, uLife, uSize, uSwirl;
      uniform vec3 uOrigin, uSpread;
      attribute vec4 aSeed;
      varying float vA;
      void main(){
        float life = fract(uTime / uLife + aSeed.x);
        vec3 p = uOrigin + (aSeed.yzw - .5) * uSpread;
        p.y += life * uRise * (0.6 + aSeed.w);
        float s = uTime * (0.6 + aSeed.y) + aSeed.z * 6.283;
        p.x += sin(s) * uSwirl * life;
        p.z += cos(s * 0.8) * uSwirl * life;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        vA = uAmount * smoothstep(0., .12, life) * (1. - life);
        gl_PointSize = uSize * (0.5 + aSeed.x) * (1. + life) * uPx / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uSoft; varying float vA;
      void main(){
        float d = length(gl_PointCoord - .5);
        float a = smoothstep(.5, .5 * (1. - uSoft) * .9, d);
        if (a * vA < .003) discard;
        gl_FragColor = vec4(uColor, a * vA);
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return { points: pts, u };
}

/* ------------------------------ Helpers ------------------------------ */

export function radialTexture(stops: [number, string][], size = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d")!;
  const gr = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [k, col] of stops) gr.addColorStop(k, col);
  x.fillStyle = gr;
  x.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let shadowTex: THREE.Texture | null = null;
/** A soft dark ellipse under an object, so nothing floats on phones without shadow maps. */
export function blobShadow(w: number, d: number, opacity = 0.55) {
  shadowTex ??= radialTexture([
    [0, "rgba(0,0,0,1)"],
    [0.55, "rgba(0,0,0,0.45)"],
    [1, "rgba(0,0,0,0)"],
  ], 128);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.0015;
  m.renderOrder = -1;
  return m;
}
