import type { Metadata } from "next";

// The page's own title: a screen reader hears it when the page opens (Next announces the title of the page it arrives on).
export const metadata: Metadata = { title: "Scan a friend's QR — HCIrti" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
