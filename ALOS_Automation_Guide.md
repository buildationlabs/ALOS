# ALOS Automation Architecture: The Invisible Workforce Guide

This document provides a simple, high-level explanation of how the Autonomous Legal Operations OS (ALOS) engine monitors and manages your firm's operations.

---

## 1. Inaction Escalation Engine
*Ensuring no case is left behind through progressive oversight.*

- **Trigger Type**: Periodic Cron (Daily)
- **What Triggers It?**: The system scans every active case for the date of its "Last Activity".
- **Events & Thresholds**:
    - **7 Days Inactive**: Triggers a **Level 1 Reminder** for the assigned lawyer.
    - **14 Days Inactive**: Triggers a **Level 2 Escalation** to the Partner; case is flagged as "Stalled".
    - **21 Days Inactive**: Triggers a **Level 3 Critical Alert** directly to the Managing Partner.
- **What It Does**: It updates the case's risk score, logs the decision in the audit trail, and stages a notification for approval.

## 2. Deadline Sentinel
*Zero-failure monitoring of court dates and filing deadlines.*

- **Trigger Type**: Periodic Cron (Hourly)
- **What Triggers It?**: Any entry in the `deadlines` table with a `due_date` within the next 48 hours.
- **Event**: "Approaching Critical Window".
- **What It Does**:
    - Automatically creates a **Priority Task** in the lawyer's task list.
    - Generates an **Urgent Alert** on the Dashboard.
    - If not acknowledged, it notifies the Supporting Staff for backup.

## 3. Operational Risk Monitor
*The firm's early-warning system.*

- **Trigger Type**: Database Webhook (Real-time) or Periodic Sweep.
- **What Triggers It?**: Changes to documents, deadlines, or invoices.
- **Calculated Risk Factors**:
    - **Missing Documents**: +20 points (e.g., Engagement Letter missing).
    - **Proximity**: +40 points (Urgent hearing within 48h).
    - **Billing Gap**: +15 points (Overdue invoices).
- **What It Does**: Aggregates these into a 0-100 `risk_score`. If the score hits **80+**, it alerts the Managing Partner for immediate intervention.

## 4. Billing & Retainer Automation
*Managing cash flow without administrative overhead.*

- **Trigger Type**: Cron (Monthly) & Webhook (Real-time).
- **Events**:
    - **1st of Month**: Automatically drafts invoices for retainer-based cases.
    - **Payment Past Due**: Triggers when an invoice due date passes without payment.
- **What It Does**:
    - Generates **Invoice Drafts** for lawyer review.
    - Alerts the Admin for **Overdue Collections**.
    - Marks cases as **"Billing Risk"** if retainers fall below 25%.

## 5. Autonomous Onboarding
*Instant infrastructure for new matters.*

- **Trigger Type**: Database Webhook (on New Case).
- **Event**: A new record is created in the `cases` table.
- **What It Does**:
    - **Template Deployment**: Automatically generates a standard checklist (Conflict Check, ID, Retainer).
    - **Notification Set**: Alerts the relevant legal and administrative staff.
    - **Requirement Staging**: Sets up the mandatory document placeholders.

---

## Human-in-the-Loop: The Safety Switch
ALOS is designed for **Autonomous Strategy, but Human Control**. 

Before any automation sends an external communication (to a client via Email or WhatsApp), it appears in the **Automation Command Center** for your approval.

1. **AI Proposes**: ALOS detects a risk and drafts a notification.
2. **Partner Verifies**: You see the "Confirm & Send" button in the Dashboard.
3. **Execution**: Only after human confirmation is the message dispatched.
