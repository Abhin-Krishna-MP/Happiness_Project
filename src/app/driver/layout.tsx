import type { Metadata } from "next";
export const metadata: Metadata = { title: "My trips", robots: { index: false, follow: false } };
export default function DriverLayout({ children }: { children: React.ReactNode }) { return <div className="min-h-screen bg-ivory">{children}</div>; }
