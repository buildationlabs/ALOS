import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "#FFFFFF",
                }}
            >
                <svg width="144" height="144" viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <linearGradient id="alosAppleShield" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#0F172A" />
                            <stop offset="100%" stopColor="#1E293B" />
                        </linearGradient>
                    </defs>
                    <path
                        d="M128 16 L224 56 V128 C224 188 176 228 128 240 C80 228 32 188 32 128 V56 Z"
                        fill="url(#alosAppleShield)"
                    />
                    <rect x="116" y="72" width="24" height="96" rx="4" fill="#FFFFFF" />
                    <rect x="84" y="88" width="18" height="72" rx="4" fill="#FFFFFF" opacity="0.85" />
                    <rect x="154" y="88" width="18" height="72" rx="4" fill="#FFFFFF" opacity="0.85" />
                </svg>
            </div>
        ),
        { ...size }
    );
}
