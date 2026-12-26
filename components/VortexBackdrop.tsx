"use client";

import Tornado from "./Tornado";

/**
 * Nexura-tuned wrappers around the Originkit Tornado/Vortex field.
 *
 *  - "ambient": marine-blue ink on transparent, built for the powder-blue paper
 *    background (multiply blend, see AmbientVortex), with terracotta embers.
 *  - "ink": luminous ice-blue strands and pale docks with warm amber comets on
 *    transparent, built to sit inside the deep navy bands and dark panels.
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
          lineOptions={{ count: 120, color: "#c5ddf1", glow: 9 }}
          dotOptions={{ count: 2600, size: 16, color: "#a8c9e6", glow: 8, flicker: 9 }}
          cometOptions={{ count: 5, speed: 6, color: "#f0a468", glow: 8, tail: 20, delay: 8, collide: 6 }}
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
        lineOptions={{ count: 110, color: "#3f6a94", glow: 7 }}
        dotOptions={{ count: 2200, size: 14, color: "#5f87ab", glow: 6, flicker: 9 }}
        cometOptions={{ count: 4, speed: 5, color: "#b9502b", glow: 7, tail: 18, delay: 9, collide: 5 }}
        repel={false}
      />
    </div>
  );
}
