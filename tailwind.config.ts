import type { Config } from "tailwindcss";

/**
 * Happiness Projects design tokens.
 * Colours come from the brand brief; keep usage restrained:
 *  emerald  → premium sections & primary actions
 *  navy     → headings, professional UI
 *  ivory    → page backgrounds
 *  gold     → hairlines, small premium details only
 *  coral    → selected CTAs & highlights only
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2.5rem" }, screens: { "2xl": "1360px" } },
    extend: {
      colors: {
        emerald: { DEFAULT: "#073F38", 900: "#05302B", 800: "#073F38", 700: "#0C574A", 600: "#13705F", 100: "#DCE9E4" },
        forest: "#0C574A",
        navy: { DEFAULT: "#101B2B", 900: "#0A121D", 800: "#101B2B", 700: "#1C2A3E", 500: "#4A5568" },
        ivory: { DEFAULT: "#F7F4EC", 50: "#FCFBF7", 100: "#F7F4EC", 200: "#EEE8DA", 300: "#E2D9C5" },
        gold: { DEFAULT: "#C6A46A", 300: "#DCC394", 500: "#C6A46A", 700: "#9C7D47" },
        coral: { DEFAULT: "#E77D68", 600: "#D9654F", 100: "#FBE5DF" },
      },
      fontFamily: {
        display: ['"Cormorant Garamond Variable"', "Georgia", "serif"],
        sans: ['"Manrope Variable"', "system-ui", "sans-serif"],
      },
      fontSize: {
        "display-xl": ["clamp(3.25rem, 9vw, 8.5rem)", { lineHeight: "0.9", letterSpacing: "-0.02em" }],
        "display-lg": ["clamp(2.5rem, 5.5vw, 5rem)", { lineHeight: "0.98", letterSpacing: "-0.015em" }],
        "display-md": ["clamp(2rem, 3.6vw, 3.25rem)", { lineHeight: "1.05", letterSpacing: "-0.01em" }],
      },
      letterSpacing: { eyebrow: "0.22em" },
      borderRadius: { xl2: "1.25rem" },
      boxShadow: {
        soft: "0 1px 2px rgba(16,27,43,.04), 0 8px 24px -8px rgba(16,27,43,.12)",
        lift: "0 2px 4px rgba(16,27,43,.06), 0 24px 48px -16px rgba(16,27,43,.28)",
      },
      transitionTimingFunction: { lux: "cubic-bezier(.22,.61,.36,1)" },
      keyframes: {
        "scroll-cue": { "0%": { transform: "translateY(-100%)" }, "100%": { transform: "translateY(200%)" } },
        "spin-slow": { to: { transform: "rotate(360deg)" } },
        progress: { from: { transform: "scaleX(0)" }, to: { transform: "scaleX(1)" } },
      },
      animation: {
        "scroll-cue": "scroll-cue 1.8s cubic-bezier(.22,.61,.36,1) infinite",
        "spin-slow": "spin-slow 60s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
