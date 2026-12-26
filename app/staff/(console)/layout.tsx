import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { currentStaff } from "@/lib/auth";
import StaffNav from "@/components/staff/StaffNav";
import ScrollReset from "@/components/staff/ScrollReset";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const user = await currentStaff();
  if (!user) redirect("/staff/login");
  return (
    <div className="min-h-screen">
      <ScrollReset />
      <StaffNav user={{ name: user.name, email: user.email, role: user.role, orgName: user.org_name }} />
      <div className="lg:pl-[248px]">
        <main className="mx-auto max-w-[1240px] px-4 py-6 sm:px-8 sm:py-9">{children}</main>
      </div>
    </div>
  );
}
