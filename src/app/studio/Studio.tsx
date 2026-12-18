"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { SWEETS, type SweetId } from "@/three/sweets";

export default function Studio() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const id = (new URLSearchParams(location.search).get("s") ?? "jalebi") as SweetId;
    const size = Number(new URLSearchParams(location.search).get("px") ?? 1400);
    document.documentElement.style.background = "transparent";
    document.body.style.background = "transparent";
    const canvas = ref.current!;
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(size, size, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    const key = new THREE.DirectionalLight(0xfff0da, 3.6);
    key.position.set(-0.35, 0.7, 0.3);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -0.2, right: 0.2, top: 0.2, bottom: -0.2, near: 0.1, far: 2 });
    key.shadow.radius = 6;
    key.shadow.bias = -0.0003;
    const fill = new THREE.DirectionalLight(0xffd9c0, 0.7);
    fill.position.set(0.5, 0.3, 0.4);
    const rim = new THREE.DirectionalLight(0xffffff, 1.6);
    rim.position.set(0.1, 0.4, -0.6);
    scene.add(key, fill, rim);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShadowMaterial({ opacity: 0.38 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // The bakery tray on its own, as it comes out of the kitchen.
    const dish = SWEETS[id]();
    scene.add(dish);
    const sphere = new THREE.Box3().setFromObject(dish).getBoundingSphere(new THREE.Sphere());
    const cam = new THREE.PerspectiveCamera(24, 1, 0.01, 10);
    const elev = THREE.MathUtils.degToRad(34);
    const d = (sphere.radius / Math.sin(THREE.MathUtils.degToRad(12))) * 0.92;
    cam.position.set(sphere.center.x + Math.sin(0.42) * Math.cos(elev) * d, sphere.center.y + Math.sin(elev) * d, sphere.center.z + Math.cos(0.42) * Math.cos(elev) * d);
    cam.lookAt(sphere.center);
    renderer.compile(scene, cam);
    renderer.render(scene, cam);
    document.body.dataset.done = "1";
  }, []);
  return <canvas ref={ref} id="studio" style={{ width: 700, height: 700 }} />;
}
