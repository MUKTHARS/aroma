import Nav, { Mark } from "@/components/Nav";
import SmoothScroll from "@/components/SmoothScroll";
import StoryStage from "@/components/StoryStage";
import Story from "@/components/Story";
import Bakes from "@/components/Bakes";
import Sweets from "@/components/Sweets";
import Cakes from "@/components/Cakes";
import Exit from "@/components/Exit";
import FinaleStage from "@/components/FinaleStage";
import { quote, visit } from "@/lib/content";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Bakery",
  name: "S.A.T Aroma Sweets & Cakes",
  foundingDate: "1970",
  logo: "/logo.png",
  address: { "@type": "PostalAddress", streetAddress: visit.address, addressLocality: "Mettupalayam", addressRegion: "Tamil Nadu", addressCountry: "IN" },
  openingHours: ["Tu-Fr 07:00-13:00", "Sa-Su 07:30-13:00"],
  servesCuisine: "French bakery",
};

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <StoryStage />
      <FinaleStage />
      <Nav />
      <main id="top">
        <Story />
        <Bakes />
        <Sweets />
        <Cakes />
        <section className="quote" aria-label="From the bakehouse">
          <blockquote>
            <p>“{quote.text}”</p>
          </blockquote>
        </section>
        <Exit />
      </main>
      <footer className="footer">
        <p className="footer-big display" aria-hidden="true">
          See you next time.
        </p>
        <div className="footer-cols">
          <div>
            <a href="#top" className="brand brand-foot" aria-label="S.A.T Aroma Sweets & Cakes, back to top">
              <Mark />
            </a>
            <p>Wood-fired croissants and cakes, baked overnight in Mettupalayam.</p>
          </div>
          <div>
            <h3>Find us</h3>
            <p>
              {visit.address}
              <br />
              {visit.city}
            </p>
          </div>
          <div>
            <h3>Open</h3>
            <p>
              Tuesday to Sunday from 7 am
              <br />
              until the last tray is gone
            </p>
          </div>
        </div>
        <p className="credits">© S.A.T Aroma Sweets & Cakes, since 1970</p>
      </footer>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
