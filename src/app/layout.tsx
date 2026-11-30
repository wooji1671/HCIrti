import type { Metadata, Viewport } from "next";
import { Jersey_20, Jersey_25, Pixelify_Sans, Press_Start_2P, Silkscreen, VT323 } from "next/font/google";
import { Suspense } from "react";
import { Music } from "@/components/Music";
import "./globals.css";

// Fonts used in the Figma frames.
const silkscreen = Silkscreen({ weight: ["400", "700"], subsets: ["latin"], variable: "--font-silkscreen-src" });
const pixelify = Pixelify_Sans({ weight: "700", subsets: ["latin"], variable: "--font-pixelify-src" });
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
  viewportFit: "cover",
  themeColor: "#1a1530",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const fonts = [silkscreen, pixelify, jersey20, jersey25, vt323, pressStart].map((f) => f.variable).join(" ");
  return (
    <html lang="en" className={`${fonts} h-full`}>
      <body className="min-h-full">
        {children}
        {/* Background music for every page; it reads the current path, hence the boundary. */}
        <Suspense fallback={null}>
          <Music />
        </Suspense>
      </body>
    </html>
  );
}
