# QA Testing Plan: ALOS (Autonomous Legal Operations OS)

This document outlines the strategy for verifying the stability and reliability of the ALOS platform as it transitions from a demo state to a production-ready "Junior Associate" engine.

## 1. Automated Testing Strategy

### A. Unit Testing (Logic & Calculations)
- **Target:** `src/lib/risk_engine.ts`, `src/lib/escalation_engine.ts`.
- **Tool:** [Vitest](https://vitest.dev/) or Jest.
- **Key Tests:**
    - Verify "Stalled" status is triggered after X days correctly.
    - Verify "At Risk" status is triggered for deadlines < 48h.
    - Verify escalation levels increment correctly based on hours open.
    - Mock Supabase client to test logic independently of the database.

### B. End-to-End (E2E) Testing (User Flows)
- **Target:** Signup, Login, Dashboard state changes.
- **Tool:** [Playwright](https://playwright.dev/).
- **Key Tests:**
    - **Fresh Signup Flow:** User signs up -> Sees "Welcome to ALOS" empty state -> No demo data visible.
    - **Dashboard Rendering:** Ensure `MetricCard` shows correct counts from the database.
    - **Vision Readiness:** Verify `AIBriefingCard` renders "Analyzing firm data..." when cases exist.

### C. Integration Testing (AI Behaviors)
- **Target:** `src/lib/gemini.ts`, `src/lib/operational_tools.ts`.
- **Key Tests:**
    - Validate that tool-calling returns structured data for questions like "Show me all high-risk cases".
    - Smoke test for Daily AI Brief generation (ensure no crashes on empty data).

---

## 2. Manual Verification Checklist (User/Developer)

### Phase 1: Authentication & Cleanup
- [ ] **Reset Verification:** Confirm `auth.users` is empty and `public.cases` is truncated.
- [ ] **Signup Flow:** Create a new account. Verify the "7-Day Free Trial" message behaves as expected.
- [ ] **Demo Removal:** Navigate to `/demo`. Confirm it returns a 404. Look for "Launch Interactive Demo" links on all auth pages.

### Phase 2: Behavioral Engine (Vision)
- [ ] **Risk Detection:** Manually insert a case with a `last_activity_at` date 15 days ago. Run the `risk_engine` logic. Confirm a `STALLED` record appears in `matter_risks`.
- [ ] **Escalation Trigger:** Manually update an `open` risk to have a `detected_at` date 50 hours ago. Run the `escalation_engine`. Confirm a notification is generated for the assigned user and escalation level is `2`.
- [ ] **Operational Queries:** Ask the Internal AI assistant: "Which cases are unassigned?". Verify it calls the correct tool and returns the data correctly.

### Phase 3: UI/UX & Responsive
- [ ] **Dashboard Onboarding:** Verify the "Open First Case" banner appears only when zero cases exist.
- [ ] **Mobile Responsiveness:** Verify the Metrics Grid stacks correctly on small screens.

---

## 3. Automation Implementation Steps
1. **Install Testing Dependencies:** `npm install -D vitest @testing-library/react`.
2. **Setup Playwright:** `npx playwright install`.
3. **CI/CD Integration:** Add `npm test` and `npx playwright test` to the GitHub Actions pipeline.
