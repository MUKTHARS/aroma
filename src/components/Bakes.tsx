"use client";

import { useRef, useState } from "react";
import { bakes } from "@/lib/content";
import { stage } from "@/lib/store";

// "Meet the bakes": the 3D stand shows the selected bake; this is the card and tabs.
export default function Bakes() {
  const [i, setI] = useState(0);
  const drag = useRef<number | null>(null);
  const b = bakes[i];

  const pick = (k: number) => {
    setI(k);
    stage.setState({ bake: k });
  };

  return (
    <section id="bakes" className="bakes" data-ch="7" aria-labelledby="bakes-title">
      <div className="beat-inner bakes-inner">
        <div
          className="bakes-spin"
          aria-hidden="true"
          onPointerDown={(e) => {
            drag.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (drag.current === null) return;
            stage.setState({ drag: stage.getState().drag + (e.clientX - drag.current) });
            drag.current = e.clientX;
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <span>Drag to turn</span>
        </div>

        <div className="bakes-card">
          <h2 id="bakes-title" className="display">
            Meet the bakes.
          </h2>
          <div className="tabs" role="tablist" aria-label="Bakes">
            {bakes.map((x, k) => (
              <button key={x.id} role="tab" aria-selected={k === i} aria-controls="bake-panel" onClick={() => pick(k)}>
                {x.short}
              </button>
            ))}
          </div>
          <div id="bake-panel" role="tabpanel" aria-live="polite" className="bake-panel">
            <h3>{b.name}</h3>
            <p className="bake-line">{b.line}</p>
            <p className="bake-body">{b.body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
