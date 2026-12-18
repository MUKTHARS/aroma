"use client";

// Fixed canvas for the cake room and the shop exit. Starts loading when the
// visitor reaches the sweet counter, renders only while one of the two
// sections is on screen, and drives their overlays from the same progress.
import { useEffect, useRef } from "react";
import { detectTier } from "@/lib/tier";
import { cakeStepAt } from "@/three/finale";

const WORDS = ["Chocolate", "Poured", "Dripping", "Truffle", "Strawberry", "Carrot"];

export default function FinaleStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!, root = rootRef.current!;
    const tier = detectTier();
    let finale: import("@/three/finale").Finale | null = null;
    let alive = true, raf = 0, started = false;
    const cakes = document.getElementById("cakes")!, exit = document.getElementById("exit")!;
    const words = [...root.querySelectorAll<HTMLElement>("[data-word]")];
    const bars = [...cakes.querySelectorAll<HTMLElement>("[data-bar]")];

    const start = () => {
      if (started || !tier.webgl) return;
      started = true;
      import("@/three/finale").then(async ({ Finale }) => {
        if (!alive) return;
        const f = new Finale(canvas, tier);
        f.resize(innerWidth, canvas.clientHeight || innerHeight);
        await f.load();
        if (!alive) return f.dispose();
        finale = f;
        root.dataset.ready = "1";
      });
    };
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && start(), { rootMargin: "150% 0px" });
    io.observe(cakes);
    const onResize = () => finale?.resize(innerWidth, canvas.clientHeight || innerHeight);
    addEventListener("resize", onResize);

    const progress = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return { on: r.top < innerHeight && r.bottom > 0, p: Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))) };
    };

    let last = performance.now(), lastStep = -1;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const c = progress(cakes), x = progress(exit);
      const which = c.on ? "cake" : x.on ? "shop" : null;
      root.dataset.scene = which ?? "none";
      if (c.on) {
        const step = cakeStepAt(c.p);
        if (step !== lastStep) {
          cakes.dataset.step = String(step);
          words.forEach((w, i) => (w.dataset.on = i === step ? "1" : "0"));
          lastStep = step;
        }
        bars.forEach((b, i) => (b.style.transform = `scaleX(${Math.min(1, Math.max(0, c.p * 6 - i)).toFixed(3)})`));
      }
      if (x.on) {
        exit.style.setProperty("--p", x.p.toFixed(4));
        exit.dataset.end = x.p > 0.88 ? "1" : "0";
      }
      if (finale && which) finale.frame(which, which === "cake" ? c.p : x.p, dt);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener("resize", onResize);
      finale?.dispose();
    };
  }, []);

  return (
    <div ref={rootRef} className="finale-stage" data-scene="none" aria-hidden="true">
      <div className="cake-words">
        {WORDS.map((w, i) => (
          <span key={w} data-word data-on={i === 0 ? "1" : "0"}>
            {w}
          </span>
        ))}
      </div>
      <canvas ref={canvasRef} />
    </div>
  );
}
