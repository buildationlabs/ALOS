import { ImageResponse } from "next/og";

export const alt = "ALOS — Your Junior Associate | Autonomous Legal Operations OS";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "linear-gradient(135deg, #0F172A 0%, #1E293B 100%)",
                    padding: "64px",
                    fontFamily: "sans-serif",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: "#FFFFFF",
                        borderRadius: "36px",
                        padding: "56px 80px",
                        boxShadow: "0 25px 60px rgba(0, 0, 0, 0.35)",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "28px",
                        }}
                    >
                        <svg
                            width="124"
                            height="148"
                            viewBox="0 0 100 120"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <defs>
                                <linearGradient id="alosOgShield" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0%" stopColor="#0F172A" />
                                    <stop offset="100%" stopColor="#1E293B" />
                                </linearGradient>
                            </defs>
                            <path
                                d="M50 0 L100 20 L100 60 C100 95 75 115 50 120 C25 115 0 95 0 60 L0 20 Z"
                                fill="url(#alosOgShield)"
                            />
                            <rect x="35" y="30" width="6" height="45" fill="#FFFFFF" opacity="0.9" />
                            <rect x="49" y="25" width="6" height="55" fill="#FFFFFF" />
                            <rect x="63" y="30" width="6" height="45" fill="#FFFFFF" opacity="0.9" />
                        </svg>

                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "center",
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    fontSize: "96px",
                                    fontWeight: 800,
                                    letterSpacing: "14px",
                                    color: "#0F172A",
                                    lineHeight: 1,
                                }}
                            >
                                ALOS
                            </div>
                            <div
                                style={{
                                    display: "flex",
                                    fontSize: "24px",
                                    fontWeight: 600,
                                    letterSpacing: "5px",
                                    color: "#475569",
                                    marginTop: "14px",
                                    textTransform: "uppercase",
                                }}
                            >
                                YOUR JUNIOR ASSOCIATE
                            </div>
                        </div>
                    </div>

                    <div
                        style={{
                            display: "flex",
                            marginTop: "32px",
                            fontSize: "22px",
                            fontWeight: 500,
                            color: "#334155",
                            letterSpacing: "0.5px",
                        }}
                    >
                        Autonomous Legal Operations OS
                    </div>
                </div>
            </div>
        ),
        { ...size }
    );
}
