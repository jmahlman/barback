import type { MetadataRoute } from "next";

/**
 * What a browser needs to install Barback as an app: its own window with no
 * browser controls, a proper icon, and shortcuts from a long-press (Android)
 * or right-click (desktop). The icons are rendered from public/icon.svg by
 * scripts/make-app-icons.sh.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    // Fixed, so an installed copy stays the same app if start_url ever moves.
    id: "/",
    name: "Barback",
    short_name: "Barback",
    description:
      "Your home bar, organized. Track what you have, keep your recipes, and find out what you can make tonight.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0b0a0c",
    theme_color: "#0b0a0c",
    categories: ["food", "lifestyle"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Inventory",
        short_name: "Inventory",
        description: "What is behind your bar",
        url: "/inventory",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Recipes",
        short_name: "Recipes",
        description: "Your recipe book",
        url: "/recipes",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Discover",
        short_name: "Discover",
        description: "Cocktails you can make",
        url: "/discover",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
