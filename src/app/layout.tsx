import type { Metadata, Viewport } from "next";
import { Jersey_20, Jersey_25, Pixelify_Sans, Press_Start_2P, Silkscreen, VT323 } from "next/font/google";
import { Suspense } from "react";
import { Music } from "@/components/Music";
import { PageAnnouncer } from "@/components/PageAnnouncer";
import { VIEWPORT_SCRIPT } from "@/lib/viewport";
import "./globals.css";

// Fonts used in the Figma frames.
const silkscreen = Silkscreen({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-silkscreen-src" });
// 400: the line under the start screen's logo (the logo itself is an image).
const pixelify = Pixelify_Sans({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-pixelify-src" });
const jersey20 = Jersey_20({ weight: "400", subsets: ["latin"], variable: "--font-jersey20-src" });
const jersey25 = Jersey_25({ weight: "400", subsets: ["latin"], variable: "--font-jersey25-src" });
const vt323 = VT323({ weight: "400", subsets: ["latin"], variable: "--font-vt323-src" });
const pressStart = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--font-press-src" });

export const metadata: Metadata = {
  title: "HCIrti — What's your HCI researcher type?",
  description:
    "A story-driven quiz for CHI 2027: discover your HCI researcher type and find complementary collaborators.",
  applicationName: "HCIrti",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "HCIrti" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  // The page reaches under the notch and the home indicator; <Stage> keeps the frame inside the safe area.
  viewportFit: "cover",
  // The on-screen keyboard lies over the page instead of resizing it, where the browser lets a page choose (Chrome, Firefox).
  interactiveWidget: "resizes-visual",
  colorScheme: "only light",
  // The start screen's colour; <Stage> updates it to each page's own.
  themeColor: "#fef4ff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fonts = [silkscreen, pixelify, jersey20, jersey25, vt323, pressStart].map((f) => f.variable).join(" ");
  return (
    // suppressHydrationWarning: the script below writes the screen's numbers on <html> before React hydrates.
    <html lang="en" className={`${fonts} h-full`} suppressHydrationWarning>
      <head>
        {/* Measures the screen while the HTML is parsed, so the first paint is already at the right scale (lib/viewport.ts). */}
        <script dangerouslySetInnerHTML={{ __html: VIEWPORT_SCRIPT }} />
      </head>
      <body className="min-h-full">
        {children}
        <PageAnnouncer />
        {/* Background music for every page; it reads the current path, hence the boundary. */}
        <Suspense fallback={null}>
          <Music />
        </Suspense>
      </body>
    </html>
  );
}
