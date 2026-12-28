"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";

const LINKS = [
  { href: "/#journey", label: "Journey" },
  { href: "/care", label: "Care pathways" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#trust", label: "Trust" },
  { href: "/case", label: "Track request" },
  { href: "/#faq", label: "FAQ" },
];

const MENU_LINKS = [
  { href: "/#journey", label: "Journey" },
  { href: "/care", label: "Care pathways" },
  { href: "/pricing", label: "Pricing" },
  { href: "/#corridors", label: "Corridors" },
  { href: "/#trust", label: "Trust" },
  { href: "/#faq", label: "FAQ" },
  { href: "/case", label: "Track request" },
];

export function Wordmark({ onDark = false }: { onDark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="relative grid h-8 w-8 place-items-center rounded-[10px] border border-[#7c2f14]/40 bg-gradient-to-b from-[#c65a32] to-[#a8441f] shadow-[inset_0_1px_0_rgba(255,225,200,0.35),0_6px_14px_-8px_rgba(120,48,20,0.7)]">
        <span className="absolute h-3.5 w-3.5 rounded-full border-[1.5px] border-[#f9fcfe]" />
        <span className="absolute h-1 w-1 rounded-full bg-[#f9fcfe]" />
        <span className="absolute right-[7px] top-[7px] h-1.5 w-1.5 rounded-full bg-[#f9fcfe]" />
      </span>
      <span className={`font-display text-[23px] leading-none tracking-[-0.012em] ${onDark ? "text-[#f4f9fc]" : "text-[#152531]"}`}>
        Nexura
      </span>
    </span>
  );
}

export default function SiteNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile sheet on Escape or when the layout reaches desktop widths.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const onResize = () => {
      if (mq.matches) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onResize);
    return () => {
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onResize);
    };
  }, [open]);

  const solid = scrolled || open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ${
        solid
          ? "border-b border-[#152531]/[0.07] bg-[#eaf2f8]/82 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_18px_40px_-32px_rgba(10,38,60,0.5)] backdrop-blur-2xl backdrop-saturate-150"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-[72px] max-w-[1240px] items-center justify-between px-5 sm:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
        <Link href="/" aria-label="Nexura home" className="shrink-0 lg:justify-self-start">
          <Wordmark />
        </Link>

        <div className="nav-pill hidden items-center lg:flex lg:justify-self-center">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="nav-link">
              {l.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-2.5 lg:flex lg:justify-self-end">
          <Link href="/staff/login" className="btn-ghost btn-sm !px-3.5 xl:!px-4">
            Staff sign in
          </Link>
          <Link href="/book" className="btn-primary btn-sm !px-4 xl:!px-5">
            Plan my care <ArrowUpRight size={15} strokeWidth={2.4} />
          </Link>
        </div>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="site-mobile-menu"
          onClick={() => setOpen((v) => !v)}
          className="icon-glass grid h-10 w-10 place-items-center lg:hidden"
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </nav>

      {open && (
        <div id="site-mobile-menu" className="menu-panel border-t border-white/70 bg-[#eef5fa]/95 backdrop-blur-2xl lg:hidden">
          <div className="mx-auto max-w-[640px] px-5 pb-8 pt-1 sm:px-8">
            {MENU_LINKS.map((l, i) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="group flex items-baseline gap-4 border-b border-[#152531]/[0.08] py-3.5"
              >
                <span className="font-mono text-[10px] font-medium tracking-[0.18em] text-[#a5461f]">0{i + 1}</span>
                <span className="font-display text-[27px] leading-none text-[#152531] transition-transform duration-200 group-hover:translate-x-1">
                  {l.label}
                </span>
                <ArrowUpRight size={15} className="ml-auto self-center text-[#7b90a0] opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
              </Link>
            ))}
            <div className="mt-7 grid gap-3">
              <Link href="/staff/login" className="btn-ghost btn-lg w-full" onClick={() => setOpen(false)}>
                Staff or partner sign in
              </Link>
              <Link href="/book" className="btn-primary btn-lg w-full" onClick={() => setOpen(false)}>
                Plan my care <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
