"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/* Smooth scrolling on desktop only. Touch devices keep native scrolling:
   it is faster, never fights the finger, and handles the iOS toolbar. */
export default function SmoothScroll() {
  useEffect(() => {
    const fine = matchMedia("(pointer: fine)").matches;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, autoRaf: true, anchors: true });
    return () => lenis.destroy();
  }, []);
  return null;
}
