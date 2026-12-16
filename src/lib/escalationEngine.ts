import { createClient } from "@/utils/supabase/server";

/**
 * ALOS Escalation Engine (Behavior 2)
 * Manages the automatic T+0 / T+24 / T+48 / T+72 notification ladder for high-risk matters.
 */

export type EscalationLevel = "T+0" | "T+24" | "T+48" | "T+72";

export interface EscalationRule {
    trigger: "high_risk" | "deadline_imminent" | "inactivity";
    thresholdRisk: number;
    recipients: string[];
}

export const ESCALATION_LADDER: Record<
    EscalationLevel,
    { priority: string; notifyAssociate: boolean; notifyPartner: boolean }
> = {
    "T+0": { priority: "normal", notifyAssociate: true, notifyPartner: false },
    "T+24": { priority: "high", notifyAssociate: true, notifyPartner: false },
    "T+48": { priority: "critical", notifyAssociate: true, notifyPartner: true },
    "T+72": { priority: "emergency", notifyAssociate: true, notifyPartner: true },
};

export async function runEscalationEngine() {
    const supabase = await createClient();

    const { data: openRisks, error: risksError } = await supabase
        .from("matter_risks")
        .select(`
            id,
            matter_id,
            firm_id,
            risk_type,
            severity,
            detected_at,
            cases:matter_id (
                primary_lawyer_id,
                assigned_associate_id,
                client_name
            )
        `)
        .eq("status", "open");

    if (risksError || !openRisks) {
        console.error("Error fetching open risks for escalation:", risksError);
        return;
    }

    const now = new Date();

    for (const risk of openRisks) {
        const detectedAt = new Date(risk.detected_at);
        const hoursOpen = (now.getTime() - detectedAt.getTime()) / (1000 * 60 * 60);

        const { data: escalation } = await supabase
            .from("escalations")
            .select("*")
            .eq("risk_id", risk.id)
            .maybeSingle();

        const currentLevel = escalation?.escalation_level ?? -1;
        let nextLevel = currentLevel;

        if (hoursOpen >= 72 && currentLevel < 3) {
            nextLevel = 3;
        } else if (hoursOpen >= 48 && currentLevel < 2) {
            nextLevel = 2;
        } else if (hoursOpen >= 24 && currentLevel < 1) {
            nextLevel = 1;
        } else if (hoursOpen >= 0 && currentLevel < 0) {
            nextLevel = 0;
        }

        if (nextLevel > currentLevel) {
            await handleEscalationUpdate(supabase, risk, nextLevel, escalation);
        }
    }
}

async function handleEscalationUpdate(
    supabase: Awaited<ReturnType<typeof createClient>>,
    risk: any,
    level: number,
    existingEscalation?: any
) {
    const assignedUserId = risk.cases?.assigned_associate_id || risk.cases?.primary_lawyer_id;
    const clientName = risk.cases?.client_name || "Unknown Client";

    let title = "";
    let message = "";

    switch (level) {
        case 0:
            title = `New Risk: ${risk.risk_type} - ${clientName}`;
            message = `ALOS has detected a potential risk for ${clientName}. Please review.`;
            break;
        case 1:
            title = `Reminder: ${risk.risk_type} - ${clientName}`;
            message = `Second reminder: Action is required on the risk for ${clientName}.`;
            break;
        case 2:
            title = `Escalation: Partner Notification - ${clientName}`;
            message = `The risk for ${clientName} has remained unaddressed for 48h and is being escalated to the Managing Partner.`;
            break;
        case 3:
            title = `CRITICAL: ${risk.risk_type} - ${clientName}`;
            message = `This matter has been stagnant for 72h+. Immediate intervention required.`;
            break;
    }

    if (assignedUserId) {
        await supabase.from("notifications").insert({
            user_id: assignedUserId,
            case_id: risk.matter_id,
            firm_id: risk.firm_id ?? null,
            title,
            message,
            type: level >= 2 ? "escalation" : "risk",
            link: `/cases/${risk.matter_id}`,
        });
    }

    const now = new Date().toISOString();
    const historyEntry = { level, action_at: now, action: title };

    if (existingEscalation?.id) {
        const updatedHistory = Array.isArray(existingEscalation.history)
            ? [...existingEscalation.history, historyEntry]
            : [historyEntry];

        await supabase
            .from("escalations")
            .update({
                escalation_level: level,
                last_action_at: now,
                history: updatedHistory,
            })
            .eq("id", existingEscalation.id);
    } else {
        await supabase.from("escalations").insert({
            risk_id: risk.id,
            case_id: risk.matter_id,
            firm_id: risk.firm_id ?? null,
            escalated_to: assignedUserId,
            reason: message,
            escalation_level: level,
            last_action_at: now,
            history: [historyEntry],
        });
    }

    if (level === 3) {
        await supabase.from("matter_risks").update({ severity: "critical" }).eq("id", risk.id);
    }
}
