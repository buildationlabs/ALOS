# ALOS PROJECT

## QA Handoff & Controlled Deployment Playbook

---

# PURPOSE OF THIS DOCUMENT

This document defines the exact operational system for:

• Converting QA findings into structured development tasks\
• Preventing production breakage\
• Maintaining Git discipline\
• Monitoring fixes without micromanaging\
• Ensuring controlled deployment to GitHub

This is not just a bug-fix process. This is a product governance system.

---

# SECTION 1 — CORE PRINCIPLES (NON‑NEGOTIABLE)

1. No direct commits to main or production.
2. Every QA item must become a trackable issue.
3. Every fix must live in a branch.
4. Every branch must go through Pull Request review.
5. QA fixes are separated from new feature development.
6. No "bulk fix everything" without traceability.

If any of these are violated, the system becomes unstable.

---

# SECTION 2 — STRUCTURING THE QA FILE

The QA Excel must be transformed into structured development artifacts.

## 2.1 Upload QA File to Repository

Create directory:

/docs/qa/

Upload file as:

ALOS\_QA\_Report\_Feb\_2026.xlsx

Commit message:

"Add QA audit report – Feb 2026"

This ensures version-controlled documentation.

---

# SECTION 3 — CONVERTING QA ITEMS INTO GITHUB ISSUES

Each row in the QA sheet becomes ONE issue.

Never combine unrelated bugs into one issue.

## 3.1 Issue Title Format

[QA][P0] Login API fails on timeout\
[QA][P1] Dashboard pagination misalignment\
[QA][P2] Minor UI spacing inconsistency

Priority Definitions:

P0 – Critical (breaks functionality or revenue)\
P1 – Major (affects usability but workaround exists)\
P2 – Minor (cosmetic or low impact)

---

## 3.2 Issue Description Template

```
## Summary
Clear one-sentence explanation of the issue.

## Environment
Production / Staging / Local
Browser / Device

## Steps to Reproduce
1.
2.
3.

## Expected Result
What should happen.

## Actual Result
What is happening.

## QA Reference
Row # from QA sheet.

## Screenshots / Logs
(Attach if available)
```

Assign the issue to the developer.

---

# SECTION 4 — BRANCHING STRATEGY

Never fix QA directly on main.

## 4.1 Branch Naming Convention

qa/feb-2026-batch-1 qa/p0-critical-fixes qa/dashboard-pagination-fix

Format:

qa/

---

# SECTION 5 — EXECUTION STRATEGY (BATCH SYSTEM)

Do NOT fix all QA items at once.

## 5.1 Batch Order

Batch 1 → All P0 (Critical)\
Batch 2 → P1 (Major)\
Batch 3 → P2 (Minor / Polish)

Each batch:

• Separate branch\
• Separate Pull Request\
• Separate review\
• Separate merge

This minimizes regression risk.

---

# SECTION 6 — COMMIT DISCIPLINE

Each commit must reference the issue.

Example commit messages:

Fix: Login timeout bug (#12)\
Refactor: Dashboard pagination logic (#18)\
UI Fix: Button alignment issue (#22)

Never use vague commits like:

"Fixed bugs" "Updates" "Changes"

---

# SECTION 7 — PULL REQUEST STRUCTURE

PR Title:

QA Fixes – Batch 1 (P0 Critical)

PR Description Template:

```
## Scope
This PR resolves all P0 issues from Feb 2026 QA audit.

## Issues Closed
Closes #12
Closes #15
Closes #19

## What Was Changed
- Fixed login timeout logic
- Corrected API retry mechanism
- Patched authentication token validation

## Testing Done
- Manual testing on staging
- Regression check on authentication flow
- Verified no new console errors

## Risk Level
Low / Medium / High

## Rollback Plan
Revert this PR if login failures increase above baseline.
```

---

# SECTION 8 — YOUR ROLE (MONITORING WITHOUT BREAKING FLOW)

You are not coding. You are governing.

Your checklist before approving merge:

[ ] Does fix match the issue description?\
[ ] Does it introduce new warnings?\
[ ] Is scope creep avoided?\
[ ] Is PR limited only to QA scope?\
[ ] Was staging tested?

If unsure → request changes.

Never merge emotionally.

---

# SECTION 9 — SAFE DEPLOYMENT FLOW

Recommended flow:

Developer → QA Branch → Pull Request → Staging Deploy → Verification → Merge to Main → Production Deploy

If you do not have staging:

Implement staging immediately. Never test fixes directly in production.

---

# SECTION 10 — COMMUNICATION TEMPLATE TO YOUR AGENTIC DEVELOPER

Use this instruction:

"We are executing the Feb 2026 QA audit using a structured batch system.

1. Convert each QA item into a GitHub issue.
2. Prioritize P0 first.
3. Create branch qa/p0-critical-fixes.
4. Fix only P0 items in this branch.
5. Open PR with detailed documentation.
6. No direct commits to main.

We will proceed in controlled batches to avoid regression."

---

# SECTION 11 — RISK MANAGEMENT FRAMEWORK

Potential Risks:

• Regression bugs\
• Scope creep\
• Silent breaking changes\
• Hidden dependency issues\
• Database migration errors

Mitigation:

• Small batches\
• Clear issue mapping\
• Controlled PR size\
• Staging validation\
• Explicit rollback plan

---

# SECTION 12 — ADVANCED GOVERNANCE (OPTIONAL BUT STRATEGIC)

If you want to operate at senior product level:

1. Add labels in GitHub:

   - QA
   - Critical
   - Backend
   - Frontend
   - API

2. Track resolution metrics:

   - Time to fix
   - Regression rate
   - QA reopen rate

3. Create recurring QA audit schedule:

   - Monthly or per sprint

---

# FINAL EXECUTION SUMMARY

This process ensures:

• Stability\
• Traceability\
• Controlled deployment\
• Professional development workflow\
• Zero chaos

You are not just "sending QA". You are implementing a governance system.

---

END OF PLAYBOOK

