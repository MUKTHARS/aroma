import type { Metadata, Viewport } from "next";
import { Archivo, Instrument_Serif, Plus_Jakarta_Sans } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-text", display: "swap" });
const serif = Instrument_Serif({ weight: "400", style: "italic", subsets: ["latin"], variable: "--font-serif", display: "swap" });

export const metadata: Metadata = {
  title: "S.A.T Aroma Sweets & Cakes, Mettupalayam since 1970",
  description: "Croissants laminated by hand and baked in a wood-fired oven. On the counter by seven.",
};

export const viewport: Viewport = {
  themeColor: "#0b0806",
  viewportFit: "cover",
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${jakarta.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
