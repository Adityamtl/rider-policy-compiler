import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rider — Policy compiler with proof",
    short_name: "Rider",
    description:
      "Compile insurance wording into citation-locked rules, attack them with counterexamples, and certify the result. Claims run on a deterministic kernel with zero model calls.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3efe6",
    theme_color: "#0e2a21",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
