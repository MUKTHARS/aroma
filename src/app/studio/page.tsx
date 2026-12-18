import { notFound } from "next/navigation";
import Studio from "./Studio";

// Dev-only photo studio: renders a procedural sweet to a transparent PNG.
// Used by tools/render-sweets.mjs to make the sweet-counter stills.
export default function StudioPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Studio />;
}
