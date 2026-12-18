"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const LINKS = [
  { href: "#story", label: "The bakehouse", id: "story" },
  { href: "#bakes", label: "The bakes", id: "bakes" },
  { href: "#sweets", label: "Sweets", id: "sweets" },
  { href: "#cakes", label: "Cakes", id: "cakes" },
];

/** The S.A.T Aroma badge. Sized by CSS height; the file is 480 × 297. */
export function Mark() {
  return <Image src="/logo.webp" alt="S.A.T Aroma Sweets & Cakes, since 1970" width={480} height={297} className="logo" priority />;
}

export default function Nav() {
  const [active, setActive] = useState("story");

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    LINKS.forEach((l) => {
      const el = document.getElementById(l.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  return (
    <header className="nav">
      <a href="#top" className="brand" aria-label="S.A.T Aroma Sweets & Cakes, back to top">
        <Mark />
      </a>
      <nav aria-label="Sections" className="nav-pills">
        {LINKS.map((l) => (
          <a key={l.id} href={l.href} aria-current={active === l.id ? "true" : undefined}>
            {l.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
