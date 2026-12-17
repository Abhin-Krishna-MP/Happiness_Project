import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Teach tailwind-merge our custom font-size tokens so it doesn't treat them as colours.
const twMerge = extendTailwindMerge({ extend: { classGroups: { "font-size": [{ text: ["display-xl", "display-lg", "display-md"] }] } } });
export const cn = (...c: ClassValue[]) => twMerge(clsx(c));
export const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
