import type { Metadata } from "next";
import { WordingView } from "@/components/workspace/WordingView";

export const metadata: Metadata = { title: "Wording" };

export default function WordingPage() {
  return <WordingView />;
}
