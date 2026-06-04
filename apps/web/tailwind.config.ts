import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        portal: {
          ink: "#242321",
          panel: "#ffffff",
          line: "#d7d7d2",
          field: "#f5f6f3",
          teal: "#0f766e",
          amber: "#b7791f",
          rose: "#be3155",
          violet: "#6d5bd0"
        }
      },
      boxShadow: {
        soft: "0 12px 28px rgba(36, 35, 33, 0.08)"
      }
    }
  },
  plugins: []
} satisfies Config;
