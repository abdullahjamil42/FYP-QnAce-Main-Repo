import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        qace: {
          dark: "#051a15",
          surface: "#082820",
          raised: "#0c3329",
          primary: "#c9efdc",
          accent: "#e3f8ee",
          text: "#e8f5ee",
          muted: "#8fb5a3",
          faint: "#5f8573",
        },
        // The old blue/violet scales now resolve to one mint accent so every
        // page that still names them follows the new palette.
        accent: {
          50: "#f0fbf5",
          100: "#e0f6ea",
          200: "#cdf0de",
          300: "#b5e6cf",
          400: "#9bd9bb",
          500: "#6fbf98",
          600: "#4ea37c",
          700: "#2f7a5b",
        },
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
