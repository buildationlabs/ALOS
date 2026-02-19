import { createClient } from "@/utils/supabase/server";
import { subHours, isBefore } from "date-fns";

export async function runEscalationEngine() {
    const supabase = await createClient();

    // 1. Fetch all open risks and their current escalation state
    const { data: openRisks, error: risksError } = await supabase
        .from('matter_risks')
        .select(`
            id,
            matter_id,
            risk_type,
            severity,
            detected_at,
            cases:matter_id (
                assigned_user_id,
                client_name
            )
        `)
        .eq('status', 'open');

    if (risksError) {
        console.error("Error fetching open risks for escalation:", risksError);
        return;
    }

    const now = new Date();

    for (const risk of openRisks) {
        const detectedAt = new Date(risk.detected_at);
        const hoursOpen = (now.getTime() - detectedAt.getTime()) / (1000 * 60 * 60);

        // Fetch current escalation level
        const { data: escalation } = await supabase
            .from('escalations')
            .select('*')
            .eq('risk_id', risk.id)
            .maybeSingle();

        let currentLevel = escalation?.escalation_level ?? -1;
        let nextLevel = currentLevel;

        // Escalation Logic based on time
        if (hoursOpen >= 72 && currentLevel < 3) {
            nextLevel = 3; // Critical
        } else if (hoursOpen >= 48 && currentLevel < 2) {
            nextLevel = 2; // Escalate to Partner
        } else if (hoursOpen >= 24 && currentLevel < 1) {
            nextLevel = 1; // Reminder
        } else if (hoursOpen >= 0 && currentLevel < 0) {
            nextLevel = 0; // Initial Notification
        }

        if (nextLevel > currentLevel) {
            await handleEscalationUpdate(supabase, risk, nextLevel, escalation?.id);
        }
    }
}

async function handleEscalationUpdate(supabase: any, risk: any, level: number, escalationId?: string) {
    const assignedUserId = risk.cases?.assigned_user_id;
    const clientName = risk.cases?.client_name;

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
            title = `Escalation: Parent Notification - ${clientName}`;
            message = `The risk for ${clientName} has remained unaddressed for 48h and is being escalated to the Managing Partner.`;
            break;
        case 3:
            title = `CRITICAL: ${risk.risk_type} - ${clientName}`;
            message = `This matter has been stagnant for 72h+. Immediate intervention required.`;
            break;
    }

    // 1. Create Notification for the assigned user (or partner at level 2/3)
    if (assignedUserId) {
        await supabase.from('notifications').insert({
            user_id: assignedUserId,
            title,
            message,
            type: level >= 2 ? 'escalation' : 'risk',
            link: `/cases/${risk.matter_id}`
        });
    }

    // 2. Update/Create Escalation record
    const now = new Date().toISOString();
    if (escalationId) {
        await supabase.from('escalations').update({
            escalation_level: level,
            last_action_at: now,
            history: supabase.rpc('append_jsonb_array', {
                target: 'history',
                value: { level, action_at: now, action: title }
            }) // Simplified conceptual update
        }).eq('id', escalationId);
    } else {
        await supabase.from('escalations').insert({
            risk_id: risk.id,
            escalation_level: level,
            last_action_at: now,
            history: [{ level, action_at: now, action: title }]
        });
    }

    // 3. Update Risk severity if critical
    if (level === 3) {
        await supabase.from('matter_risks').update({ severity: 'critical' }).eq('id', risk.id);
    }
}
