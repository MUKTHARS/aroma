// The story as a function of t, the chapter position (0 hero, 1 wheat ... 7 bakes).
// Shared by the 3D world and the page overlay so both always agree.

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
/** 0 before a, 1 after b, eased between. */
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** Layers of butter and dough shown in the fold chapter: 3 to 27. */
export const layersAt = (t: number) => Math.round(lerp(3, 27, ramp(t, 3.5, 3.97)));

/** Oven heat: always glowing, flaring while the croissant is inside. */
export const heatAt = (t: number) => 0.55 + 0.45 * ramp(t, 4.7, 5.1) - 0.3 * ramp(t, 5.8, 6.3);

/** 1 is raw dough colour, 0 fully baked. */
export const rawAt = (t: number) => 1 - ramp(t, 5.3, 5.75);

export type Key = { p: [number, number, number]; q: [number, number, number]; side: -1 | 0 | 1; dy?: number; back?: number; pdy?: number }; // back and pdy apply in portrait only

// Camera keys per chapter: position, look-at, and which side the subject sits on
// (the page text takes the other side). Units are metres; the bench top is y = 0.
export const KEYS: Key[] = [
  { p: [4.16, 0.2, 0.7], q: [3.7, 0.08, -0.3], side: 0, dy: -0.1, back: 0.85 }, // hero: croissant on the plate, oven behind
  { p: [0.16, 0.4, 0.6], q: [-0.1, 0.05, 0], side: 1 }, // wheat in the basket
  { p: [0.3, 0.46, 0.5], q: [0.55, 0.02, 0], side: -1 }, // flour in the bowl
  { p: [1.58, 0.33, 0.48], q: [1.3, 0.06, 0], side: 1 }, // dough on the board
  { p: [1.12, 0.36, 0.44], q: [1.3, 0.08, 0], side: -1, back: 1.75, pdy: -0.17 }, // the folds
  { p: [2.42, 0.3, 0.95], q: [2.9, 0.14, -0.8], side: 1 }, // into the oven
  { p: [4.18, 0.3, 0.56], q: [3.9, 0.05, 0.1], side: -1 }, // on the plate
  { p: [5.1, 0.26, 0.74], q: [5.1, 0.11, 0], side: -1 }, // the bakes, on the stand
];
