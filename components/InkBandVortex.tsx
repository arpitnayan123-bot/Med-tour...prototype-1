"use client";

import { useEffect, useRef, useState } from "react";
import VortexBackdrop from "./VortexBackdrop";

/**
 * The dark-band tornado, mounted only while its host section is near the
 * viewport. Keeps the landing page to a single live WebGL field at the top of
 * the page and frees the context once the reader scrolls away.
 */
export default function InkBandVortex() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setLive(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setLive(entry.isIntersecting);
      },
      { rootMargin: "320px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={hostRef} aria-hidden className="vortex-ink-layer">
      {live ? <VortexBackdrop variant="ink" className="h-full w-full" /> : null}
    </div>
  );
}
