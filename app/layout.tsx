import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Jackets, Hoodies & Coats Survey",
  description: "Help us choose which jackets, hoodies and coats to make next.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
