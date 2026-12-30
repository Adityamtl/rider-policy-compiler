import type { Metadata } from "next";
import { SimulatorView } from "@/components/workspace/SimulatorView";

export const metadata: Metadata = { title: "Claims simulator" };

export default function SimulatorPage() {
  return <SimulatorView />;
}
