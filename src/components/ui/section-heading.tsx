import { cn } from "@/lib/utils";
import { Reveal } from "./reveal";

export function SectionHeading({ eyebrow, title, intro, align = "left", tone = "dark", className }: {
  eyebrow: string; title: React.ReactNode; intro?: string; align?: "left" | "center"; tone?: "dark" | "light"; className?: string;
}) {
  return (
    <Reveal className={cn("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      <div className={cn("flex items-center gap-3", align === "center" && "justify-center")}>
        <span className="hairline" />
        <p className={cn("eyebrow", tone === "dark" ? "text-forest" : "text-gold-300")}>{eyebrow}</p>
      </div>
      <h2 className={cn("mt-5 font-display text-display-md font-medium", tone === "dark" ? "text-navy" : "text-ivory")}>{title}</h2>
      {intro && <p className={cn("mt-5 text-base leading-relaxed sm:text-lg", tone === "dark" ? "text-navy-500" : "text-ivory/75")}>{intro}</p>}
    </Reveal>
  );
}
