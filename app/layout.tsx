import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geist = localFont({ src: "./geist.woff2", weight: "100 900" });

export const metadata: Metadata = {
  title: "PHYND Labs | Drone Flight Simulation",
  description:
    "Discover PHYND Labs and explore the MQ-9 Reaper in an interactive browser-based flight simulation across four environments.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className={geist.className}>{children}</body>
    </html>
  );
}
