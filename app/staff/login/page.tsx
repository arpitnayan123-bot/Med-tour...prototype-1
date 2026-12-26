import type { Metadata } from "next";
import { isDemoMode } from "@/lib/security";
import StaffLoginClient from "@/components/staff/StaffLoginClient";

export const metadata: Metadata = {
  title: "Staff sign in · Nexura staff console",
  robots: { index: false, follow: false },
};

// Reads the runtime demo-mode flag on every request (never baked in at build time).
export const dynamic = "force-dynamic";

export default function StaffLoginPage() {
  return <StaffLoginClient demoMode={isDemoMode()} />;
}
