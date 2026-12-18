import { Mark } from "@/components/Nav";
import { visit } from "@/lib/content";

// The ending: walk out of the shop, turn round, and land on the sign.
// The 3D lives in FinaleStage; this is the text over it, faded by --p.
export default function Exit() {
  return (
    <section id="exit" className="exit" aria-labelledby="exit-title">
      <div className="exit-pin">
        <p className="exit-line exit-a">Behind the counter in Mettupalayam.</p>
        <p className="exit-line exit-b">The same door since 1970.</p>
        <div className="exit-end">
          <div className="exit-logo">
            <Mark />
          </div>
          <h2 id="exit-title" className="display">
            Sweets &amp; cakes since 1970.
          </h2>
          <p>
            {visit.address}, {visit.city}
          </p>
        </div>
      </div>
    </section>
  );
}
