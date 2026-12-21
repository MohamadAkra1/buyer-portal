import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F5F7FA",
        surface: "#FFFFFF",
        ink: {
          DEFAULT: "#172033",
          soft: "#475569",
          // #5D6B80: контраст ≥ 4.9:1 на canvas/surface/accent-soft/warning-soft
          muted: "#5D6B80",
        },
        accent: {
          DEFAULT: "#2563EB",
          soft: "#EFF6FF",
          border: "#BFDBFE",
        },
        success: {
          DEFAULT: "#15803D",
          soft: "#F0FDF4",
          border: "#BBF7D0",
        },
        warning: {
          DEFAULT: "#B45309",
          soft: "#FFFBEB",
          border: "#FDE68A",
        },
        danger: {
          DEFAULT: "#B91C1C",
          soft: "#FEF2F2",
          border: "#FECACA",
        },
        line: "#E2E8F0",
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          ...defaultTheme.fontFamily.sans,
        ],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgb(23 32 51 / 0.05), 0 1px 3px 0 rgb(23 32 51 / 0.06)",
        pop: "0 4px 12px 0 rgb(23 32 51 / 0.10)",
      },
    },
  },
  plugins: [],
};

export default config;
