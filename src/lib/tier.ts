// Picks what each device gets. Runs once on the client.

export type Tier = {
  webgl: boolean;
  mobile: boolean; // coarse pointer or small screen
  reducedMotion: boolean;
  dprCap: number;
  shadows: boolean; // real shadow maps; blob shadows are always on
  particles: number; // scale for ember, flour and steam counts
  modelDir: string; // 1k textures on desktop, 512 on phones
};

type NetInfo = { saveData?: boolean };

export function detectTier(): Tier {
  const nav = navigator as Navigator & { connection?: NetInfo; deviceMemory?: number };
  const saveData = !!nav.connection?.saveData;
  const memory = nav.deviceMemory ?? 4;
  const cores = navigator.hardwareConcurrency ?? 4;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = matchMedia("(pointer: coarse)").matches || innerWidth < 760;

  let webgl = false;
  try {
    webgl = !!document.createElement("canvas").getContext("webgl2");
  } catch {
    webgl = false;
  }

  const lowEnd = memory <= 2 || cores <= 4 || saveData;
  return {
    webgl,
    mobile,
    reducedMotion,
    dprCap: lowEnd ? 1.25 : mobile ? 1.75 : 2,
    shadows: !mobile && !lowEnd,
    particles: reducedMotion ? 0 : lowEnd ? 0.4 : mobile ? 0.6 : 1,
    modelDir: mobile || saveData ? "/models/m" : "/models",
  };
}
