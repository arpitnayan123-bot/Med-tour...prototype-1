"use client";

import Tornado from "./Tornado";

/**
 * Nexura-tuned wrappers around the Originkit Tornado/Vortex field.
 *
 *  - "ambient": warm rust / ochre ink on transparent, built for the cream paper
 *    background. Used as the fixed, page-wide backdrop (see AmbientVortex).
 *  - "ink": luminous cream / amber strands and orange comets on transparent,
 *    built to sit inside the deep espresso bands and dark panels.
 *
 * Radii are smaller than the authored default and particle counts are trimmed
 * so the field reads as a background and still holds 60 fps alongside the
 * hero's satellite Earth.
 */

const AMBIENT_SHAPE = {
  topRadius: 235,
  waistRadius: 42,
  waistPosition: 50,
  bottomRadius: 820,
  twist: 3,
} as const;

const INK_SHAPE = {
  topRadius: 300,
  waistRadius: 48,
  waistPosition: 50,
  bottomRadius: 980,
  twist: 3,
} as const;

export type VortexVariant = "ambient" | "ink";

export default function VortexBackdrop({
  variant = "ambient",
  className = "",
}: {
  variant?: VortexVariant;
  className?: string;
}) {
  if (variant === "ink") {
    return (
      <div aria-hidden className={`pointer-events-none select-none ${className}`}>
        <Tornado
          background="transparent"
          {...INK_SHAPE}
          zoom={68}
          speed={8}
          direction="right"
          lineOptions={{ count: 120, color: "#f3d5ad", glow: 9 }}
          dotOptions={{ count: 2600, size: 16, color: "#f0c28a", glow: 8, flicker: 9 }}
          cometOptions={{ count: 5, speed: 6, color: "#f9731a", glow: 8, tail: 20, delay: 8, collide: 6 }}
          repel={false}
        />
      </div>
    );
  }

  return (
    <div aria-hidden className={`pointer-events-none select-none ${className}`}>
      <Tornado
        background="transparent"
        {...AMBIENT_SHAPE}
        zoom={64}
        speed={7}
        direction="right"
        lineOptions={{ count: 110, color: "#7a3418", glow: 7 }}
        dotOptions={{ count: 2200, size: 14, color: "#9c5a1c", glow: 6, flicker: 9 }}
        cometOptions={{ count: 4, speed: 5, color: "#b9502b", glow: 7, tail: 18, delay: 9, collide: 5 }}
        repel={false}
      />
    </div>
  );
}
