"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Activity, FileText, LayoutDashboard, ListChecks, LogOut, Menu, Scale, X } from "lucide-react";
import { Wordmark } from "@/components/SiteNav";

const LINKS = [
  { href: "/staff", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/staff/cases", label: "Cases", icon: ListChecks, exact: false },
  { href: "/staff/finance", label: "Finance & ledger", icon: Scale, exact: false },
  { href: "/staff/audit", label: "Audit log", icon: Activity, exact: false },
];

export default function StaffNav({ user }: { user: { name: string; email: string; role: string; orgName?: string } }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/staff/login");
    router.refresh();
  }

  const nav = (
    <>
      <div className="px-2">
        <Link href="/" aria-label="Nexura home" onClick={() => setOpen(false)}>
          <Wordmark />
        </Link>
        <div className="mt-2 pl-1 text-[11px] text-[#8d7a65]">Staff console · {user.orgName ?? "Pilot ops"}</div>
      </div>
      <nav className="mt-8 flex flex-1 flex-col gap-1">
        {LINKS.map((l) => {
          const active = l.exact ? pathname === l.href : pathname.startsWith(l.href);
          return (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
                active ? "bg-[#b9502b]/12 text-[#2b211a]" : "text-[#6f5d4c] hover:bg-[#3a2c22]/[0.04] hover:text-[#2b211a]"
              }`}
            >
              <l.icon size={16} className={active ? "text-[#a5461f]" : ""} />
              {l.label}
              {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#b9502b]" />}
            </Link>
          );
        })}
      </nav>
      <div className="mt-6 rounded-2xl border border-[#3a2c22]/8 bg-[#3a2c22]/[0.025] p-3.5">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#b9502b]/15 font-mono text-[12px] font-semibold text-[#a5461f]">
            {user.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-[#2b211a]">{user.name}</div>
            <div className="truncate font-mono text-[10.5px] text-[#7f6c58]">{user.role} · {user.email}</div>
          </div>
        </div>
        <button type="button" onClick={logout} disabled={busy} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#3a2c22]/10 px-3 py-2 text-[12.5px] font-semibold text-[#5a493b] transition-colors hover:border-[#3a2c22]/25 hover:text-[#2b211a] disabled:opacity-50">
          <LogOut size={13} /> Sign out
        </button>
      </div>
      <Link href="/" className="mt-3 flex items-center justify-center gap-1.5 text-[11.5px] text-[#8d7a65] hover:text-[#5a493b]">
        <FileText size={12} /> Back to patient site
      </Link>
    </>
  );

  return (
    <>
      {/* mobile top bar */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[#3a2c22]/8 bg-[#f4eddf]/90 px-4 backdrop-blur-xl lg:hidden">
        <Wordmark />
        <button type="button" onClick={() => setOpen((v) => !v)} aria-label="Toggle navigation" className="grid h-9 w-9 place-items-center rounded-full border border-[#3a2c22]/12 text-[#2b211a]">
          {open ? <X size={17} /> : <Menu size={17} />}
        </button>
      </div>
      {open && (
        <div className="fixed inset-x-0 top-14 z-40 flex max-h-[calc(100vh-56px)] flex-col overflow-y-auto border-b border-[#3a2c22]/10 bg-[#f6efe2] px-4 pb-5 pt-4 lg:hidden">
          {nav}
        </div>
      )}

      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col border-r border-[#3a2c22]/8 bg-[#ece1cd] px-4 py-6 lg:flex">{nav}</aside>
    </>
  );
}
