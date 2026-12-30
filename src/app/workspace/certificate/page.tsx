import type { Metadata } from "next";
import { CertificateView } from "@/components/workspace/CertificateView";

export const metadata: Metadata = { title: "Certificate" };

export default function CertificatePage() {
  return <CertificateView />;
}
