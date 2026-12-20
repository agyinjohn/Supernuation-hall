import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AppProviders } from "@/components/providers";
import { Crest } from "@/components/crest";
import "./globals.css";

/**
 * The demo store reads localStorage, so every page renders in the browser.
 * Opt out of instant-navigation validation until the real API replaces it.
 */
export const instant = false;

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: {
    default: "Superannuation Hall | Room Allocation",
    template: "%s | Superannuation Hall",
  },
  description: "Room allocation system for Superannuation Hall.",
};

export const viewport: Viewport = {
  themeColor: "#174d3a",
};

function Loading() {
  return (
    <div className="grid min-h-dvh place-items-center" aria-busy="true">
      <div className="flex flex-col items-center gap-3 text-text-secondary">
        <Crest className="size-12 animate-pulse" />
        <p className="text-sm">Loading…</p>
      </div>
    </div>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-sm">
        <AppProviders fallback={<Loading />}>{children}</AppProviders>
      </body>
    </html>
  );
}
