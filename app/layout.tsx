import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";

// Same fonts as the soomoo website: sans for body and buttons, serif for headings.
const sans = Instrument_Sans({ variable: "--font-sans", subsets: ["latin"] });
const serif = Instrument_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: "soomoo — Jackets, Hoodies & Coats Survey",
  description: "Help soomoo choose which jackets, hoodies and coats to make next.",
};

export const viewport: Viewport = { themeColor: "#f1eee9" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
