import { chapters, hero } from "@/lib/content";

// The text that scrolls over the 3D bakehouse. Each section is one screen tall;
// its centre is where the camera settles on that chapter (see StoryStage).
export default function Story() {
  return (
    <div id="story">
      <section className="beat beat-hero" data-ch="0" aria-labelledby="hero-title">
        <div className="beat-inner">
          <h1 id="hero-title" className="display">
            {hero.title}
          </h1>
          <p className="lede">{hero.body}</p>
          <div className="actions">
            <a className="btn btn-ember" href="#bakes">
              See what’s baking
            </a>
          </div>
        </div>
        <p className="scroll-cue">Scroll to follow the croissant</p>
      </section>

      {chapters.map((c, i) => (
        <section key={c.rail} className={`beat beat-${c.side}`} data-ch={i + 1} aria-label={c.rail}>
          <div className="beat-inner">
            <p className="pill">{c.when}</p>
            {c.rail === "Fold" && (
              <p className="layers" aria-hidden="true">
                <span data-layers>3</span>
                <small>layers of butter and dough</small>
              </p>
            )}
            <h2 className="display">{c.title}</h2>
            <p className="lede">{c.body}</p>
          </div>
        </section>
      ))}

      <ol className="rail" aria-label="Chapters" data-on="0">
        {chapters.map((c) => (
          <li key={c.rail}>
            <span className="rail-bar">
              <span data-fill />
            </span>
            {c.rail}
          </li>
        ))}
      </ol>
    </div>
  );
}
