import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store-context";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "SuperHyperStore",
  description:
    "Open-source app and AI module store built on Komi Store with a zero-server GitHub CDN registry, ethical sponsors, multi-forge discovery, and the Universal Runtime Bridge.",
  openGraph: {
    title: "SuperHyperStore",
    description:
      "Open-source app and AI module store built on Komi Store with a zero-server GitHub CDN registry, ethical sponsors, multi-forge discovery, and the Universal Runtime Bridge.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-personality="manga"
      data-paper="day"
      data-accent="cobalt"
      data-motion="subtle"
      suppressHydrationWarning
    >
      <body>
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  );
}
