import type { Metadata } from "next";
import { DecisionsView } from "@/components/workspace/DecisionsView";

export const metadata: Metadata = { title: "Decisions" };

export default function DecisionsPage() {
  return <DecisionsView />;
}
