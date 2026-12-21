import type { Metadata } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store-context";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "SuperHyperStore",
  description:
    "Open-source app and AI module store by superhypersource with a Git-backed CDN registry, multi-forge discovery, Merge Studio, and Runtime Bridge.",
  icons: {
    icon: "/hyperstore-logo.jpg",
    apple: "/hyperstore-logo.jpg",
  },
  openGraph: {
    title: "SuperHyperStore",
    description:
      "Open-source app and AI module store by superhypersource with a Git-backed CDN registry, multi-forge discovery, Merge Studio, and Runtime Bridge.",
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
      data-personality="hyper"
      data-paper="light"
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
