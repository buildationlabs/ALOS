import type { Config } from "tailwindcss";

export default {
    content: [
        "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    ],
    theme: {
        extend: {
            colors: {
                background: "var(--background)",
                foreground: "var(--foreground)",
                primary: {
                    DEFAULT: "#1e3a5f", // Deep Navy Blue
                    foreground: "#ffffff",
                    light: "#2c5282",
                },
                secondary: {
                    DEFAULT: "#4a5568", // Professional Gray
                    foreground: "#ffffff",
                },
                accent: {
                    DEFAULT: "#d4af37", // Gold
                    foreground: "#1e3a5f",
                },
                success: "#2f855a", // Forest Green
                warning: "#d69e2e", // Amber
                danger: "#c53030", // Crimson
                surface: {
                    DEFAULT: "#ffffff",
                    muted: "#f7fafc", // Light Gray background
                },
            },
            fontFamily: {
                sans: ["var(--font-inter)", "sans-serif"],
                mono: ["var(--font-jetbrains-mono)", "monospace"],
            },
            borderRadius: {
                lg: "0.5rem",
                md: "0.375rem",
                sm: "0.25rem",
            },
        },
    },
    plugins: [],
} satisfies Config;
