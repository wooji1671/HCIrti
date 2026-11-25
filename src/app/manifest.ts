import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HCIrti — HCI Researcher Type Indicator",
    short_name: "HCIrti",
    description: "Discover your HCI researcher type at CHI 2027.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f3efff",
    theme_color: "#8b5cf6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
