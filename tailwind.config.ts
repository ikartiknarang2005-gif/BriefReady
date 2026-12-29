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
        sans: ["var(--font-inter)", "Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
      colors: {
        canvas: "#FAF9F7",
        surface: "#FFFFFF",
        "surface-muted": "#F3F2EE",
        "surface-hover": "#ECEAE4",
        border: "#E6E4DF",
        "border-strong": "#D4D1CA",
        ink: {
          DEFAULT: "#18181B",
          secondary: "#5E5E66",
          muted: "#7E7E87",
        },
        accent: {
          DEFAULT: "#2747B0",
          hover: "#1E388E",
          soft: "#EEF2FF",
          border: "#C7D4F5",
        },
        status: {
          success: "#1E6B47",
          "success-bg": "#ECFDF5",
          "success-border": "#B8E4CF",
          warning: "#9A5B13",
          "warning-bg": "#FEF7EC",
          "warning-border": "#F2D5A7",
          critical: "#A82828",
          "critical-bg": "#FEF2F2",
          "critical-border": "#F1C4C4",
          info: "#334E8C",
          "info-bg": "#EFF4FF",
          "info-border": "#C5D5F5",
        },
      },
    },
  },
  plugins: [],
};

export default config;
