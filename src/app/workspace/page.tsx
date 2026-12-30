import type { Metadata } from "next";
import { OverviewView } from "@/components/workspace/OverviewView";

export const metadata: Metadata = { title: "Overview" };

export default function WorkspaceOverviewPage() {
  return <OverviewView />;
}
