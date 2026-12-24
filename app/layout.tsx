import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "./globals.css";
import AmbientVortex from "@/components/AmbientVortex";

export const metadata: Metadata = {
  title: "Nexura OS — The operating system for trusted medical travel",
  description:
    "Nexura OS turns an international care enquiry into a coordinated journey: itemised quotes, clinical review, visa file, payments through a licensed partner, and follow-up — in one audited workspace.",
  applicationName: "Nexura OS",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#f4eddf",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AmbientVortex />
        {children}
      </body>
    </html>
  );
}
