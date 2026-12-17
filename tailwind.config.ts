import type { Config } from "tailwindcss";

/**
 * Happiness Projects design tokens.
 * Foundational luxury concierge palette:
 *  - Deep forest green (#092C25) & Dark evergreen (#061E19)
 *  - Premium teal (#167C75)
 *  - Warm ivory (#F7F1E7) & Soft cream (#EDE5D7)
 *  - Sunset coral (#FF7155) for key actions
 *  - Muted champagne gold (#D6B77A) for refined accents
 *  - Primary dark ink (#172A25)
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2.5rem" },
      screens: { "2xl": "1360px" },
    },
    extend: {
      colors: {
        emerald: {
          DEFAULT: "#092C25",
          950: "#061E19",
          900: "#061E19",
          800: "#092C25",
          700: "#167C75",
          600: "#167C75",
          100: "#DCECE8",
        },
        evergreen: "#061E19",
        forest: "#167C75",
        teal: {
          DEFAULT: "#167C75",
          600: "#126761",
          100: "#DAF0ED",
        },
        navy: {
          DEFAULT: "#172A25",
          900: "#061E19",
          800: "#172A25",
          700: "#243E37",
          500: "#4A5E58",
        },
        ivory: {
          DEFAULT: "#F7F1E7",
          50: "#FCF9F4",
          100: "#F7F1E7",
          200: "#EDE5D7",
          300: "#DFD3BF",
        },
        cream: "#EDE5D7",
        gold: {
          DEFAULT: "#D6B77A",
          300: "#E6CEA0",
          500: "#D6B77A",
          700: "#9E7E44",
        },
        coral: {
          DEFAULT: "#FF7155",
          600: "#E65A3E",
          100: "#FFE8E2",
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond Variable"', "Georgia", "serif"],
        sans: [
          '"Manrope Variable"',
          '"Noto Sans Malayalam"',
          '"Noto Sans Devanagari"',
          "system-ui",
          "sans-serif",
        ],
      },
      fontSize: {
        "display-xl": ["clamp(3.15rem, 8.2vw, 7.5rem)", { lineHeight: "0.94", letterSpacing: "-0.02em" }],
        "display-lg": ["clamp(2.35rem, 5.2vw, 4.75rem)", { lineHeight: "1.0", letterSpacing: "-0.015em" }],
        "display-md": ["clamp(1.9rem, 3.5vw, 3.15rem)", { lineHeight: "1.06", letterSpacing: "-0.012em" }],
      },
      letterSpacing: { eyebrow: "0.22em" },
      borderRadius: { xl2: "1.25rem", xl3: "1.75rem" },
      boxShadow: {
        soft: "0 1px 2px rgba(6,30,25,.05), 0 10px 28px -10px rgba(6,30,25,.12)",
        lift: "0 4px 10px rgba(6,30,25,.07), 0 24px 54px -16px rgba(6,30,25,.26)",
        glass: "inset 0 1px 0 rgba(255,255,255,.45), 0 18px 42px -18px rgba(6,30,25,.42)",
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
