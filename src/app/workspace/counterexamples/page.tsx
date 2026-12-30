import type { Metadata } from "next";
import { CounterexamplesView } from "@/components/workspace/CounterexamplesView";

export const metadata: Metadata = { title: "Counterexamples" };

export default function CounterexamplesPage() {
  return <CounterexamplesView />;
}
