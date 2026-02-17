import { ImageResponse } from 'next/og'

export const runtime = 'edge'
export const size = { width: 32, height: 32 }
export const contentType = 'image/png'

export default function Icon() {
    return new ImageResponse(
        (
            <div
                style={{
                    fontSize: 24,
                    background: 'transparent',
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}
            >
                <svg viewBox="0 0 100 120" width="32" height="32" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                        <linearGradient id="alosGradient" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#0F172A" />
                            <stop offset="100%" stopColor="#1E293B" />
                        </linearGradient>
                    </defs>
                    <path d="M50 0 L100 20 L100 60 C100 95 75 115 50 120 C25 115 0 95 0 60 L0 20 Z" fill="#0F172A" />
                    <rect x="35" y="30" width="6" height="45" fill="#FFFFFF" opacity="0.9" />
                    <rect x="49" y="25" width="6" height="55" fill="#FFFFFF" />
                    <rect x="63" y="30" width="6" height="45" fill="#FFFFFF" opacity="0.9" />
                </svg>
            </div>
        ),
        { ...size }
    )
}
