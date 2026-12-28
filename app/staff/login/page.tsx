import type { Metadata } from "next";
import StaffLoginClient from "@/components/staff/StaffLoginClient";

export const metadata: Metadata = {
  title: "Staff sign in · Nexura",
  robots: { index: false, follow: false },
};

export default function StaffLoginPage() {
  return <StaffLoginClient />;
}
