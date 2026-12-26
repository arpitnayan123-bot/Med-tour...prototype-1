import type { Metadata } from "next";
import { isDemoMode } from "@/lib/security";
import SiteNav from "@/components/SiteNav";
import SiteFooter from "@/components/SiteFooter";
import CaseLookupClient from "@/components/CaseLookupClient";

export const metadata: Metadata = {
  title: "Open your care file · Nexura",
  robots: { index: false, follow: false },
};

// Demo tip visibility follows the runtime flag rather than the build environment.
export const dynamic = "force-dynamic";

export default function CaseLookupPage() {
  return (
    <main className="bg-grid relative min-h-screen">
      <div className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-60" />
      <SiteNav />
      <CaseLookupClient demoMode={isDemoMode()} />
      <SiteFooter />
    </main>
  );
}
