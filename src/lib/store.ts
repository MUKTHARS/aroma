"use client";

import { createStore } from "zustand/vanilla";

/* ------------------------------ Stage ------------------------------
   Read by the 3D loop every frame, written by the page. Kept outside React so
   scrolling and dragging never trigger a re-render. */

export type StageState = {
  bake: number; // which bake is on the stand
  drag: number; // pixels dragged on the stand since the last frame
  ready: boolean; // 3D world drawn at least once
};

export const stage = createStore<StageState>(() => ({ bake: 0, drag: 0, ready: false }));
