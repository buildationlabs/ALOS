import { createClient } from "@/utils/supabase/server";
import { subDays, isBefore } from "date-fns";

/**
 * ALOS Risk Detection & Scoring Engine (Behavior 1)
 * Calculates litigation risk scores (0-100) and detects STALLED / AT_RISK / UNASSIGNED matters.
 */

export type RiskType = "STALLED" | "AT_RISK" | "UNASSIGNED" | "BILLING_RISK" | "CLIENT_RISK";
export type RiskSeverity = "low" | "medium" | "high" | "critical";

export interface RiskSignals {
    hasConflicts: boolean;
    caseType: string;
    jurisdictionRating: number; // 1-10 (10 = highest complexity)
    opposingCounselReputation: number; // 1-10 (10 = notoriously difficult)
    matterAgeDays: number;
    stalledActivity: boolean;
    isEscalated: boolean;
    deadlineCount: number;
}

export function calculateRiskScore(signals: RiskSignals): number {
    let score = 0;

    // 1. Conflict Signal (Weight: 25%)
    if (signals.hasConflicts) score += 25;

    // 2. Opposition Signal (Weight: 15%)
    score += (signals.opposingCounselReputation / 10) * 15;

    // 3. Complexity Signal (Weight: 15%)
    const typeWeights: Record<string, number> = {
        class_action: 15,
        commercial: 12,
        intellectual_property: 12,
        employment: 8,
        civil: 5,
    };
    score += typeWeights[signals.caseType] || 5;

    // 4. Stalled Momentum Signal (Weight: 20%)
    if (signals.stalledActivity) score += 20;
    else if (signals.matterAgeDays > 180) score += 10;

    // 5. Escalation Signal (Weight: 15%)
    if (signals.isEscalated) score += 15;

    // 6. Deadline Density Signal (Weight: 10%)
    if (signals.deadlineCount > 5) score += 10;
    else if (signals.deadlineCount > 2) score += 5;

    return Math.min(Math.round(score), 100);
}

export function getRiskLevel(score: number): RiskSeverity {
    if (score >= 85) return "critical";
    if (score >= 60) return "high";
    if (score >= 30) return "medium";
    return "low";
}

export async function runRiskDetection() {
    const supabase = await createClient();

    const { data: cases, error: casesError } = await supabase
        .from("cases")
        .select("*")
        .eq("status", "active");

    if (casesError || !cases) {
        console.error("Error fetching cases for risk detection:", casesError);
        return [];
    }

    const detections: {
        matter_id: string;
        firm_id: string | null;
        risk_type: RiskType;
        severity: RiskSeverity;
        description: string;
    }[] = [];

    const now = new Date();
    const fortyEightHoursFromNow = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const stalledThreshold = subDays(now, 14);

    for (const matter of cases) {
        const lastActivity = matter.last_activity_at
            ? new Date(matter.last_activity_at)
            : new Date(matter.created_at);

        if (isBefore(lastActivity, stalledThreshold)) {
            detections.push({
                matter_id: matter.id,
                firm_id: matter.firm_id ?? null,
                risk_type: "STALLED",
                severity: "medium",
                description: `No activity detected since ${lastActivity.toLocaleDateString()}.`,
            });
        }

        if (matter.next_hearing_date) {
            const hearingDate = new Date(matter.next_hearing_date);
            if (isBefore(hearingDate, fortyEightHoursFromNow) && isBefore(now, hearingDate)) {
                detections.push({
                    matter_id: matter.id,
                    firm_id: matter.firm_id ?? null,
                    risk_type: "AT_RISK",
                    severity: "high",
                    description: `Critical hearing approaching in less than 48 hours: ${hearingDate.toLocaleDateString()}.`,
                });
            }
        }

        if (!matter.primary_lawyer_id && !matter.assigned_associate_id) {
            detections.push({
                matter_id: matter.id,
                firm_id: matter.firm_id ?? null,
                risk_type: "UNASSIGNED",
                severity: "low",
                description: "No associate currently assigned to this matter.",
            });
        }
    }

    if (detections.length > 0) {
        const { error: insertError } = await supabase.from("matter_risks").upsert(
            detections.map((d) => ({
                ...d,
                status: "open",
                detected_at: now.toISOString(),
            })),
            { onConflict: "matter_id, risk_type, status" }
        );

        if (insertError) {
            console.error("Error inserting risks:", insertError);
        }
    }

    return detections;
}
