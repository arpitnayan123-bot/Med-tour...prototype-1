"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";

const LINKS = [
  { href: "/#journey", label: "Journey" },
  { href: "/#platform", label: "Platform" },
  { href: "/#corridors", label: "Corridors" },
  { href: "/#trust", label: "Trust" },
  { href: "/#evidence", label: "Evidence" },
];

export function Wordmark({ onDark = false }: { onDark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="relative grid h-8 w-8 place-items-center rounded-[10px] border border-[#7c2f14]/40 bg-gradient-to-b from-[#c65a32] to-[#a8441f] shadow-[inset_0_1px_0_rgba(255,225,200,0.35),0_6px_14px_-8px_rgba(120,48,20,0.7)]">
        <span className="absolute h-3.5 w-3.5 rounded-full border-[1.5px] border-[#fdf8ee]" />
        <span className="absolute h-1 w-1 rounded-full bg-[#fdf8ee]" />
        <span className="absolute right-[7px] top-[7px] h-1.5 w-1.5 rounded-full bg-[#fdf8ee]" />
      </span>
      <span className={`font-display text-[23px] leading-none ${onDark ? "text-[#f8f0e3]" : "text-[#2b211a]"}`}>
        Nexura
        <span className={`ml-1 font-mono text-[9px] font-medium tracking-[0.22em] ${onDark ? "text-[#e8a273]" : "text-[#a5461f]"}`}>OS</span>
      </span>
    </span>
  );
}

export default function SiteNav({ overDark = false }: { overDark?: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const solid = scrolled || open;
  // Over a dark hero the top bar starts light; it turns into the cream paper
  // bar as soon as the page scrolls or the mobile menu opens.
  const onDark = overDark && !solid;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,box-shadow,backdrop-filter] duration-300 ${
        solid
          ? "border-b border-[#3a2c22]/10 bg-[#f6f0e3]/88 shadow-[0_18px_34px_-30px_rgba(74,46,24,0.55)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-[68px] max-w-[1240px] items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="Nexura OS home" className="shrink-0">
          <Wordmark onDark={onDark} />
        </Link>

        <div
          className={`hidden items-center gap-7 rounded-full border px-7 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-md lg:flex ${
            onDark ? "border-white/15 bg-[#06101b]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]" : "border-[#3a2c22]/10 bg-[#fbf7ee]/55"
          }`}
        >
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={`group relative text-[13px] font-semibold transition-colors ${onDark ? "text-[#ecdfcd] hover:text-white" : "text-[#5a493b] hover:text-[#2b211a]"}`}
            >
              {l.label}
              <span className={`absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100 ${onDark ? "bg-[#f0b083]" : "bg-[#b9502b]"}`} />
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-4 lg:flex">
          <Link
            href="/staff/login"
            className={`text-[13px] font-semibold underline underline-offset-4 transition-colors ${
              onDark
                ? "text-[#efe3d2] decoration-white/30 hover:text-white hover:decoration-[#f0b083]"
                : "text-[#5a493b] decoration-[#3a2c22]/25 hover:text-[#2b211a] hover:decoration-[#b9502b]"
            }`}
          >
            Staff console
          </Link>
          <Link href="/book" className="btn-primary !px-5 !py-2.5 !text-[13px]">
            Plan my care <ArrowUpRight size={15} strokeWidth={2.4} />
          </Link>
        </div>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={`grid h-10 w-10 place-items-center rounded-full border transition-colors lg:hidden ${
            onDark
              ? "border-white/25 bg-[#06101b]/35 text-[#f8f0e3] backdrop-blur-md hover:border-[#f0b083]/60"
              : "border-[#3a2c22]/20 bg-[#fbf7ee]/70 text-[#2b211a] hover:border-[#b9502b]/50"
          }`}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-[#3a2c22]/10 bg-[#f8f2e6]/97 px-5 pb-7 pt-3 backdrop-blur-xl lg:hidden">
          {LINKS.map((l, i) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="flex items-baseline gap-4 border-b border-[#3a2c22]/8 py-3.5"
            >
              <span className="font-mono text-[10px] text-[#a5461f]">0{i + 1}</span>
              <span className="font-display text-[26px] leading-none text-[#2b211a]">{l.label}</span>
            </a>
          ))}
          <Link href="/staff/login" className="mt-4 inline-block text-[13px] font-semibold text-[#5a493b] underline underline-offset-4">
            Staff console
          </Link>
          <Link href="/book" className="btn-primary mt-4 w-full" onClick={() => setOpen(false)}>
            Plan my care <ArrowUpRight size={15} />
          </Link>
        </div>
      )}
    </header>
  );
}
