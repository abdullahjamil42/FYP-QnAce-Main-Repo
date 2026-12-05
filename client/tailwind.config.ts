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
          dark: "#0e0e10",
          surface: "#151517",
          raised: "#1c1c1f",
          primary: "#ff8a4c",
          accent: "#ffa070",
          text: "#ededee",
          muted: "#9a9aa2",
          faint: "#6c6c74",
        },
        // The old blue/violet scales now resolve to one warm accent so every
        // page that still names them follows the new palette.
        accent: {
          50: "#fff3ec",
          100: "#ffe2d2",
          200: "#ffc7a8",
          300: "#ffa878",
          400: "#ff8a4c",
          500: "#f2712e",
          600: "#d65a1f",
          700: "#a8441a",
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
