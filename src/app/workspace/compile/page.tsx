import type { Metadata } from "next";
import { CompileView } from "@/components/workspace/CompileView";

export const metadata: Metadata = { title: "Compile run" };

export default function CompilePage() {
  return <CompileView />;
}
