import type { Metadata, Viewport } from "next";
import "@fontsource-variable/newsreader/wght.css";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Rider — Policy compiler with proof",
    template: "%s · Rider",
  },
  description:
    "Rider turns insurance wording into citation-locked executable coverage rules, attacks them with counterexamples, and certifies the result. Claims run on a deterministic kernel with zero LLM calls.",
  applicationName: "Rider",
  keywords: ["insurance", "policy compilation", "deterministic rules", "AI agents", "coverage verification"],
};

export const viewport: Viewport = {
  themeColor: "#0e2a21",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
