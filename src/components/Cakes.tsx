import { cakeReel } from "@/lib/content";

// The cake room: a pinned, reel-style 3D sequence (see three/finale.ts).
// Captions switch by step; the 3D canvas and the giant words sit behind.
const STEPS = [
  { title: "Every cake starts bare.", body: "A dark chocolate sponge, crumb-coated and chilled overnight." },
  { title: "Ganache, poured warm.", body: "Belgian dark chocolate and cream, poured straight from the pan." },
  { title: "Then it finds its own way down.", body: "No two cakes drip the same. Cherries and chocolate shards go on last." },
];

export default function Cakes() {
  return (
    <section id="cakes" className="cakes" data-step="0" aria-labelledby="cakes-title">
      <div className="cakes-pin">
        <div className="reel-bars" aria-hidden="true">
          {Array.from({ length: 6 }, (_, i) => (
            <span key={i}>
              <span data-bar />
            </span>
          ))}
        </div>
        <header className="cakes-head">
          <h2 id="cakes-title" className="display">
            The cake room.
          </h2>
          <p>Baked fresh, finished by hand. Scroll to pour.</p>
        </header>
        <div className="cake-captions">
          {STEPS.map((s, i) => (
            <div key={s.title} className="cake-cap" data-cap={i}>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
          {cakeReel.map((c, i) => (
            <div key={c.id} className="cake-cap" data-cap={3 + i}>
              <h3>{c.name}</h3>
              <p>{c.line}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
