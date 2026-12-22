import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geist = localFont({ src: "./geist.woff2", weight: "100 900" });

export const metadata: Metadata = {
  title: "PHYND Labs | Interactive Aerospace Labs and Flight Simulator",
  description:
    "Explore the MQ-9 Reaper in six interactive 3D experiences, from aircraft anatomy and CT scanning to robotic assembly, wind tunnel tests, structural testing and flight.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={geist.className}>{children}</body>
    </html>
  );
}
