import type { Metadata, Viewport } from "next";
import "./globals.css";
import { siteUrl } from "@/lib/utils";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Happiness Projects — Kerala Tours, Fleet & Event Management, Thrissur", template: "%s · Happiness Projects" },
  description: "Curated Kerala and India tours, reliable Traveller, bus and Innova rentals, and complete event management — weddings, décor and Kerala Sadya catering — from Thrissur, Kerala.",
  icons: { icon: "/brand/favicon-48.png", apple: "/brand/apple-icon.png" },
  openGraph: { type: "website", siteName: "Happiness Projects", locale: "en_IN", images: ["/brand/logo-full-800.png"] },
  alternates: { canonical: "/" },
};
export const viewport: Viewport = { themeColor: "#073F38", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en-IN"><body>{children}</body></html>);
}
