import VortexBackdrop from "./VortexBackdrop";

/**
 * Page-wide background tornado, mounted once in the root layout.
 *
 * Fixed to the viewport at z-index -1 so it paints above the body's paper
 * gradients and below every screen's content. The field is centred on every
 * breakpoint, masked with a soft ellipse so it dissolves into the paper at the
 * edges, and sits at lower strength on narrow screens. Opaque powder-blue and deep navy
 * bands cover it naturally, giving the site a rhythm. Non-interactive: pointer
 * events pass straight through to the page.
 */
export default function AmbientVortex() {
  return (
    <div className="ambient-vortex" aria-hidden>
      <div className="ambient-vortex__field">
        <VortexBackdrop variant="ambient" className="h-full w-full" />
      </div>
    </div>
  );
}
