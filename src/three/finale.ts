// The two late scenes, sharing one renderer:
//  - the cake room: chocolate poured onto a spinning cake, a splash, ganache
//    dripping down the sides, then a reel-style turntable of three cakes;
//  - the exit: start inside the sweet shop at the counter, walk out through the
//    door, turn round on the street and land on the lit sign with the logo.
// Both are driven by a scroll progress p in [0, 1] from FinaleStage.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Tier } from "@/lib/tier";
import { lerp, ramp, smooth } from "./timeline";
import { radialTexture, rng } from "./procedural";
import { setSweetDetail, showcase } from "./sweets";

const choc = () => new THREE.MeshPhysicalMaterial({ color: 0x2a1006, roughness: 0.13, clearcoat: 1, clearcoatRoughness: 0.04 });
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ================================ Cake room ================================ */

const STAND_TOP = 0.085;
const CR = 0.11; // cake radius
const CH = 0.09; // cake height
const TOP = STAND_TOP + CH;
const RING = 0.42;

/** 1 for the first cake, 2 and 3 as the turntable comes round. */
export const cakeIndexAt = (p: number) => (p < 0.67 ? 0 : p < 0.87 ? 1 : 2);
/** Which caption is showing: 0 intro, 1 pour, 2 drip, then 3 + cake index. */
export const cakeStepAt = (p: number) => (p < 0.14 ? 0 : p < 0.3 ? 1 : p < 0.5 ? 2 : 3 + cakeIndexAt(p));

function cakeStand() {
  const pts = [
    [0, 0], [0.075, 0], [0.078, 0.004], [0.05, 0.012], [0.02, 0.022], [0.016, 0.06], [0.03, 0.072],
    [0.14, 0.076], [0.15, 0.082], [0.145, 0.085], [0, 0.085],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 96), new THREE.MeshPhysicalMaterial({ color: 0xf4f1ec, roughness: 0.18, clearcoat: 0.7 }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

class Drips {
  mesh: THREE.Mesh;
  private len: Float32Array;
  private A = 200;
  private V = 22;
  private last = -1;
  constructor(seed: number) {
    const r = rng(seed);
    const drips = Array.from({ length: 28 }, () => ({ a: r() * Math.PI * 2, L: 0.012 + Math.pow(r(), 1.6) * 0.05, w: 0.03 + r() * 0.035 }));
    this.len = new Float32Array(this.A + 1);
    for (let i = 0; i <= this.A; i++) {
      const a = (i / this.A) * Math.PI * 2;
      let L = 0.004;
      for (const d of drips) {
        let da = Math.abs(a - d.a);
        da = Math.min(da, Math.PI * 2 - da);
        if (da < d.w) L = Math.max(L, d.L * Math.sqrt(1 - (da / d.w) ** 2)); // rounded U-shaped ends
      }
      this.len[i] = L;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((this.A + 1) * this.V * 3), 3));
    const idx: number[] = [];
    for (let i = 0; i < this.A; i++)
      for (let j = 0; j < this.V - 1; j++) {
        const a = i * this.V + j, b = (i + 1) * this.V + j;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    geo.setIndex(idx);
    const mat = choc();
    mat.side = THREE.DoubleSide;
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.update(0);
  }
  update(grow: number) {
    if (Math.abs(grow - this.last) < 0.002) return;
    this.last = grow;
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= this.A; i++) {
      const a = (i / this.A) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const L = this.len[i] * grow;
      for (let j = 0; j < this.V; j++) {
        let rr: number, y: number;
        if (j === 0) { rr = CR - 0.008; y = TOP + 0.0035; }
        else if (j === 1) { rr = CR + 0.0012; y = TOP + 0.003; }
        else {
          const v = (j - 2) / (this.V - 3);
          y = TOP - v * (0.004 + L);
          rr = CR + 0.0024 + 0.0018 * smooth((v - 0.75) / 0.25) * Math.min(1, L / 0.012);
        }
        pos.setXYZ(i * this.V + j, c * rr, y, s * rr);
      }
    }
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
}

function truffleCake() {
  const g = new THREE.Group();
  g.add(cakeStand());
  const body = new THREE.CylinderGeometry(CR, CR, CH, 128, 24);
  const pos = body.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
    const rad = Math.hypot(x, z);
    if (rad > CR * 0.99) {
      const k = 1 + (Math.sin(y * 420) * 0.0007) / CR; // spatula lines
      pos.setX(i, x * k);
      pos.setZ(i, z * k);
    }
  }
  body.computeVertexNormals();
  body.translate(0, STAND_TOP + CH / 2, 0);
  const cake = new THREE.Mesh(body, new THREE.MeshStandardMaterial({ color: 0x3a180b, roughness: 0.62 }));
  cake.castShadow = cake.receiveShadow = true;
  g.add(cake);
  return g;
}

class CakeScene {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
  private ring = new THREE.Group();
  private members: THREE.Group[] = [];
  private truffle = truffleCake();
  private drips = new Drips(17);
  private pool: THREE.Mesh;
  private stream: THREE.Mesh;
  private streamU = { uTime: { value: 0 } };
  private drops: THREE.InstancedMesh;
  private dropData: { a: number; vh: number; vu: number; s: number; r0: number }[] = [];
  private floaters: THREE.InstancedMesh;
  private cherries = new THREE.Group();
  private tmp = new THREE.Object3D();

  constructor(tier: Tier) {
    const s = this.scene;
    s.add(new THREE.HemisphereLight(0xfff0e0, 0x200805, 0.5));
    const key = new THREE.SpotLight(0xfff1e0, 7, 4, 0.6, 0.7, 2);
    key.position.set(-0.6, 1.1, 0.8);
    key.castShadow = tier.shadows;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0004;
    s.add(key);
    const rimL = new THREE.DirectionalLight(0xff2a14, 2.6);
    rimL.position.set(-1, 0.5, -1);
    const rimR = new THREE.DirectionalLight(0xff3a20, 2.2);
    rimR.position.set(1, 0.35, -0.9);
    s.add(rimL, rimR);
    const catcher = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.ShadowMaterial({ opacity: 0.45 }));
    catcher.rotation.x = -Math.PI / 2;
    catcher.receiveShadow = true;
    s.add(catcher);

    // Turntable: member 0 (the truffle cake) starts at the origin, facing the camera.
    this.ring.position.z = -RING;
    s.add(this.ring);
    const m0 = new THREE.Group();
    m0.add(this.truffle, this.drips.mesh, this.cherries);
    const poolM = choc();
    poolM.roughness = 0.3;
    poolM.envMapIntensity = 0.08;
    poolM.clearcoatRoughness = 0.25;
    poolM.color.set(0x1e0a04);
    this.pool = new THREE.Mesh(new THREE.CircleGeometry(CR + 0.0025, 96), poolM);
    this.pool.rotation.x = -Math.PI / 2;
    this.pool.position.y = TOP + 0.0032;
    m0.add(this.pool);
    this.members.push(m0);
    for (let k = 1; k < 3; k++) {
      const m = new THREE.Group();
      m.add(cakeStand());
      this.members.push(m);
    }
    this.members.forEach((m, k) => {
      const th = (k * Math.PI * 2) / 3;
      m.position.set(Math.sin(th) * RING, 0, Math.cos(th) * RING);
      this.ring.add(m);
    });

    // Cherries and chocolate shards that land once the ganache has set.
    const r = rng(41);
    const cherryM = new THREE.MeshPhysicalMaterial({ color: 0x7a0208, roughness: 0.12, clearcoat: 1 });
    const stemM = new THREE.MeshStandardMaterial({ color: 0x4a6a1e, roughness: 0.6 });
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Group();
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 24, 16), cherryM);
      ball.scale.y = 0.92;
      ball.castShadow = true;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0011, 0.03, 6), stemM);
      stem.position.set(0.004, 0.022, 0);
      stem.rotation.z = -0.3;
      c.add(ball, stem);
      const a = (i / 6) * Math.PI * 2 + 0.3;
      c.userData = { x: Math.cos(a) * 0.072, z: Math.sin(a) * 0.072, d: r() * 0.05 };
      this.cherries.add(c);
    }
    const shardM = choc();
    for (let i = 0; i < 4; i++) {
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.045 - i * 0.005, 0.035, 0.002), shardM);
      sh.position.set((r() - 0.5) * 0.02, TOP + 0.018, (r() - 0.5) * 0.02);
      sh.rotation.set((r() - 0.5) * 0.5, r() * 3, (r() - 0.5) * 0.6);
      sh.userData = { shard: true, y: sh.position.y };
      this.cherries.add(sh);
    }

    // The pour.
    const sg = new THREE.CylinderGeometry(0.0072, 0.0085, 1, 18, 60, true);
    sg.translate(0, -0.5, 0);
    const sm = choc();
    sm.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.streamU.uTime;
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.x += sin(position.y*28.0 + uTime*7.0)*0.0018; transformed.z += cos(position.y*21.0 + uTime*5.0)*0.0012;");
    };
    sm.customProgramCacheKey = () => "stream";
    this.stream = new THREE.Mesh(sg, sm);
    this.stream.frustumCulled = false;
    m0.add(this.stream);

    // Splash droplets: a crown plus a spray.
    const n = Math.round(90 * Math.max(0.5, tier.particles || 0.5));
    for (let i = 0; i < n; i++) {
      const crown = i < 30;
      this.dropData.push({
        a: crown ? (i / 30) * Math.PI * 2 : r() * Math.PI * 2,
        vh: crown ? 0.1 + r() * 0.05 : 0.15 + r() * 0.5,
        vu: crown ? 0.55 + r() * 0.15 : 0.45 + r() * 0.7,
        s: crown ? 0.0045 + r() * 0.002 : 0.0025 + r() * 0.0055,
        r0: crown ? 0.024 : r() * 0.015,
      });
    }
    this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), choc(), n);
    this.drops.frustumCulled = false;
    this.drops.castShadow = true;
    m0.add(this.drops);
    this.floaters = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), choc(), 12);
    this.floaters.frustumCulled = false;
    s.add(this.floaters);
  }

  addModels(strawberry: THREE.Object3D, carrot: THREE.Object3D) {
    strawberry.position.y = STAND_TOP;
    carrot.position.y = STAND_TOP;
    strawberry.scale.setScalar(0.95);
    this.members[1].add(strawberry);
    this.members[2].add(carrot);
  }

  frame(p: number, time: number, aspect: number) {
    // Turntable: two snappy reel turns once the first cake is finished.
    const turn = smooth(ramp(p, 0.6, 0.7)) + smooth(ramp(p, 0.8, 0.9));
    this.ring.rotation.y = -turn * ((Math.PI * 2) / 3);
    this.members.forEach((m, k) => {
      if (k > 0) m.scale.setScalar(Math.max(0.0001, ramp(p, 0.5, 0.6)));
      m.rotation.y = (k === 0 ? p * 9 : p * 6) + time * 0.12 + turn * ((Math.PI * 2) / 3);
    });

    // Pour: the head of the stream falls, then the tail lifts off.
    this.streamU.uTime.value = time;
    const headY = lerp(TOP + 0.9, TOP, ramp(p, 0.12, 0.19));
    const tailY = lerp(TOP + 0.9, TOP, ramp(p, 0.34, 0.42));
    const len = Math.max(0.0001, tailY - headY);
    this.stream.visible = p > 0.115 && p < 0.42;
    this.stream.position.y = tailY;
    this.stream.scale.y = len;

    // Ganache spreads out from the centre, then drips down the sides.
    const fill = ramp(p, 0.18, 0.3);
    this.pool.scale.setScalar(Math.max(0.0001, fill));
    this.pool.visible = fill > 0.001;
    this.drips.mesh.visible = p > 0.27;
    this.drips.update(ramp(p, 0.27, 0.5));

    // Splash: ballistic droplets from the impact point, in slow motion.
    const tau = (p - 0.19) * 3.4;
    const g = 2.4;
    this.dropData.forEach((d, i) => {
      let show = tau > 0 && tau < 1.2;
      if (show) {
        const vx = Math.cos(d.a) * d.vh, vz = Math.sin(d.a) * d.vh, vy = d.vu - g * tau;
        const y = TOP + 0.004 + d.vu * tau - 0.5 * g * tau * tau;
        show = y > TOP + 0.002;
        if (show) {
          this.tmp.position.set(Math.cos(d.a) * d.r0 + vx * tau, y, Math.sin(d.a) * d.r0 + vz * tau);
          const vel = V3(vx, vy, vz);
          this.tmp.quaternion.setFromUnitVectors(V3(0, 1, 0), vel.clone().normalize());
          const sh = d.s * (1 - 0.4 * Math.min(1, tau));
          this.tmp.scale.set(sh, sh * (1 + vel.length() * 1.6), sh);
        }
      }
      if (!show) this.tmp.scale.setScalar(0);
      this.tmp.updateMatrix();
      this.drops.setMatrixAt(i, this.tmp.matrix);
    });
    this.drops.instanceMatrix.needsUpdate = true;

    // Slow drops floating in the air around the cake, like a studio ad.
    const float = 1 - ramp(p, 0.5, 0.58);
    for (let i = 0; i < 12; i++) {
      const a = i * 0.52 + time * 0.08 * (i % 2 ? 1 : -1);
      const rr = 0.2 + (i % 4) * 0.045;
      this.tmp.position.set(Math.cos(a) * rr, 0.1 + ((i * 37) % 23) / 100 + Math.sin(time * 0.6 + i) * 0.01, Math.sin(a) * rr - 0.04);
      this.tmp.quaternion.identity();
      this.tmp.scale.setScalar((0.003 + (i % 3) * 0.0025) * float);
      this.tmp.updateMatrix();
      this.floaters.setMatrixAt(i, this.tmp.matrix);
    }
    this.floaters.instanceMatrix.needsUpdate = true;

    // Toppings drop in one after another.
    this.cherries.children.forEach((c, i) => {
      const k = ramp(p, 0.42 + i * 0.012, 0.47 + i * 0.012);
      if (c.userData.shard) {
        c.scale.setScalar(Math.max(0.0001, k));
        return;
      }
      c.visible = k > 0;
      c.position.set(c.userData.x, lerp(TOP + 0.35, TOP + 0.014, 1 - (1 - k) * (1 - k)), c.userData.z);
    });

    // Camera: reel-style moves, close for the splash, wide for the turntable.
    const keys: [number, THREE.Vector3, THREE.Vector3][] = [
      [0, V3(0, 0.33, 0.64), V3(0, 0.15, 0)],
      [0.2, V3(0.04, 0.37, 0.4), V3(0, 0.2, 0)],
      [0.38, V3(0.26, 0.24, 0.44), V3(0, 0.16, 0)],
      [0.52, V3(-0.05, 0.3, 0.62), V3(0, 0.15, 0)],
      [0.62, V3(0, 0.33, 0.8), V3(0, 0.15, -0.04)],
      [1, V3(0, 0.33, 0.8), V3(0, 0.15, -0.04)],
    ];
    let k = 0;
    while (k < keys.length - 2 && p > keys[k + 1][0]) k++;
    const f = smooth((p - keys[k][0]) / (keys[k + 1][0] - keys[k][0]));
    const pos = keys[k][1].clone().lerp(keys[k + 1][1], f);
    const tgt = keys[k][2].clone().lerp(keys[k + 1][2], f);
    if (aspect < 1) pos.sub(tgt).multiplyScalar(Math.min(2.5, 1.0 / aspect)).add(tgt);
    this.camera.position.copy(pos);
    this.camera.lookAt(tgt);
    // Portrait: lift the cake into the gap between the title and the captions.
    const { w, h } = { w: 1000, h: 1000 / aspect };
    if (aspect < 1) this.camera.setViewOffset(w, h, 0, h * 0.06, w, h);
    else this.camera.clearViewOffset();
  }
}

/* ================================ Sweet shop ================================ */

function stripes() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const x = c.getContext("2d")!;
  for (let i = 0; i < 16; i++) {
    x.fillStyle = i % 2 ? "#f3eadb" : "#d40a05";
    x.fillRect(i * 32, 0, 32, 256);
  }
  // Scalloped bottom edge.
  x.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 16; i++) {
    x.beginPath();
    x.arc(i * 32 + 16, 256, 16, Math.PI, 0, true);
    x.rect(i * 32, 232, 32, 24);
    x.fill();
  }
  x.globalCompositeOperation = "destination-over";
  for (let i = 0; i < 16; i++) {
    x.fillStyle = i % 2 ? "#f3eadb" : "#d40a05";
    x.beginPath();
    x.arc(i * 32 + 16, 232, 16, 0, Math.PI);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function tiles() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      x.fillStyle = (i + j) % 2 ? "#1c1714" : "#e9e2d6";
      x.fillRect(i * 64, j * 64, 64, 64);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

type ShopKey = [number, THREE.Vector3, number, number]; // p, position, yaw, pitch

class ShopScene {
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(50, 1, 0.05, 60);
  private sign: THREE.MeshBasicMaterial | null = null;
  private signGlow: THREE.MeshBasicMaterial;
  private bulbs: THREE.PointLight[] = [];
  private keys: ShopKey[] = [
    [0, V3(1.1, 1.75, -1.95), Math.PI, -0.5], // behind the showcase, over the trays, street beyond
    [0.26, V3(-0.8, 1.6, -2.3), Math.PI, -0.14], // at the open doorway between the showcases
    [0.44, V3(-0.8, 1.55, 0.8), Math.PI, 0], // out onto the pavement
    [0.6, V3(-0.6, 1.6, 3.0), Math.PI * 1.5, 0.08],
    [0.78, V3(0, 1.6, 6.6), Math.PI * 2, 0.15],
    [1, V3(0, 2.6, 5.8), Math.PI * 2, 0.17],
  ];

  constructor(tier: Tier, wood: THREE.Texture) {
    const s = this.scene;
    s.background = new THREE.Color(0x0a0a10);
    s.fog = new THREE.Fog(0x0a0a10, 8, 22);
    s.add(new THREE.HemisphereLight(0x8090c0, 0x140c08, 0.35));

    const woodM = new THREE.MeshStandardMaterial({ map: wood, color: 0x7a5038, roughness: 0.55 });
    const plaster = new THREE.MeshStandardMaterial({ color: 0xd8c6a6, roughness: 0.92 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x15110f, roughness: 0.9 });

    // Open shopfront: the shutter is up, one wide opening across the front.
    const f = new THREE.Shape();
    f.moveTo(-3.2, 0);
    f.lineTo(3.2, 0);
    f.lineTo(3.2, 4.6);
    f.lineTo(-3.2, 4.6);
    f.lineTo(-3.2, 0);
    const opening = new THREE.Path();
    opening.moveTo(-2.95, 0); opening.lineTo(2.95, 0); opening.lineTo(2.95, 2.85); opening.lineTo(-2.95, 2.85); opening.lineTo(-2.95, 0);
    f.holes.push(opening);
    const facade = new THREE.Mesh(new THREE.ExtrudeGeometry(f, { depth: 0.25, bevelEnabled: false }), plaster);
    facade.position.z = -0.25;
    s.add(facade);
    // Frames.
    const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, y, z);
      s.add(b);
      return b;
    };
    // Wooden pillars and beam framing the opening, a rolled-up shutter, a low step.
    box(0.14, 2.85, 0.32, woodM, -2.95, 1.425, -0.1);
    box(0.14, 2.85, 0.32, woodM, 2.95, 1.425, -0.1);
    box(6.04, 0.12, 0.32, woodM, 0, 2.85, -0.1);
    const shutter = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 5.9, 24), new THREE.MeshStandardMaterial({ color: 0x6a6a70, metalness: 0.8, roughness: 0.45 }));
    shutter.rotation.z = Math.PI / 2;
    shutter.position.set(0, 2.68, -0.2);
    s.add(shutter);
    box(6.2, 0.08, 0.5, new THREE.MeshStandardMaterial({ color: 0x3a332e, roughness: 0.8 }), 0, 0.04, 0.1);

    // Glass showcases full of trays, either side of the open doorway.
    setSweetDetail(tier.mobile ? 0.45 : 0.8);
    const lights = tier.mobile ? 1 : undefined;
    const left = showcase(1.55, ["jalebi", "laddu", "gulab-jamun", "rasmalai"], { lights });
    left.position.set(-2.12, 0, -0.68);
    const right = showcase(3.05, ["rasmalai", "mixture", "kara-boondi", "jalebi", "laddu", "gulab-jamun"], { lights });
    right.position.set(1.3, 0, -0.68);
    s.add(left, right);

    // Signboard with the logo, lit from above.
    box(4.6, 1.3, 0.14, woodM, 0, 3.6, 0.07);
    box(4.7, 0.05, 0.18, gold, 0, 4.27, 0.08);
    box(4.7, 0.05, 0.18, gold, 0, 2.93, 0.08);
    this.signGlow = new THREE.MeshBasicMaterial({ map: radialTexture([[0, "rgba(255,40,20,0.8)"], [1, "rgba(255,0,0,0)"]]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.4 });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), this.signGlow);
    glow.position.set(0, 3.6, 0.15);
    s.add(glow);
    new THREE.TextureLoader().load("/logo.webp", (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      this.sign = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false });
      const logo = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.19), this.sign);
      logo.position.set(0, 3.6, 0.16);
      s.add(logo);
    });
    for (const x of [-1.6, 0, 1.6]) {
      const lamp = new THREE.SpotLight(0xfff0d8, 9, 3, 0.7, 0.6, 1.6);
      lamp.position.set(x, 4.5, 0.9);
      lamp.target.position.set(x, 3.5, 0);
      s.add(lamp, lamp.target);
      box(0.12, 0.05, 0.12, dark, x, 4.5, 0.9);
    }

    // Striped awning across the whole front.
    const awTex = stripes();
    awTex.wrapS = THREE.RepeatWrapping;
    awTex.repeat.x = 2.3;
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.95), new THREE.MeshStandardMaterial({ map: awTex, side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.8 }));
    aw.position.set(0, 2.62, 0.42);
    aw.rotation.x = -0.95;
    s.add(aw);

    // Marigold toran across the opening: a sagging string with short hanging strands.
    const r = rng(77);
    const fm: THREE.Matrix4[] = [];
    const fc: THREE.Color[] = [];
    const flower = (x: number, y: number, z: number) => {
      fm.push(new THREE.Matrix4().compose(V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(r() * 6, r() * 6, 0)), V3(1, 1, 1).multiplyScalar(0.8 + r() * 0.4)));
      fc.push(new THREE.Color(r() < 0.5 ? 0xff8c00 : 0xffb400));
    };
    for (let i = 0; i <= 110; i++) {
      const k = i / 110;
      flower(-2.9 + k * 5.8, 2.74 - Math.sin(k * Math.PI * 3) ** 2 * 0.12, 0.12);
    }
    for (let j = 0; j < 17; j++) for (let i = 0; i < 4; i++) flower(-2.72 + j * 0.34, 2.66 - Math.sin(((j + 0.5) / 17) * Math.PI * 3) ** 2 * 0.1 - i * 0.055, 0.12);
    const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.03, 1), new THREE.MeshStandardMaterial({ roughness: 0.8 }), fm.length);
    fm.forEach((m, i) => flowers.setMatrixAt(i, m));
    fc.forEach((c, i) => flowers.setColorAt(i, c));
    s.add(flowers);

    // Street and neighbours.
    const street = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: 0x141312, roughness: 0.7, metalness: 0.05 }));
    street.rotation.x = -Math.PI / 2;
    street.position.set(0, -0.001, 15);
    s.add(street);
    box(40, 0.18, 1.6, new THREE.MeshStandardMaterial({ color: 0x3a3530, roughness: 0.9 }), 0, 0.09, 0.8);
    for (const sx of [-1, 1]) {
      box(8, 6, 1, dark, sx * 7.2, 3, -0.5);
      for (let i = 0; i < 6; i++) {
        const w = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1), new THREE.MeshBasicMaterial({ color: r() < 0.5 ? 0x3a2a18 : 0xffc070 }));
        w.position.set(sx * (4.4 + (i % 3) * 2.2), 2.2 + Math.floor(i / 3) * 2, 0.01);
        s.add(w);
      }
    }
    // Across the road: a row of dark buildings with lit windows and two lamps.
    for (let i = 0; i < 5; i++) {
      const bw = 3 + r() * 2, bh = 5 + r() * 5;
      const x = -9 + i * 4.6;
      box(bw, bh, 2, dark, x, bh / 2, 12);
      for (let w = 0; w < 6; w++) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), new THREE.MeshBasicMaterial({ color: r() < 0.55 ? 0xffc070 : 0x2a2018 }));
        win.position.set(x - bw / 2 + 0.6 + (w % 3) * (bw / 3), 1.6 + Math.floor(w / 3) * 2.2, 10.99);
        win.rotation.y = Math.PI;
        s.add(win);
      }
    }
    for (const lx of [-4.5, 4.5]) {
      box(0.08, 4.2, 0.08, dark, lx, 2.1, 9.6);
      const l = new THREE.PointLight(0xffb870, 8, 10, 1.6);
      l.position.set(lx, 4.2, 9.4);
      s.add(l);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe0a8 }));
      bulb.position.copy(l.position);
      s.add(bulb);
    }
    const streetLamp = new THREE.PointLight(0xffc890, 12, 14, 1.4);
    streetLamp.position.set(4.6, 4.2, 3.2);
    s.add(streetLamp);

    // Interior: tiled floor, warm walls, a counter of sweets, jars on shelves.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4), new THREE.MeshStandardMaterial({ map: tiles(), roughness: 0.3 }));
    (floor.material as THREE.MeshStandardMaterial).map!.repeat.set(4, 2.5);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.001, -2.25);
    s.add(floor);
    // Back wall, side walls and ceiling; the front is the facade itself.
    const wallM = new THREE.MeshStandardMaterial({ color: 0xe9d6b6, roughness: 0.9 });
    const plane = (w: number, h: number, x: number, y: number, z: number, ry: number, rx = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallM);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, 0);
      s.add(m);
    };
    plane(6.4, 3.8, 0, 1.9, -4.25, 0);
    plane(4, 3.8, -3.2, 1.9, -2.25, Math.PI / 2);
    plane(4, 3.8, 3.2, 1.9, -2.25, -Math.PI / 2);
    plane(6.4, 4, 0, 3.8, -2.25, 0, Math.PI / 2);
    box(3.6, 0.9, 0.7, woodM, 0.15, 0.45, -2.55);
    box(3.7, 0.04, 0.8, gold, 0.15, 0.92, -2.55);
    for (let row = 0; row < 3; row++) {
      box(3.8, 0.04, 0.3, woodM, 0.15, 1.55 + row * 0.5, -4.05);
      for (let j = 0; j < 9; j++) {
        const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 20), new THREE.MeshStandardMaterial({ color: [0xe8a020, 0xd65a18, 0xf0d070, 0x8a4a20][(row + j) % 4], roughness: 0.4 }));
        jar.position.set(-1.6 + j * 0.42, 1.72 + row * 0.5, -4.05);
        s.add(jar);
      }
    }
    for (const x of [-1.6, 0, 1.6]) {
      const l = new THREE.PointLight(0xffd8a0, 5, 6, 1.6);
      l.position.set(x, 3.2, -2.0);
      this.bulbs.push(l);
      s.add(l);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff2d0 }));
      bulb.position.copy(l.position);
      s.add(bulb);
      box(0.01, 0.6, 0.01, dark, x, 3.5, -2.0);
    }
    if (tier.mobile) this.bulbs.slice(1, 2).forEach((b) => (b.intensity = 8));
  }

  frame(p: number, time: number, aspect: number) {
    const ks = this.keys;
    let k = 0;
    while (k < ks.length - 2 && p > ks[k + 1][0]) k++;
    const f = smooth((p - ks[k][0]) / (ks[k + 1][0] - ks[k][0]));
    const cam = this.camera;
    cam.position.copy(ks[k][1]).lerp(ks[k + 1][1], f);
    cam.rotation.order = "YXZ";
    cam.rotation.set(lerp(ks[k][3], ks[k + 1][3], f), lerp(ks[k][2], ks[k + 1][2], f), 0);
    cam.fov = aspect < 1 ? 64 : 50;
    cam.updateProjectionMatrix();
    // The sign warms up as it comes into view.
    this.signGlow.opacity = (0.15 + 0.4 * ramp(p, 0.62, 0.9)) * (0.95 + 0.05 * Math.sin(time * 3));
  }
}

/* ================================ Shared renderer ================================ */

export class Finale {
  private renderer: THREE.WebGLRenderer;
  private cake: CakeScene;
  private shop: ShopScene | null = null;
  private tier: Tier;
  private size = { w: 1, h: 1 };
  private dpr: number;
  private slow = 0;
  private time = 0;

  constructor(canvas: HTMLCanvasElement, tier: Tier) {
    this.tier = tier;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !tier.mobile, alpha: true, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = tier.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.dpr = Math.min(devicePixelRatio, tier.dprCap);
    this.renderer.setPixelRatio(this.dpr);
    const pm = new THREE.PMREMGenerator(this.renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.cake = new CakeScene(tier);
    this.cake.scene.environment = env;
    this.cake.scene.environmentIntensity = 0.55;
    this.envTex = env;
  }
  private envTex: THREE.Texture;

  async load() {
    // Each step yields a frame, so loading never holds up scrolling.
    const breathe = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const dir = this.tier.modelDir;
    const [a, b] = await Promise.all([loader.loadAsync(`${dir}/strawberry_chocolate_cake.glb`), loader.loadAsync(`${dir}/carrot_cake.glb`)]);
    for (const g of [a, b]) g.scene.traverse((o) => ((o as THREE.Mesh).isMesh ? ((o as THREE.Mesh).castShadow = true) : null));
    await breathe();
    this.cake.addModels(a.scene, b.scene);
    await this.renderer.compileAsync(this.cake.scene, this.cake.camera);
    await breathe();
    const wood = new THREE.TextureLoader().load(this.tier.mobile ? "/tex/m/bench-diff.webp" : "/tex/bench-diff.webp");
    wood.colorSpace = THREE.SRGBColorSpace;
    wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
    this.shop = new ShopScene(this.tier, wood);
    this.shop.scene.environment = this.envTex;
    this.shop.scene.environmentIntensity = 0.25;
    await breathe();
    // Compile the shop too, then draw it once while it is still off screen, so its
    // shaders, geometry and textures are on the GPU before the visitor reaches it.
    await this.renderer.compileAsync(this.shop.scene, this.shop.camera);
    // Drawn into a one-pixel scissor so nothing shows over the scene that is on screen.
    const warm = () => {
      if (!this.shop) return;
      this.renderer.setScissorTest(true);
      this.renderer.setScissor(0, 0, 1, 1);
      this.renderer.render(this.shop.scene, this.shop.camera);
      this.renderer.setScissorTest(false);
    };
    if ("requestIdleCallback" in window) requestIdleCallback(warm, { timeout: 1500 });
    else setTimeout(warm, 300);
  }

  resize(w: number, h: number) {
    this.size = { w, h };
    this.renderer.setSize(w, h, false);
    for (const c of [this.cake.camera, this.shop?.camera]) {
      if (!c) continue;
      c.aspect = w / h;
      c.updateProjectionMatrix();
    }
  }

  frame(which: "cake" | "shop", p: number, dt: number) {
    this.time += this.tier.reducedMotion ? dt * 0.3 : dt;
    const aspect = this.size.w / this.size.h;
    if (which === "cake") {
      this.cake.camera.aspect = aspect;
      this.cake.frame(p, this.time, aspect);
      this.cake.camera.updateProjectionMatrix();
      this.renderer.render(this.cake.scene, this.cake.camera);
    } else if (this.shop) {
      this.shop.camera.aspect = aspect;
      this.shop.frame(p, this.time, aspect);
      this.renderer.render(this.shop.scene, this.shop.camera);
    }
    if (dt > 0) {
      this.slow = dt > 1 / 40 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
      if (this.slow > (this.tier.mobile ? 20 : 45) && this.dpr > 1) {
        this.dpr = Math.max(1, this.dpr - 0.25);
        this.renderer.setPixelRatio(this.dpr);
        this.resize(this.size.w, this.size.h);
        this.slow = 0;
      }
    }
  }

  dispose() {
    this.renderer.dispose();
  }
}
