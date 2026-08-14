/**
 * Root layout — fonts, providers, and global styles.
 */
import type { Metadata, Viewport } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Timret — ጥምርት | Ethiopian Matchmaking",
    template: "%s | Timret",
  },
  description:
    "AI-powered matchmaking for Ethiopians. Find your life partner with deep compatibility matching that respects your culture and values.",
  keywords: ["Ethiopian matchmaking", "marriage", "Tigrayan", "ጥምርት"],
  authors: [{ name: "Timret Team" }],
  manifest: "/manifest.json",
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://timret.com",
    siteName: "Timret",
    title: "Timret — AI-Powered Ethiopian Matchmaking",
    description: "Find your life partner with deep compatibility matching.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f43f5e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
      </head>
      <body className="min-h-screen bg-neutral-50 text-gray-900 antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
