"use client";

import { useEffect, useRef, useState } from "react";
import TerraDusk from "./TerraDusk";

/**
 * Hero planet: the Terra Dusk satellite Earth (real NASA imagery, low sun,
 * city lights, drifting clouds and atmosphere) plus the truthful posture HUD.
 * The globe diameter is measured from the host so the same component works on
 * a 390 px phone and a 1440 px desktop card.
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
        background="#090604"
        stars={5}
        drag
        hover={6.8}
        sun="cursor"
        speed={9.4}
      />

      {/* HUD overlay: engineered, not decorative. Pointer events pass through to the globe. */}
      <div className="pointer-events-none absolute left-1/2 top-4 z-10 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-[#f5e7d2]/15 bg-[#120d0a]/70 px-3.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,235,210,0.08),0_16px_30px_-22px_rgba(0,0,0,0.8)] backdrop-blur-md sm:flex">
        <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-[#e08b58]" />
        <span className="mono-label whitespace-nowrap !text-[10px] text-[#e3d3bd]">Earth from orbit · drag to spin</span>
      </div>

      <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-10 flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
        <div className="rounded-xl border border-[#f5e7d2]/12 bg-[#120d0a]/78 px-3 py-2 shadow-[inset_0_1px_0_rgba(255,235,210,0.07)] backdrop-blur-md">
          <div className="mono-label !text-[9.5px] text-[#b9a288]">Quote engine</div>
          <div className="mt-0.5 font-mono text-[11px] text-[#efe3d1]">
            <span className="text-[#e8a273]">server-recomputed</span> · never trusted
          </div>
        </div>
        <div className="rounded-xl border border-[#f5e7d2]/12 bg-[#120d0a]/78 px-3 py-2 shadow-[inset_0_1px_0_rgba(255,235,210,0.07)] backdrop-blur-md sm:text-right">
          <div className="mono-label !text-[9.5px] text-[#b9a288]">Trust posture</div>
          <div className="mt-0.5 font-mono text-[11px] text-[#efe3d1]">
            RBAC <span className="text-[#e8a273]">on</span> · ledger <span className="text-[#e3b878]">append-only</span>
          </div>
        </div>
      </div>
    </div>
  );
}
