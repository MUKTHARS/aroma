"use client";

// "From the sweet counter": a pinned row that moves sideways as the page scrolls.
// The section is exactly as tall as the sideways distance, so one pixel of scroll
// moves the row one pixel. With reduced motion it is a plain swipeable row.
import { useEffect, useRef } from "react";
import Image from "next/image";
import { sweets } from "@/lib/content";

export default function Sweets() {
  const sec = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLParagraphElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const s = sec.current!, t = track.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      s.dataset.mode = "native";
      return;
    }
    let dist = 0, top = 0, raf = 0;
    const measure = () => {
      dist = Math.max(0, t.scrollWidth - innerWidth);
      s.style.height = `${dist + innerHeight}px`;
      top = s.getBoundingClientRect().top + scrollY;
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const p = Math.min(1, Math.max(0, (scrollY - top) / Math.max(1, dist)));
      t.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)`;
      if (word.current) word.current.style.transform = `translate3d(${(-p * dist * 0.35).toFixed(1)}px,0,0)`;
      if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`;
    };
    const ro = new ResizeObserver(measure);
    ro.observe(t);
    ro.observe(document.body);
    measure();
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <section id="sweets" ref={sec} className="sweets" aria-labelledby="sweets-title">
      <div className="sweets-pin">
        <p ref={word} className="sweets-word" aria-hidden="true">
          Mithai, fresh every morning
        </p>
        <div ref={track} className="sweets-track">
          <header className="sweets-head">
            <h2 id="sweets-title" className="display">
              From the sweet counter.
            </h2>
            <p>Made in the same kitchen since 1970. Sold by weight at the counter, and packed fresh for weddings and festivals.</p>
          </header>
          {sweets.map((s) => (
            <article key={s.id} className="sweet">
              <div className="sweet-img">
                <Image src={s.img} alt={s.name} width={900} height={520} sizes="(max-width: 700px) 80vw, 460px" />
              </div>
              <h3>{s.name}</h3>
              <p>{s.line}</p>
            </article>
          ))}
        </div>
        <span className="sweets-bar" aria-hidden="true">
          <span ref={bar} />
        </span>
      </div>
    </section>
  );
}
