export const SITE = {
  name: "Rider",
  tagline: "Policy compiler with proof",
  github: "https://github.com/Adityamtl/rider-policy-compiler",
  demo: "https://rider-phi-ebon.vercel.app",
  hackathon: "Zyrelyx Global AI Hackathon 2026",
};

export const NAV = [
  { href: "/workspace", label: "Overview", icon: "gauge" },
  { href: "/workspace/wording", label: "Wording", icon: "file-text" },
  { href: "/workspace/rules", label: "Rules", icon: "scale" },
  { href: "/workspace/counterexamples", label: "Counterexamples", icon: "flask" },
  { href: "/workspace/compile", label: "Compile run", icon: "bot" },
  { href: "/workspace/decisions", label: "Decisions", icon: "gavel" },
  { href: "/workspace/simulator", label: "Claims simulator", icon: "play" },
  { href: "/workspace/impact", label: "Impact studio", icon: "sliders" },
  { href: "/workspace/certificate", label: "Certificate", icon: "award" },
] as const;
