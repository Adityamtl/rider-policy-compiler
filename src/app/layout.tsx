import type { Metadata, Viewport } from "next";
import "@fontsource-variable/newsreader/wght.css";
import "@fontsource-variable/newsreader/wght-italic.css";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./globals.css";
import { SITE } from "@/lib/site";

const DESCRIPTION =
  "Rider turns insurance wording into citation-locked executable coverage rules, attacks them with counterexamples, and certifies the result. Claims run on a deterministic kernel with zero LLM calls.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.demo),
  title: {
    default: "Rider — Policy compiler with proof",
    template: "%s · Rider",
  },
  description: DESCRIPTION,
  applicationName: "Rider",
  keywords: ["insurance", "policy compilation", "deterministic rules", "AI agents", "coverage verification"],
  authors: [{ name: "Aditya Mittal", url: SITE.github }],
  creator: "Aditya Mittal",
  category: "business",
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: "Rider — Policy compiler with proof",
    description: DESCRIPTION,
    url: SITE.demo,
    locale: "en_US",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "Rider landing page showing a live insurance ruling with zero model calls.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Rider — Policy compiler with proof",
    description: DESCRIPTION,
    images: ["/og.png"],
  },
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
