// The bakehouse: one bench in front of a wood-fired oven. The camera travels
// along it as the page scrolls. Plain three.js, no framework, one render loop
// driven by the page (see StoryStage), so nothing renders while it is off screen.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Tier } from "@/lib/tier";
import { KEYS, heatAt, lerp, layersAt, ramp, rawAt, smooth } from "./timeline";
import {
  OVEN_X,
  WALL_Z,
  blobShadow,
  makeDough,
  makeFlour,
  makeLayers,
  makeOven,
  makeParticles,
  makeWheat,
  rawable,
} from "./procedural";

export const BAKES = [
  { id: "croissant", file: "croissant", scale: 1.3 },
  { id: "brioche", file: "hamburger_buns", scale: 1.75 },
  { id: "chocolate", file: "strawberry_chocolate_cake", scale: 1.0 },
  { id: "carrot", file: "carrot_cake", scale: 1.0 },
] as const;

const V = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const BOARD = new THREE.Vector3(1.3, 0.041, 0);
const MOUTH = new THREE.Vector3(OVEN_X, 0.004, WALL_Z + 0.2);
const INSIDE = new THREE.Vector3(OVEN_X, 0.004, WALL_Z - 1.1);
const PLATE = new THREE.Vector3(3.9, 0.017, 0.1);
const STAND = new THREE.Vector3(5.1, 0.05, 0);

export class World {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.02, 30);
  private loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private tier: Tier;
  private size = { w: 1, h: 1 };
  private dpr = 1;
  private slowFrames = 0;
  private time = 0;

  private camP = new THREE.Vector3();
  private camQ = new THREE.Vector3();
  private side = 0;
  private first = true;
  private pointer = new THREE.Vector2();
  private pointerS = new THREE.Vector2();

  private oven!: ReturnType<typeof makeOven>;
  private innerLight = new THREE.PointLight(0xff7a2a, 4, 4, 2);
  private mouthLight = new THREE.PointLight(0xff8a3a, 2, 4.5, 2);
  private dough = makeDough();
  private layers = makeLayers();
  private flour = makeFlour();
  private wheat: THREE.InstancedMesh;
  private story: THREE.Object3D | null = null;
  private heroCroissant: THREE.Object3D | null = null;
  private raw = { value: 1 };
  private dust: ReturnType<typeof makeParticles>;
  private embers: ReturnType<typeof makeParticles>;
  private steam: ReturnType<typeof makeParticles>;

  private bakeModels: (THREE.Object3D | null)[] = BAKES.map(() => null);
  private bakesLoading: Promise<void> | null = null;
  private bakeGroup = new THREE.Group();
  private bakeWant = 0;
  private bakeShown = -1;
  private bakeScale = 0;
  private spin = 0;
  private spinV = 0;

  constructor(canvas: HTMLCanvasElement, tier: Tier) {
    this.tier = tier;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !tier.mobile,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = tier.shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.dpr = Math.min(devicePixelRatio, tier.dprCap);
    this.renderer.setPixelRatio(this.dpr);

    const s = this.scene;
    s.background = new THREE.Color(0x0b0806);
    s.fog = new THREE.Fog(0x0b0806, 2.2, 7.5);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    s.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    s.environmentIntensity = 0.16;
    pmrem.dispose();

    s.add(new THREE.HemisphereLight(0xffd6a8, 0x140c06, 0.35));
    const key = new THREE.SpotLight(0xffe0bd, 26, 9, 0.75, 0.85, 2);
    key.position.set(1.6, 2.5, 1.7);
    key.target.position.set(2.0, 0, -0.1);
    key.castShadow = tier.shadows;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.015;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 6;
    s.add(key, key.target);
    const rim = new THREE.DirectionalLight(0xffb070, 0.5);
    rim.position.set(-2, 1.2, -1.5);
    s.add(rim);
    this.innerLight.position.set(OVEN_X, 0.35, WALL_Z - 1.0);
    this.mouthLight.position.set(OVEN_X, 0.32, WALL_Z + 0.35);
    s.add(this.innerLight, this.mouthLight);

    const k = tier.particles;
    this.wheat = makeWheat(Math.round(44 + 26 * k));
    this.dust = makeParticles({ count: Math.round(320 * k) + 8, origin: [0.55, 0.06, 0.02], spread: [0.22, 0.04, 0.2], rise: 0.22, life: 3.2, size: 0.006, color: 0xfff6e8, swirl: 0.05, soft: 0.8 });
    this.embers = makeParticles({ count: Math.round(260 * k) + 8, origin: [OVEN_X, 0.12, WALL_Z - 0.4], spread: [0.7, 0.2, 0.5], rise: 1.1, life: 3.6, size: 0.012, color: 0xff7a1f, swirl: 0.12, additive: true, soft: 0.15 });
    this.steam = makeParticles({ count: Math.round(70 * k) + 4, origin: [PLATE.x, 0.07, PLATE.z], spread: [0.1, 0.02, 0.06], rise: 0.32, life: 4.5, size: 0.11, color: 0xfff2e2, swirl: 0.04, soft: 1 });
    s.add(this.dust.points, this.embers.points, this.steam.points);
  }

  /** Loads the bench, the story props and the first bake. Resolves when drawable. */
  async load() {
    const tl = new THREE.TextureLoader();
    const texDir = this.tier.mobile ? "/tex/m" : "/tex";
    const tex = (url: string, srgb: boolean, rx: number, ry: number) => {
      const t = tl.load(url.replace("/tex", texDir));
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.anisotropy = 4;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const brick = new THREE.MeshStandardMaterial({
      map: tex("/tex/brick-diff.webp", true, 0.62, 0.62),
      normalMap: tex("/tex/brick-nor.webp", false, 0.62, 0.62),
      roughnessMap: tex("/tex/brick-rough.webp", false, 0.62, 0.62),
      color: 0x6b5446,
    });
    const bench = new THREE.MeshStandardMaterial({
      map: tex("/tex/bench-diff.webp", true, 5, 0.75),
      normalMap: tex("/tex/bench-nor.webp", false, 5, 0.75),
      roughnessMap: tex("/tex/bench-rough.webp", false, 5, 0.75),
      color: 0x9a8070,
    });

    const s = this.scene;
    const benchMesh = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.9, 1.25), bench);
    benchMesh.position.set(2.5, -0.45, -0.13);
    benchMesh.receiveShadow = true;
    s.add(benchMesh);

    this.oven = makeOven({ brick });
    s.add(this.oven.group);

    const dir = this.tier.modelDir;
    const [basket, bowl, board, plate, croissant] = await Promise.all(
      ["wicker_basket_01", "wooden_bowl_01", "wooden_cutting_board", "carved_wooden_plate", "croissant"].map((m) => this.model(`${dir}/${m}.glb`)),
    );

    const place = (o: THREE.Object3D, p: THREE.Vector3, ry = 0, shadow: [number, number] = [0.4, 0.3]) => {
      o.position.copy(p);
      o.rotation.y = ry;
      s.add(o);
      const b = blobShadow(shadow[0], shadow[1]);
      b.position.x = p.x;
      b.position.z = p.z;
      b.rotation.z = ry;
      s.add(b);
    };
    place(basket, new THREE.Vector3(-0.2, 0, 0), 0.12, [0.5, 0.4]);
    this.wheat.position.y = 0;
    s.add(this.wheat);
    place(bowl, new THREE.Vector3(0.55, 0, 0.02), 0, [0.42, 0.42]);
    this.flour.position.set(0.55, 0, 0.02);
    s.add(this.flour);
    place(board, new THREE.Vector3(BOARD.x, 0, 0), 0.06, [0.58, 0.36]);
    place(plate, new THREE.Vector3(PLATE.x, 0, PLATE.z), 0, [0.36, 0.36]);

    this.dough.position.copy(BOARD);
    this.layers.position.copy(BOARD);
    s.add(this.dough, this.layers);

    // The croissant that travels through the story, tinted raw until baked.
    this.story = croissant;
    const mat = this.firstMaterial(croissant).clone();
    this.raw = rawable(mat);
    croissant.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = mat;
    });
    s.add(croissant);
    // A finished one on the plate for the opening shot.
    this.heroCroissant = (await this.model(`${dir}/croissant.glb`));
    this.heroCroissant.position.copy(PLATE);
    this.heroCroissant.rotation.y = 0.5;
    s.add(this.heroCroissant);

    // The stand for "Meet the bakes".
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.205, 0.05, 64),
      new THREE.MeshStandardMaterial({ color: 0x1d1612, roughness: 0.35, metalness: 0.1 }),
    );
    stand.position.set(STAND.x, 0.025, STAND.z);
    stand.receiveShadow = true;
    stand.castShadow = true;
    s.add(stand, this.bakeGroup);
    this.bakeGroup.position.copy(STAND);
    // Phones have no shadow maps and show the stand small, so it gets more light there.
    const standLight = new THREE.SpotLight(0xffd2a0, this.tier.mobile ? 16 : 9, 3, 0.45, 0.7, 2);
    standLight.position.set(STAND.x + 0.4, 1.3, 0.8);
    standLight.target.position.copy(STAND);
    s.add(standLight, standLight.target);
    if (this.tier.mobile) {
      const fill = new THREE.PointLight(0xffe2c4, 1.6, 2.2, 1.6);
      fill.position.set(STAND.x - 0.1, 0.55, 0.95);
      s.add(fill);
    }

    this.frame(0, 0);
    await this.renderer.compileAsync(this.scene, this.camera);
  }

  private async model(url: string) {
    const g = await this.loader.loadAsync(url);
    g.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = true;
        m.receiveShadow = true;
      }
    });
    return g.scene;
  }

  private firstMaterial(o: THREE.Object3D) {
    let mat: THREE.MeshStandardMaterial | null = null;
    o.traverse((c) => {
      if (!mat && (c as THREE.Mesh).isMesh) mat = (c as THREE.Mesh).material as THREE.MeshStandardMaterial;
    });
    return mat!;
  }

  /** The bakes stand loads its models only when the visitor gets close. */
  loadBakes() {
    this.bakesLoading ??= Promise.all(
      BAKES.map(async (b, i) => {
        const o = await this.model(`${this.tier.modelDir}/${b.file}.glb`);
        o.scale.setScalar(b.scale);
        this.bakeModels[i] = o;
      }),
    ).then(() => undefined);
    return this.bakesLoading;
  }

  setBake(i: number) {
    this.bakeWant = i;
  }

  /** Drag on the stand: spin the bake. */
  nudge(dx: number) {
    this.spinV += dx * 0.012;
  }

  setPointer(x: number, y: number) {
    this.pointer.set(x, y);
  }

  resize(w: number, h: number) {
    this.size = { w, h };
    this.renderer.setSize(w, h, false);
    const portrait = w / h < 1;
    this.camera.fov = portrait ? 38 : 32;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const px = h * this.dpr * 0.5;
    for (const p of [this.dust, this.embers, this.steam]) p.u.uPx.value = px;
  }

  /** Advance and draw one frame at story position t. */
  frame(t: number, dt: number) {
    const reduced = this.tier.reducedMotion;
    this.time += reduced ? dt * 0.3 : dt;
    const time = this.time;

    // Camera along the keys, settling on each chapter.
    const i = Math.min(KEYS.length - 2, Math.max(0, Math.floor(t)));
    const k = smooth(t - i);
    const a = KEYS[i], b = KEYS[i + 1];
    const tp = V(a.p).lerp(V(b.p), k);
    const tq = V(a.q).lerp(V(b.q), k);
    const tside = lerp(a.side, b.side, k);
    const { w, h } = this.size;
    const aspect = w / h;
    if (aspect < 1) {
      // Portrait: step back so the subject still fits the narrow frame.
      const back = Math.min(2.3, Math.max(1, 0.84 / aspect)) * lerp(a.back ?? 1, b.back ?? 1, k);
      tp.sub(tq).multiplyScalar(back).add(tq);
    }
    // Phones show the bakes stand small and under a text card: lift the exposure there.
    this.renderer.toneMappingExposure = aspect < 1 ? lerp(1.05, 1.35, ramp(t, 6.4, 7)) : 1.05;
    const damp = this.first || reduced ? 1 : 1 - Math.exp(-dt * 4.5);
    this.first = false;
    this.camP.lerp(tp, damp);
    this.camQ.lerp(tq, damp);
    this.side = lerp(this.side, tside, damp);
    this.pointerS.lerp(this.pointer, 1 - Math.exp(-dt * 3));
    const cam = this.camera;
    cam.position.copy(this.camP);
    if (!reduced) {
      cam.position.x += this.pointerS.x * 0.025 + Math.sin(time * 0.35) * 0.004;
      cam.position.y += this.pointerS.y * 0.012 + Math.sin(time * 0.5) * 0.003;
    }
    cam.lookAt(this.camQ);
    const dy = lerp(a.dy ?? 0, b.dy ?? 0, k);
    if (aspect < 1) cam.setViewOffset(w, h, 0, h * (lerp(-0.16, 0.2, ramp(t, 6.4, 7)) + lerp(a.pdy ?? 0, b.pdy ?? 0, k)), w, h);
    else cam.setViewOffset(w, h, -this.side * w * 0.17, h * dy, w, h);

    // Oven.
    const heat = heatAt(t);
    const flicker = 0.86 + 0.08 * Math.sin(time * 9.1) + 0.06 * Math.sin(time * 23.7 + 1.3);
    if (this.oven) {
      this.oven.fireU.uTime.value = time;
      this.oven.fireU.uHeat.value = heat;
      (this.oven.glow.material as THREE.MeshBasicMaterial).opacity = (0.22 + 0.3 * heat) * flicker;
      this.oven.dome.emissiveIntensity = (0.08 + 0.18 * heat) * flicker;
    }
    this.innerLight.intensity = (2.5 + 7 * heat) * flicker;
    this.mouthLight.intensity = (1.2 + 3.2 * heat) * flicker;

    // Particles.
    const pk = this.tier.particles;
    this.dust.u.uTime.value = time;
    this.dust.u.uAmount.value = pk * (0.15 + 0.65 * ramp(t, 1.5, 1.9) * (1 - ramp(t, 2.3, 2.6)));
    this.embers.u.uTime.value = time;
    this.embers.u.uAmount.value = pk * (0.45 + 0.55 * heat);
    this.steam.u.uTime.value = time;
    this.steam.u.uAmount.value = pk * 0.07 * ((1 - ramp(t, 0.4, 0.9)) + ramp(t, 5.95, 6.3) * (1 - ramp(t, 6.7, 7.1)));

    // Wheat sways a touch.
    this.wheat.rotation.z = Math.sin(time * 0.6) * 0.004;

    // Dough: appears on the board, then rolls out into a sheet.
    const dGrow = ramp(t, 2.3, 2.75);
    const flat = ramp(t, 3.12, 3.48);
    this.dough.visible = dGrow > 0.001 && t < 3.53;
    this.dough.scale.set(dGrow * (1 + 1.5 * flat), dGrow * (1 - 0.8 * flat), dGrow * (1 + 1.0 * flat));

    // Lamination: sheets fan out as the count climbs, then close up.
    const n = layersAt(t);
    const lv = t > 3.5 && t < 4.62;
    this.layers.visible = lv;
    if (lv) {
      const gap = 0.0058 * ramp(t, 3.5, 3.8) * (1 - ramp(t, 4.32, 4.5));
      const shrink = 1 - ramp(t, 4.42, 4.62);
      const m = new THREE.Matrix4();
      for (let j = 0; j < 27; j++) {
        const on = j < n ? shrink : 0;
        m.makeScale(on, on, on);
        m.setPosition(0, j * (0.0018 + gap) * shrink, 0);
        this.layers.setMatrixAt(j, m);
      }
      this.layers.instanceMatrix.needsUpdate = true;
      this.layers.rotation.y = 0.25 + Math.sin(time * 0.4) * 0.05;
    }

    // The croissant's journey: board, mouth, fire, plate.
    if (this.story) {
      const grow = ramp(t, 4.38, 4.62);
      const toMouth = ramp(t, 4.65, 5.02);
      const inside = ramp(t, 5.02, 5.3);
      const out = ramp(t, 5.58, 5.94);
      const p = new THREE.Vector3();
      if (out > 0) {
        // Out of the fire and across to the plate, in an arc.
        const half = out < 0.5;
        p.copy(half ? INSIDE : MOUTH).lerp(half ? MOUTH : PLATE, half ? out * 2 : out * 2 - 1);
        p.y += Math.sin(out * Math.PI) * 0.12;
      } else if (inside > 0) {
        p.copy(MOUTH).lerp(INSIDE, inside);
      } else {
        p.copy(BOARD).lerp(MOUTH, toMouth);
        p.y += Math.sin(toMouth * Math.PI) * 0.1;
      }
      this.story.position.copy(p);
      this.story.rotation.y = 0.3 + toMouth * 1.2 + out * 0.2;
      this.story.scale.setScalar(Math.max(grow, 0.0001));
      this.story.visible = grow > 0.001;
      this.raw.value = rawAt(t);
    }
    if (this.heroCroissant) this.heroCroissant.visible = t < 1.2;

    // Bakes stand.
    this.updateBakes(t, dt);

    this.renderer.render(this.scene, this.camera);
    this.adapt(dt);
  }

  private updateBakes(t: number, dt: number) {
    if (t < 5.5) return;
    this.loadBakes();
    const want = this.bakeModels[this.bakeWant] ? this.bakeWant : this.bakeShown;
    if (want !== this.bakeShown) {
      this.bakeScale -= dt * 5;
      if (this.bakeScale <= 0 || this.bakeShown < 0) {
        this.bakeGroup.clear();
        const m = this.bakeModels[want];
        if (m) this.bakeGroup.add(m);
        this.bakeShown = want;
        this.bakeScale = 0;
      }
    } else if (this.bakeShown >= 0) {
      this.bakeScale = Math.min(1, this.bakeScale + dt * 4);
    }
    this.spinV *= Math.exp(-dt * 3);
    this.spin += (this.tier.reducedMotion ? 0 : dt * 0.35) + this.spinV;
    this.bakeGroup.rotation.y = this.spin;
    this.bakeGroup.scale.setScalar(Math.max(0.0001, smooth(this.bakeScale)));
  }

  /** Drop resolution on slow devices rather than drop frames. */
  private adapt(dt: number) {
    if (dt <= 0) return;
    this.slowFrames = dt > 1 / 40 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 0.5);
    if (this.slowFrames > (this.tier.mobile ? 20 : 45) && this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.25);
      this.renderer.setPixelRatio(this.dpr);
      this.resize(this.size.w, this.size.h);
      this.slowFrames = 0;
    }
  }

  dispose() {
    this.renderer.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
    });
  }
}
