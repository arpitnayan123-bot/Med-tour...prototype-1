"use client";

import { useEffect, useRef, useState } from "react";
import TerraDusk from "./TerraDusk";

/**
 * Decorative satellite Earth visual. The globe diameter is measured from the host
 * so the same component works on a phone and a desktop card.
 */
export default function HeroGlobe() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(500);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const measure = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      setSize(Math.max(180, Math.round(Math.min(w, h) * 0.82)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={hostRef} className="absolute inset-0">
      <TerraDusk
        size={size}
        background="#050d14"
        stars={5}
        drag
        hover={6.8}
        sun="cursor"
        speed={9.4}
      />

      {/* Caption overlay. Pointer events pass through to the globe. */}
      <div className="pointer-events-none absolute left-1/2 top-4 z-10 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-[#d9e7f1]/15 bg-[#07121b]/70 px-3.5 py-1.5 shadow-[inset_0_1px_0_rgba(214,234,248,0.08),0_16px_30px_-22px_rgba(0,0,0,0.8)] backdrop-blur-md sm:flex">
        <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#e08b58]" />
        <span className="mono-label whitespace-nowrap !text-[10px] text-[#cfdde7]">Earth from orbit · drag to spin</span>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-10 flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
        <div className="rounded-xl border border-[#d9e7f1]/12 bg-[#07121b]/78 px-3 py-2 shadow-[inset_0_1px_0_rgba(214,234,248,0.07)] backdrop-blur-md">
          <div className="mono-label !text-[9.5px] text-[#93a8b7]">Care, continued</div>
          <div className="mt-0.5 font-mono text-[11px] text-[#e4eef5]">
            <span className="text-[#e8a273]">one private file</span> · clear next steps
          </div>
        </div>
        <div className="rounded-xl border border-[#d9e7f1]/12 bg-[#07121b]/78 px-3 py-2 shadow-[inset_0_1px_0_rgba(214,234,248,0.07)] backdrop-blur-md sm:text-right">
          <div className="mono-label !text-[9.5px] text-[#93a8b7]">Support</div>
          <div className="mt-0.5 font-mono text-[11px] text-[#e4eef5]">
            coordinated <span className="text-[#e8a273]">by people</span>
          </div>
        </div>
      </div>
    </div>
  );
}
