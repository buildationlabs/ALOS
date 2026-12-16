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
                    DEFAULT: "#0f172a", // Deep Obsidian
                    foreground: "#ffffff",
                    light: "#1e293b",   // Slate Charcoal
                },
                secondary: {
                    DEFAULT: "#475569", // Cool Slate
                    foreground: "#ffffff",
                },
                accent: {
                    DEFAULT: "#f1f5f9", // Crisp Platinum
                    foreground: "#0f172a",
                },
                success: "#15803d",
                warning: "#b45309",
                danger: "#b91c1c",
                surface: {
                    DEFAULT: "#ffffff",
                    muted: "#f8fafc",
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
