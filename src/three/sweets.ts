// Indian sweets and savouries, built procedurally (no free scans of these exist),
// laid out on stainless bakery trays and shown in glass sweet-shop showcases.
// Used to render the sweet-counter stills (see /studio) and in the shop scene.
// Units are metres; every tray sits on y = 0.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "./procedural";

export type SweetId = "jalebi" | "gulab-jamun" | "laddu" | "rasmalai" | "mixture" | "kara-boondi";

/** 1 for stills and desktop; lower on phones to cut the pearl and crumb counts. */
let detail = 1;
export const setSweetDetail = (k: number) => (detail = k);

const steel = () => new THREE.MeshStandardMaterial({ color: 0xdcdde0, metalness: 1, roughness: 0.26 });
const syrupy = (color: number, rough = 0.35) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.08 });

/* ------------------------------ Trays ------------------------------ */

export const TRAY_W = 0.34;
export const TRAY_D = 0.24;

function roundRect(w: number, d: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r);
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d);
  s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** A rectangular stainless bakery tray with a low rim (deeper for syrup sweets). */
export function bakeryTray(rim = 0.02, w = TRAY_W, d = TRAY_D) {
  const g = new THREE.Group();
  const m = steel();
  const floor = new THREE.Mesh(new THREE.ExtrudeGeometry(roundRect(w, d, 0.018), { depth: 0.003, bevelEnabled: false, curveSegments: 6 }), m);
  floor.rotation.x = -Math.PI / 2;
  const wall = roundRect(w, d, 0.018);
  wall.holes.push(roundRect(w - 0.006, d - 0.006, 0.015));
  const rimMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(wall, { depth: rim, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 2, curveSegments: 6 }), m);
  rimMesh.rotation.x = -Math.PI / 2;
  floor.receiveShadow = rimMesh.receiveShadow = true;
  rimMesh.castShadow = true;
  g.add(floor, rimMesh);
  return g;
}

function liquid(color: number, y: number, rough: number, w = TRAY_W - 0.008, d = TRAY_D - 0.008) {
  const m = new THREE.Mesh(
    new THREE.ShapeGeometry(roundRect(w, d, 0.014)),
    new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.1 }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  return m;
}

/** Grid of positions across a tray: cols × rows, centred. */
const grid = (cols: number, rows: number, sx: number, sz: number) => {
  const out: [number, number][] = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) out.push([(i - (cols - 1) / 2) * sx, (j - (rows - 1) / 2) * sz]);
  return out;
};

function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[], colors?: THREE.Color[]) {
  const m = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((x, i) => m.setMatrixAt(i, x));
  colors?.forEach((c, i) => m.setColorAt(i, c));
  m.castShadow = m.receiveShadow = true;
  return m;
}

const M = (p: THREE.Vector3, q: THREE.Quaternion, s: THREE.Vector3) => new THREE.Matrix4().compose(p, q, s);
const randQ = (r: () => number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6.28, r() * 6.28, r() * 6.28));
const jitterColor = (hex: number, r: () => number, amt = 0.08) => {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  return c.setHSL(hsl.h + (r() - 0.5) * amt * 0.3, hsl.s, Math.max(0, Math.min(1, hsl.l + (r() - 0.5) * amt)));
};

/* ------------------------------ Jalebi ------------------------------ */

function jalebiCurve(r: () => number) {
  const pts: THREE.Vector3[] = [];
  const turns = 2.1 + r() * 0.35;
  const n = 140;
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * turns * Math.PI * 2;
    const rad = 0.005 + 0.0128 * (th / (Math.PI * 2)) + Math.sin(th * 3.1) * 0.0012;
    pts.push(new THREE.Vector3(Math.cos(th) * rad, 0.007 + Math.sin(th * 2.3) * 0.0018, Math.sin(th) * rad));
  }
  const last = pts[pts.length - 1];
  pts.push(new THREE.Vector3(last.x * 0.4, 0.014, last.z * 0.1 + 0.007), new THREE.Vector3(-last.x * 0.75, 0.011, -last.z * 0.5));
  return new THREE.CatmullRomCurve3(pts);
}

export function jalebi() {
  const g = bakeryTray(0.018);
  const r = rng(21);
  const mat = syrupy(0xe2560a, 0.16);
  mat.sheen = 0.4;
  mat.sheenColor = new THREE.Color(0xffa040);
  // Rows on the tray, with a second layer piled on top.
  // Four shapes shared by every piece; turning each one makes the tray read as handmade.
  const shapes = Array.from({ length: 4 }, () => {
    const geo = new THREE.TubeGeometry(jalebiCurve(r), Math.round(300 + 200 * detail), 0.0062, 12, false);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const nrm = geo.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const seg = Math.floor(i / 13);
      const k = 0.001 * Math.sin(seg * 0.06) + 0.0004 * Math.sin(seg * 0.31);
      pos.setXYZ(i, pos.getX(i) + nrm.getX(i) * k, pos.getY(i) + nrm.getY(i) * k, pos.getZ(i) + nrm.getZ(i) * k);
    }
    geo.computeVertexNormals();
    return geo;
  });
  const spots: [number, number, number][] = [...grid(4, 3, 0.078, 0.07).map(([x, z]) => [x, 0, z] as [number, number, number]), ...grid(3, 2, 0.078, 0.07).map(([x, z]) => [x, 0.014, z] as [number, number, number])];
  spots.forEach(([x, y, z], i) => {
    const m = new THREE.Mesh(shapes[i % shapes.length], mat);
    m.position.set(x + (r() - 0.5) * 0.008, y + 0.003, z + (r() - 0.5) * 0.008);
    m.rotation.set((r() - 0.5) * 0.2, r() * 6.28, (r() - 0.5) * 0.2);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  });
  return g;
}

/* ------------------------------ Gulab jamun ------------------------------ */

export function gulabJamun() {
  const g = bakeryTray(0.042);
  const syrupY = 0.03;
  g.add(liquid(0x8a420f, syrupY, 0.04));
  const r = rng(5);
  const mat = syrupy(0x5c220c, 0.42);
  mat.vertexColors = true;
  const balls = grid(4, 3, 0.076, 0.07).map(([x, z]) => [x + (r() - 0.5) * 0.01, z + (r() - 0.5) * 0.01]);
  const base = mergeVertices(new THREE.IcosahedronGeometry(0.0205, 5));
  for (const [x, z] of balls) {
    const geo = base.clone();
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      v.multiplyScalar(1 + (Math.sin(v.x * 260 + x * 50) * Math.sin(v.z * 230)) * 0.025);
      v.y *= 0.9;
      pos.setXYZ(i, v.x, v.y, v.z);
      const t = 0.75 + 0.25 * (1 - Math.abs(v.y) / 0.02) + (r() - 0.5) * 0.06;
      col.set([t, t * 0.95, t * 0.9], i * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, syrupY + 0.01, z);
    m.castShadow = true;
    g.add(m);
  }
  const sliver = new THREE.BoxGeometry(0.006, 0.0012, 0.0022);
  const mats: THREE.Matrix4[] = [];
  for (const [x, z] of balls)
    for (let i = 0; i < 4; i++) mats.push(M(new THREE.Vector3(x + (r() - 0.5) * 0.012, syrupY + 0.029, z + (r() - 0.5) * 0.012), randQ(r), new THREE.Vector3(1, 1, 1)));
  g.add(instanced(sliver, new THREE.MeshStandardMaterial({ color: 0x86a83a, roughness: 0.6 }), mats));
  return g;
}

/* ------------------------------ Boondi laddu ------------------------------ */

export function laddu() {
  const g = bakeryTray(0.018);
  const r = rng(9);
  const pearl = new THREE.IcosahedronGeometry(0.0036, 1);
  const mats: THREE.Matrix4[] = [];
  const cols: THREE.Color[] = [];
  const R = 0.026;
  const centres = [
    ...grid(4, 3, 0.064, 0.064).map(([x, z]) => new THREE.Vector3(x, R + 0.002, z)),
    ...grid(3, 2, 0.064, 0.064).map(([x, z]) => new THREE.Vector3(x, R * 2.55, z)),
  ];
  const coreGeo = new THREE.SphereGeometry(R * 0.9, 24, 16);
  const core = new THREE.MeshStandardMaterial({ color: 0xd86a00, roughness: 0.55 });
  const N = Math.round(320 * detail + 60);
  for (const c of centres) {
    const coreM = new THREE.Mesh(coreGeo, core);
    coreM.position.copy(c);
    g.add(coreM);
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N;
      const rad = Math.sqrt(1 - y * y);
      const th = i * 2.39996 + r() * 0.4;
      const d = R * (0.93 + r() * 0.1);
      const p = new THREE.Vector3(Math.cos(th) * rad * d, y * d * 0.96, Math.sin(th) * rad * d).add(c);
      const s = (0.85 + r() * 0.35) * (1.25 - 0.25 * detail);
      mats.push(M(p, randQ(r), new THREE.Vector3(s, s, s)));
      cols.push(jitterColor(r() < 0.1 ? 0xf59a10 : 0xee7a02, r, 0.12));
    }
  }
  g.add(instanced(pearl, new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 }), mats, cols));
  const nut = new THREE.SphereGeometry(0.0045, 12, 8);
  nut.scale(1.4, 0.6, 0.8);
  const nm: THREE.Matrix4[] = [];
  for (const c of centres) {
    const dir = new THREE.Vector3(r() - 0.5, r() * 0.8 + 0.3, r() - 0.5).normalize();
    nm.push(M(dir.multiplyScalar(R).add(c), randQ(r), new THREE.Vector3(1, 1, 1)));
  }
  g.add(instanced(nut, new THREE.MeshStandardMaterial({ color: 0xead9b0, roughness: 0.6 }), nm));
  return g;
}

/* ------------------------------ Rasmalai ------------------------------ */

export function rasmalai() {
  const g = bakeryTray(0.04);
  const milkY = 0.028;
  g.add(liquid(0xeebf55, milkY, 0.2));
  const r = rng(13);
  const dmat = new THREE.MeshStandardMaterial({ color: 0xf7f0de, roughness: 0.78 });
  const base = mergeVertices(new THREE.SphereGeometry(0.024, 40, 20));
  base.scale(1, 0.38, 1);
  for (const [x, z] of grid(4, 3, 0.078, 0.07)) {
    const geo = base.clone();
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) + Math.sin(pos.getX(i) * 300 + x * 40) * Math.cos(pos.getZ(i) * 280) * 0.0004);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, dmat);
    m.position.set(x + (r() - 0.5) * 0.006, milkY + 0.002, z + (r() - 0.5) * 0.006);
    m.castShadow = true;
    g.add(m);
  }
  const sliver = new THREE.BoxGeometry(0.007, 0.001, 0.002);
  const pm: THREE.Matrix4[] = [], am: THREE.Matrix4[] = [], sm: THREE.Matrix4[] = [];
  for (let i = 0; i < 70; i++) {
    const x = (r() - 0.5) * (TRAY_W - 0.04), z = (r() - 0.5) * (TRAY_D - 0.04);
    (i % 2 ? pm : am).push(M(new THREE.Vector3(x, milkY + 0.009, z), new THREE.Quaternion().setFromEuler(new THREE.Euler((r() - 0.5) * 0.6, r() * 6.28, (r() - 0.5) * 0.6)), new THREE.Vector3(1, 1, 1)));
  }
  const strand = new THREE.CylinderGeometry(0.00028, 0.00028, 0.01, 4);
  strand.rotateZ(Math.PI / 2);
  for (let i = 0; i < 26; i++) {
    const x = (r() - 0.5) * (TRAY_W - 0.04), z = (r() - 0.5) * (TRAY_D - 0.04);
    sm.push(M(new THREE.Vector3(x, milkY + 0.006 + r() * 0.004, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.28, (r() - 0.5) * 0.3)), new THREE.Vector3(1, 1, 1)));
  }
  g.add(instanced(sliver, new THREE.MeshStandardMaterial({ color: 0x7fa83a, roughness: 0.6 }), pm));
  g.add(instanced(sliver, new THREE.MeshStandardMaterial({ color: 0xeadcc0, roughness: 0.6 }), am));
  g.add(instanced(strand, new THREE.MeshStandardMaterial({ color: 0xd2420e, roughness: 0.5, emissive: 0x3a0a00 }), sm));
  return g;
}

/* ------------------------------ Mixture and kara boondi ------------------------------ */

function leafGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.009);
  s.quadraticCurveTo(0.005, 0, 0, 0.009);
  s.quadraticCurveTo(-0.005, 0, 0, -0.009);
  const g = new THREE.ShapeGeometry(s, 6);
  g.rotateX(-Math.PI / 2);
  return g;
}

type Bit = { geo: THREE.BufferGeometry; mat: THREE.Material; colors: number[]; share: number; reach?: number };

/** A tray heaped high with small fried bits, the mix set by `bits`. */
function heap(bits: Bit[], total: number, seed: number) {
  const g = bakeryTray(0.03);
  const r = rng(seed);
  const hw = TRAY_W / 2 - 0.012, hd = TRAY_D / 2 - 0.012, peak = 0.085;
  for (const b of bits) {
    const n = Math.round(total * b.share * (0.55 + 0.45 * detail));
    const mats: THREE.Matrix4[] = [];
    const cols: THREE.Color[] = [];
    const reach = b.reach ?? 0.004;
    for (let i = 0; i < n; i++) {
      const x = (r() * 2 - 1) * (hw - reach), z = (r() * 2 - 1) * (hd - reach);
      const h = peak * Math.sqrt(Math.max(0, (1 - (x / hw) ** 2) * (1 - (z / hd) ** 2)));
      const y = 0.01 + Math.max(0.004, h * (0.82 + 0.18 * r()));
      mats.push(M(new THREE.Vector3(x, y, z), randQ(r), new THREE.Vector3(1, 1, 1).multiplyScalar(0.8 + r() * 0.4)));
      cols.push(jitterColor(b.colors[Math.floor(r() * b.colors.length)], r, 0.1));
    }
    g.add(instanced(b.geo, b.mat, mats, cols));
  }
  return g;
}

const fried = (rough = 0.55) => new THREE.MeshPhysicalMaterial({ roughness: rough, clearcoat: 0.3, clearcoatRoughness: 0.5 });

export function mixture() {
  const sev = new THREE.CylinderGeometry(0.0017, 0.0017, 0.024, 6);
  const boondi = new THREE.IcosahedronGeometry(0.0034, 1);
  const peanut = new THREE.SphereGeometry(0.0052, 12, 8);
  peanut.scale(1.35, 0.85, 0.85);
  const dal = new THREE.CylinderGeometry(0.0034, 0.0034, 0.0014, 10);
  return heap(
    [
      { geo: sev, mat: fried(), colors: [0xe08a1c, 0xd0781a, 0xeaa030], share: 0.42, reach: 0.012 },
      { geo: boondi, mat: fried(), colors: [0xe0701a, 0xcc5a18], share: 0.22 },
      { geo: peanut, mat: fried(0.5), colors: [0xc89a62, 0x8f3d24, 0xb07040], share: 0.14 },
      { geo: dal, mat: fried(), colors: [0xf0c24a, 0xe8b23a], share: 0.14 },
      { geo: leafGeometry(), mat: new THREE.MeshStandardMaterial({ roughness: 0.4, side: THREE.DoubleSide }), colors: [0x2f4a1c, 0x3a5a20], share: 0.08 },
    ],
    4400,
    31,
  );
}

export function karaBoondi() {
  const boondi = new THREE.IcosahedronGeometry(0.0039, 1);
  const peanut = new THREE.SphereGeometry(0.0052, 12, 8);
  peanut.scale(1.35, 0.85, 0.85);
  return heap(
    [
      { geo: boondi, mat: fried(0.5), colors: [0xb83c10, 0xc8501a, 0xa8340e, 0xd0661e], share: 0.84 },
      { geo: peanut, mat: fried(0.5), colors: [0xb07a48, 0x7a3020], share: 0.08 },
      { geo: leafGeometry(), mat: new THREE.MeshStandardMaterial({ roughness: 0.4, side: THREE.DoubleSide }), colors: [0x2f4a1c, 0x3a5a20], share: 0.08 },
    ],
    5200,
    37,
  );
}

const BUILD: Record<SweetId, () => THREE.Group> = {
  jalebi,
  "gulab-jamun": gulabJamun,
  laddu,
  rasmalai,
  mixture,
  "kara-boondi": karaBoondi,
};

/** Each tray is built once per detail level; repeats are clones sharing its geometry and materials. */
const built = new Map<string, THREE.Group>();
export const SWEETS = Object.fromEntries(
  (Object.keys(BUILD) as SweetId[]).map((id) => [
    id,
    () => {
      const key = `${id}@${detail}`;
      if (!built.has(key)) built.set(key, BUILD[id]());
      return built.get(key)!.clone();
    },
  ]),
) as Record<SweetId, () => THREE.Group>;

/* ------------------------------ Glass showcase ------------------------------ */

export type ShowcaseOpts = {
  base?: number; // cabinet height under the glass: 0.88 for a floor counter, ~0.1 on a countertop
  lights?: number; // warm lights inside the case
  glassR?: number; // radius of the curved front glass
  depth?: number; // front to back
};

/**
 * A sweet-shop display case: red lacquered cabinet with a gold strip, a curved
 * front glass, flat top glass, glass ends and a warm LED strip, holding trays
 * tilted towards the customer. Faces +z. Returns the group; length runs along x.
 */
export function showcase(len: number, ids: SweetId[], o: ShowcaseOpts = {}) {
  const g = new THREE.Group();
  const BASE = o.base ?? 0.88;
  const D = o.depth ?? 0.6;
  const R = o.glassR ?? 0.3;
  const red = new THREE.MeshPhysicalMaterial({ color: 0xb30a06, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x24140e, roughness: 0.6 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.28 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xeaf6f2, transparent: true, opacity: 0.06, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0,
    side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2.2,
  });
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    b.castShadow = b.receiveShadow = true;
    g.add(b);
    return b;
  };

  // Cabinet: dark body, red front panel, gold strip and kick plate.
  box(len, BASE, D, dark, 0, BASE / 2, 0);
  if (BASE > 0.2) {
    box(len - 0.04, BASE - 0.16, 0.01, red, 0, BASE / 2 + 0.04, D / 2 + 0.005);
    box(len - 0.04, 0.018, 0.014, gold, 0, BASE - 0.05, D / 2 + 0.008);
    box(len, 0.08, 0.02, new THREE.MeshStandardMaterial({ color: 0x0d0908, roughness: 0.5 }), 0, 0.04, D / 2 - 0.02);
  } else {
    box(len - 0.01, BASE - 0.02, 0.008, red, 0, BASE / 2, D / 2 + 0.004);
    box(len - 0.01, 0.01, 0.012, gold, 0, BASE - 0.012, D / 2 + 0.007);
  }
  // Display floor: brushed steel.
  box(len - 0.03, 0.008, D - 0.03, new THREE.MeshStandardMaterial({ color: 0x9a9aa0, metalness: 1, roughness: 0.5 }), 0, BASE + 0.004, 0);

  // Curved front glass: a quarter cylinder from the front edge up to the top.
  const curve = new THREE.CylinderGeometry(R, R, len - 0.01, 32, 1, true, 0, Math.PI / 2);
  curve.rotateZ(Math.PI / 2);
  const front = new THREE.Mesh(curve, glass);
  front.position.set(0, BASE, D / 2 - R);
  front.renderOrder = 2;
  g.add(front);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.01, D - R), glass);
  top.rotation.x = -Math.PI / 2;
  top.position.set(0, BASE + R, -R / 2);
  top.renderOrder = 2;
  g.add(top);
  // Glass ends shaped to the curve, and sliding glass at the back.
  const side = new THREE.Shape();
  side.moveTo(-D / 2, 0);
  side.lineTo(D / 2 - R, 0);
  side.absarc(D / 2 - R, 0, R, 0, Math.PI / 2, false);
  side.lineTo(-D / 2, R);
  side.lineTo(-D / 2, 0);
  for (const sx of [-1, 1]) {
    const sg = new THREE.ShapeGeometry(side, 16);
    sg.rotateY(-Math.PI / 2);
    const m = new THREE.Mesh(sg, glass);
    m.position.set((sx * (len - 0.01)) / 2, BASE, 0);
    m.renderOrder = 2;
    g.add(m);
  }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.01, R), glass);
  back.position.set(0, BASE + R / 2, -D / 2);
  back.renderOrder = 2;
  g.add(back);

  // Gold trim along the glass edges.
  box(len, 0.01, 0.012, gold, 0, BASE + R, D / 2 - R);
  box(len, 0.01, 0.012, gold, 0, BASE + R, -D / 2);
  box(len, 0.012, 0.014, gold, 0, BASE + 0.006, D / 2);
  for (const sx of [-1, 1]) box(0.012, R, 0.012, gold, (sx * len) / 2, BASE + R / 2, -D / 2);

  // Warm LED strip under the top glass, and the light it gives.
  const led = new THREE.Mesh(new THREE.BoxGeometry(len - 0.05, 0.006, 0.018), new THREE.MeshBasicMaterial({ color: 0xfff1d6 }));
  led.position.set(0, BASE + R - 0.008, D / 2 - R - 0.02);
  g.add(led);
  const nl = o.lights ?? Math.max(1, Math.round(len / 0.8));
  for (let i = 0; i < nl; i++) {
    const l = new THREE.PointLight(0xffe6c0, (0.5 + 0.6 * len) / nl, 0.9, 1.6);
    l.position.set(((i + 0.5) / nl - 0.5) * len, BASE + R - 0.05, D / 2 - R - 0.04);
    g.add(l);
  }

  // Trays, tilted a little towards the customer.
  const n = ids.length;
  const step = (len - 0.04) / n;
  const fit = Math.min(1, (step - 0.02) / TRAY_W);
  ids.forEach((id, i) => {
    const t = SWEETS[id]();
    t.scale.setScalar(fit);
    t.position.set(-len / 2 + 0.02 + step * (i + 0.5), BASE + 0.008 + 0.014, D > 0.45 ? -0.02 : -0.03);
    t.rotation.x = 0.12;
    g.add(t);
  });
  return g;
}
