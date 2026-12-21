import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geist = localFont({src:"./geist.woff2", weight:"100 900"});

export const metadata: Metadata = {
  title: "Phynd Labs | MQ-9 Reaper",
  description: "Explore the MQ-9 Reaper, the first aircraft in the Phynd Labs military drone simulator.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body className={geist.className}>{children}</body></html>;
}
