import type { Metadata } from "next";

// The page's own title: a screen reader hears it when the page opens (Next announces the title of the page it arrives on).
// A card's link is what people pass on, so its title still says what the game is.
export const metadata: Metadata = { title: "HCIrti card — What's your HCI researcher type?" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
