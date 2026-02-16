# Deployment Guide: ALOS Web

## Vercel Deployment

1.  **Repository Connection:**
    -   Push `alos-web` directory to GitHub.
    -   Login to Vercel and create a new project.
    -   Select the GitHub repository.

2.  **Environment Variables:**
    Copy these from `.env.local` to Vercel Project Settings > Environment Variables:

    -   `NEXT_PUBLIC_SUPABASE_URL`: (From your Supabase Project)
    -   `NEXT_PUBLIC_SUPABASE_ANON_KEY`: (From your Supabase Project)
    -   `SUPABASE_SERVICE_ROLE_KEY`: (Required for Edge Functions if used)
    -   `GEMINI_API_KEY`: (Your Gemini AI Key)
    -   `NEXT_PUBLIC_APP_URL`: (Set to your Vercel URL, e.g., `https://alos-web.vercel.app`)

3.  **Build Settings:**
    -   Framework Preset: Next.js
    -   Build Command: `next build`
    -   Install Command: `npm install`
    -   Output Directory: `.next`

4.  **Database Migrations:**
    -   Since the schema is already created via MCP, you don't need to run migrations on deployment unless you change the schema.
    -   Ensure your Supabase project is active and accessible from Vercel (allow Vercel IP ranges if restricted).

## Supabase Updates

-   The Edge Functions (`calculate-risk-score`, `autonomous-monitor`) are currently implemented as frontend utility functions for the Demo.
-   To deploy them fully as Supabase Edge Functions later:
    1.  Install Supabase CLI locally.
    2.  Login: `supabase login`
    3.  Deploy: `supabase functions deploy calculate-risk-score`
    4.  Set secrets: `supabase secrets set GEMINI_API_KEY=...`

## Troubleshooting

-   **Auth Issues:**
    -   If login fails on production, ensure the `NEXT_PUBLIC_APP_URL` matches the deployed URL.
    -   Check Supabase Auth > URL Configuration > Site URL and Redirect URLs. Add `https://alos-web.vercel.app/**` to Allowed Redirect URLs.
-   **Missing Data:**
    -   Check RLS policies. The Demo data relies on `auth.uid()` matching the seed data.
    -   If users sign up fresh, they will need cases assigned to them manually or via an invite flow.
