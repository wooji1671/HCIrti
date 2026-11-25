import type { Metadata, Viewport } from "next";
import { Press_Start_2P, Nunito } from "next/font/google";
import "./globals.css";
import { PhoneFrame } from "@/components/PhoneFrame";

const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--font-pixel" });
const body = Nunito({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "HCIrti — What's your HCI researcher type?",
  description:
    "A story-driven quiz for CHI 2027: discover your HCI researcher type and find complementary collaborators.",
  applicationName: "HCIrti",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "HCIrti" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#f3efff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${pixel.variable} ${body.variable} h-full`}>
      <body className="min-h-full">
        <PhoneFrame>{children}</PhoneFrame>
      </body>
    </html>
  );
}
