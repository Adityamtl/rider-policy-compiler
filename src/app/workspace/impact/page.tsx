import type { Metadata } from "next";
import { ImpactView } from "@/components/workspace/ImpactView";

export const metadata: Metadata = { title: "Impact studio" };

export default function ImpactPage() {
  return <ImpactView />;
}
