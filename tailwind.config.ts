import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#050B16",
          900: "#0A1324",
          850: "#0E1B33",
          800: "#122340",
          700: "#1A3054",
        },
        signal: {
          red: "#FF3B4E",
          amber: "#FFB020",
          cyan: "#00D4FF",
          emerald: "#10B981",
          purple: "#A855F7",
        },
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "Cascadia Code", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        glass: "0 8px 32px rgba(0, 0, 0, 0.35)",
        glowCyan: "0 0 24px rgba(0, 212, 255, 0.25)",
        glowRed: "0 0 24px rgba(255, 59, 78, 0.3)",
      },
      backgroundImage: {
        "grid-pattern":
          "linear-gradient(to right, rgba(0, 212, 255, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(0, 212, 255, 0.06) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};

export default config;
