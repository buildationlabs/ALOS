🧠 ALOS – Autonomous Associate Engine
Engineering Execution Canvas (v1)
Goal:
Make ALOS behave like a reliable Junior Associate, not a chatbot.

Rule #1:
No new features until these 5 behaviors are stable in production.

Definition of Done:
Each behavior must:

run automatically (cron/worker)

require ZERO prompts

produce measurable outputs

log actions

be testable

🔴 PRIORITY ORDER (STRICT)
Build in this order only:

1️⃣ Risk Detection Engine
2️⃣ Escalation Logic
3️⃣ Daily AI Brief
4️⃣ RAG Document Summary
5️⃣ Natural Language Query Tools

If 1 is unstable → do NOT build 2–5.

✅ BEHAVIOR 1 — Risk Detection Engine (FOUNDATION)
Purpose
System must “notice problems” without being asked.

If this fails → everything else is fake intelligence.

Inputs (DB only — no AI)
Use structured fields only:

matters
tasks
deadlines
time_entries
documents
activities
users
Core Checks (pure logic, NO LLM)
Run every 6–24 hours via worker:

Rules
For each matter:

if last_activity_at > X days → STALLED

if deadline < 48h → AT_RISK

if assigned_user = null → UNASSIGNED

if no billing in X days → BILLING_RISK

if no client update in X days → CLIENT_RISK

Output
Create:

matter_risks
- matter_id
- risk_type
- severity
- detected_at
- status
Dev Requirements
background worker

SQL queries only

no AI calls

idempotent job

logs every run

Definition of Done
✅ risks auto-created daily
✅ 0 manual triggers
✅ visible in dashboard
✅ < 2s runtime

✅ BEHAVIOR 2 — Escalation Engine
Purpose
System must apply pressure automatically.

Associate behavior = follow up relentlessly.

Logic
For each risk:

T+0  → notify assigned lawyer
T+24h → reminder
T+48h → escalate to partner
T+72h → mark critical
Implementation
Tables
notifications
escalations
Worker
runs hourly

Channels
Start simple:

email

in‑app

(NO Slack, NO SMS yet)

Dev Rules
deterministic

no AI

retry safe

every escalation logged

Definition of Done
✅ risks trigger notifications automatically
✅ partner receives escalations
✅ timeline stored
✅ zero human action required

✅ BEHAVIOR 3 — Daily AI Brief (FIRST AI FEATURE)
Purpose
Summarize firm health like a human associate would.

Important:
AI should summarize — NOT think.

Thinking already done by Risk Engine.

Flow
Step 1 (SQL)
Aggregate:

count risks by severity

stalled matters

upcoming deadlines

billing totals

top clients

Step 2 (LLM)
Feed structured JSON:

{
 stalled: 4,
 deadlines: 3,
 billing_risk: 2,
 notes: [...]
}
Prompt:
“Summarize this as a managing partner morning brief in 5 bullets.”

Dev Rules
NEVER send raw DB to LLM

only aggregated stats

cache result for 24h

max tokens small

Definition of Done
✅ auto generated daily
✅ sent 8am local
✅ readable summary
✅ cheap (<$0.05/run)

✅ BEHAVIOR 4 — RAG Document Summary
Purpose
Associate reads files and summarizes.

Scope (STRICTLY LIMITED)
ONLY:

case folder summaries

timeline extraction

key facts

NOT:
❌ legal advice
❌ research
❌ predictions

Pipeline
On upload:

extract text

chunk

embed

store vectors

On request:

retrieve top chunks

pass to LLM

summarize

Dev Rules
per-firm DB only (no multi-tenant mixing)

async embedding jobs

limit tokens

caching

Definition of Done
✅ 10–20 page file summarized < 5s
✅ consistent
✅ no hallucinated facts

✅ BEHAVIOR 5 — Tool-Based Natural Language Queries
Purpose
Translate English → SQL safely.

NOT chat.

Implementation
Use tool calling:

Allowed tools ONLY:

query_matters()
query_deadlines()
query_billing()
query_users()
LLM generates structured query → server executes → returns results.

Never:
❌ direct SQL from LLM
❌ raw DB access

Definition of Done
✅ “show stalled cases this month” works
✅ returns tables only
✅ zero hallucinations

🧱 SYSTEM ARCHITECTURE (Simple & Stable)
Frontend
   ↓
API
   ↓
Postgres
   ↓
Workers (cron jobs)
   ↓
LLM service (only for brief + rag + query)
Rules:

80% logic = SQL

20% = AI

never the reverse

🚨 HARD CTO RULES FOR YOUR DEVELOPER
Print this.

No new features until 5 behaviors are stable

Prefer SQL over AI always

Deterministic > smart

Background jobs > user-triggered logic

Log everything

Ship ugly but working

Reliability first, intelligence second

🎯 What This Achieves
When these 5 work:

ALOS truly becomes:

monitors automatically

reports automatically

escalates automatically

reads documents automatically

answers operational questions

That = Junior Associate.

Without this → just a dashboard.