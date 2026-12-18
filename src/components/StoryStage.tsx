"use client";

// Owns the fixed 3D canvas and the one animation loop for the story.
// Each frame: read scroll, work out the story position t, update the page
// overlay (text fades, chapter rail, layer counter) and draw the world.
import { useEffect, useRef } from "react";
import { detectTier } from "@/lib/tier";
import { stage } from "@/lib/store";
import { layersAt } from "@/three/timeline";

export default function StoryStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const root = document.documentElement;
    const tier = detectTier();
    let alive = true;
    let raf = 0;
    let world: import("@/three/world").World | null = null;

    // Section centres in page coordinates, cached until layout changes.
    let centres: number[] = [];
    let beats: HTMLElement[] = [];
    const measure = () => {
      beats = [...document.querySelectorAll<HTMLElement>("[data-ch]")];
      centres = beats.map((el) => {
        const r = el.getBoundingClientRect();
        return r.top + scrollY + r.height / 2;
      });
      if (world) world.resize(innerWidth, canvas.clientHeight || innerHeight);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    measure();

    const tAt = (y: number) => {
      const v = y + innerHeight / 2;
      const c = centres;
      if (!c.length || v <= c[0]) return 0;
      for (let i = 0; i < c.length - 1; i++) if (v < c[i + 1]) return i + (v - c[i]) / (c[i + 1] - c[i]);
      return c.length - 1 + (v - c[c.length - 1]) / innerHeight;
    };

    const rail = document.querySelector<HTMLElement>(".rail");
    const railBars = [...document.querySelectorAll<HTMLElement>(".rail [data-fill]")];
    const counter = document.querySelector<HTMLElement>("[data-layers]");
    let lastLayers = -1;

    const onPointer = (e: PointerEvent) => world?.setPointer((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
    if (!tier.mobile) addEventListener("pointermove", onPointer, { passive: true });

    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const t = tAt(scrollY);

      // Overlay: each beat is fully visible at its own chapter and fades between.
      for (let i = 0; i < beats.length; i++) {
        const d = Math.abs(t - i);
        const o = Math.max(0, Math.min(1, 1 - (d - 0.16) * 2.6));
        const el = beats[i].firstElementChild as HTMLElement | null;
        if (el) {
          el.style.opacity = o.toFixed(3);
          el.style.setProperty("--shift", `${((i - t) * 28).toFixed(1)}px`);
        }
      }
      if (rail) {
        rail.dataset.on = t > 0.55 && t < 6.6 ? "1" : "0";
        railBars.forEach((b, i) => {
          const f = Math.max(0, Math.min(1, t - i - 0.5));
          b.style.transform = `scaleX(${f})`;
          b.parentElement!.dataset.active = Math.round(t) === i + 1 ? "1" : "0";
        });
      }
      const n = layersAt(t);
      if (counter && n !== lastLayers) {
        counter.textContent = String(n);
        lastLayers = n;
      }

      // The world only draws while the story or the stand is on screen.
      const onStage = t < 7.75;
      canvas.style.visibility = onStage ? "visible" : "hidden";
      if (world && onStage) {
        const s = stage.getState();
        if (s.drag) {
          world.nudge(s.drag);
          stage.setState({ drag: 0 });
        }
        world.setBake(s.bake);
        world.frame(t, dt);
      }
    };

    // The 3D world starts after the page has painted, so text is never held up by it.
    const whenIdle = (fn: () => void) => {
      const go = () => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 1200 }) : setTimeout(fn, 200));
      if (document.readyState === "complete") go();
      else addEventListener("load", go, { once: true });
    };
    if (tier.webgl) {
      whenIdle(() => import("@/three/world").then(async ({ World }) => {
        if (!alive) return;
        world = new World(canvas, tier);
        world.resize(innerWidth, canvas.clientHeight || innerHeight);
        await world.load();
        if (!alive) return world.dispose();
        world.frame(tAt(scrollY), 0);
        root.dataset.stage = "ready";
        stage.setState({ ready: true });
      }));
    } else {
      root.dataset.stage = "fallback";
    }
    raf = requestAnimationFrame(loop);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("pointermove", onPointer);
      world?.dispose();
    };
  }, []);

  return (
    <div className="stage" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
