# Autonomous Legal Operations System (ALOS)

A hybrid AI-powered internal governance and operations system designed for small-to-mid-sized law firms.

## Project Overview

ALOS functions as an AI Chief of Staff that monitors cases, detects risks, generates recommendations, and escalates inaction automatically. It outperforms existing Court Tracking Systems (CTS) by introducing **autonomous governance**.

### Key Features

1.  **Autonomous Risk Scoring**: dynamic risk calculation (0-100) based on deadlines, documents, and billing status.
2.  **Personal AI Assistant**: Personalized daily briefing highlighting urgent matters.
3.  **Proactive Recommendations**: AI-generated action items (e.g., "File motion to suppress").
4.  **Escalation Protocol**: Automatic escalation to Managing Partner after 48h of inactivity on critical tasks.
5.  **Secure Document Management**: Encrypted storage for case files.

## Technology Stack

-   **Frontend**: Next.js 14 (App Router), React, Tailwind CSS
-   **Backend**: Supabase (PostgreSQL, Auth, RLS, Storage)
-   **AI**: Google Gemini Pro (via API)
-   **Design**: "Big Law" Professional Theme (Deep Navy, Gold, Gray)

## Getting Started

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/your-org/alos-web.git
    cd alos-web
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Set up Environment Variables:**
    Copy `.env.example` to `.env.local` and fill in your keys:
    ```env
    NEXT_PUBLIC_SUPABASE_URL=...
    NEXT_PUBLIC_SUPABASE_ANON_KEY=...
    GEMINI_API_KEY=...
    ```

4.  **Run the development server:**
    ```bash
    npm run dev
    ```

5.  **Open [http://localhost:3000](http://localhost:3000)** in your browser.

## Demo Walkthrough

1.  **Login** as **Sarah Okonkwo (Associate)**.
    -   See the AI Briefing highlighting urgent matters.
    -   Click on "Active Cases".
    -   Observe the High Risk case "State v. Johnson".

2.  **Explore Case Details**:
    -   Click "View" on "State v. Johnson".
    -   See the risk score breakdown (+30 pts for upcoming hearing).
    -   Check pending recommendations.

3.  **Login** as **John Adeyemi (Managing Partner)**.
    -   See the "Escalation Dashboard" or filtered view showing overdue recommendations.

## deployment

Ideally deployed to Vercel (Frontend) + Supabase (Backend).
See `DEPLOYMENT.md` for details.
