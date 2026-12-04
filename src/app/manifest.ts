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
    // The owner's logo (public/icons/app-logo.png), scaled by scripts/assets/build-icons.py; the tab and
    // iOS icons are the files beside this one (favicon.ico, icon.png, apple-icon.png).
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      // Android cuts this one to its own shape: the logo is smaller in it, so nothing of it is cut off.
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
