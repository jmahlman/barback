import type { Metadata, Viewport } from "next";
import "./globals.css";
import { InstallPromptListener } from "@/components/install-app";
import { UpdateNotice } from "@/components/update-notice";
import { OfflineNotice, ServiceWorkerRegistration } from "@/components/offline";

/**
 * iOS launch screens, for the moment between tapping the icon and the page
 * drawing. iOS picks the one whose size matches the device exactly, and only
 * reads them when the app is added to the home screen. Newer iOS versions
 * may show plain black instead, which is fine: the point is not white.
 * Rendered by scripts/make-app-icons.sh; keep the two lists in step.
 */
const LAUNCH_SCREENS: [width: number, height: number, ratio: number][] = [
  [375, 667, 2], [375, 812, 3], [390, 844, 3], [393, 852, 3], [402, 874, 3],
  [414, 896, 2], [414, 896, 3], [428, 926, 3], [430, 932, 3], [440, 956, 3],
  [768, 1024, 2], [820, 1180, 2], [834, 1194, 2], [1024, 1366, 2],
];

export const metadata: Metadata = {
  title: {
    default: "Barback",
    template: "%s · Barback",
  },
  description:
    "Your home bar, organized. Track what you have, keep your recipes, and find out what you can make tonight.",
  applicationName: "Barback",
  appleWebApp: {
    capable: true,
    title: "Barback",
    // Not "black-translucent": with it, iOS blurs whatever sits just under
    // the status bar, which smeared the offline strip and the top of the
    // header (seen on an iPhone 15). iOS reads this only when the app is
    // added to the home screen, so an existing install keeps the old look
    // until it is removed and added again.
    statusBarStyle: "black",
    startupImage: LAUNCH_SCREENS.map(([width, height, ratio]) => ({
      url: `/icons/launch/launch-${width}x${height}@${ratio}x.png`,
      media: `(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
    })),
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    // iOS uses this for the home screen; it rounds the corners itself.
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b0a0c",
  width: "device-width",
  initialScale: 1,
  // Allow pinch-zoom; forbidding it is an accessibility problem.
  maximumScale: 5,
  // Draw under the notch and home indicator, edge to edge. The layout keeps
  // its content clear of them with the safe-area insets.
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // Dark from the very first frame, before the stylesheet has loaded, so
    // the installed app does not flash white as it opens.
    <html lang="en" style={{ backgroundColor: "#0b0a0c", colorScheme: "dark" }}>
      <body className="min-h-dvh antialiased">
        <InstallPromptListener />
        <UpdateNotice />
        <ServiceWorkerRegistration />
        <OfflineNotice />
        {children}
      </body>
    </html>
  );
}
