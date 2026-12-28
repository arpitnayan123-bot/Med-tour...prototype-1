import type { Metadata } from "next";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import CaseLookupClient from "@/components/CaseLookupClient";

export const metadata: Metadata = {
  title: "Open your care file · Nexura",
  description:
    "Open your private care file with your case reference and private token to see your quote, documents, messages and next steps.",
  robots: { index: false, follow: false },
};

export default function CaseLookupPage() {
  return (
    <main className="bg-grid relative min-h-screen">
      <div className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-60" />
      <SiteNav />
      <CaseLookupClient />
      <SiteFooter />
    </main>
  );
}
