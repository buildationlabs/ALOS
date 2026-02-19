import { createClient } from "@/utils/supabase/server";
import { subDays, isBefore } from "date-fns";

export type RiskType = 'STALLED' | 'AT_RISK' | 'UNASSIGNED' | 'BILLING_RISK' | 'CLIENT_RISK';
export type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';

export async function runRiskDetection() {
    const supabase = await createClient();

    // 1. Fetch all active cases
    const { data: cases, error: casesError } = await supabase
        .from('cases')
        .select('*');

    if (casesError) {
        console.error("Error fetching cases for risk detection:", casesError);
        return;
    }

    const detections: any[] = [];
    const now = new Date();
    const fortyEightHoursFromNow = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    const stalledThreshold = subDays(now, 14); // 14 days for stalled

    for (const matter of cases) {
        // --- CHECK 1: STALLED ---
        const lastActivity = matter.last_activity_at ? new Date(matter.last_activity_at) : new Date(matter.created_at);
        if (isBefore(lastActivity, stalledThreshold)) {
            detections.push({
                matter_id: matter.id,
                risk_type: 'STALLED',
                severity: 'medium',
                description: `No activity detected since ${lastActivity.toLocaleDateString()}.`
            });
        }

        // --- CHECK 2: AT_RISK (Deadlines) ---
        // Assuming deadlines might be in a 'next_deadline' field or embedded
        if (matter.next_hearing_date) {
            const hearingDate = new Date(matter.next_hearing_date);
            if (isBefore(hearingDate, fortyEightHoursFromNow) && isBefore(now, hearingDate)) {
                detections.push({
                    matter_id: matter.id,
                    risk_type: 'AT_RISK',
                    severity: 'high',
                    description: `Critical hearing approaching in less than 48 hours: ${hearingDate.toLocaleDateString()}.`
                });
            }
        }

        // --- CHECK 3: UNASSIGNED ---
        if (!matter.assigned_user_id) {
            detections.push({
                matter_id: matter.id,
                risk_type: 'UNASSIGNED',
                severity: 'low',
                description: "No associate currently assigned to this matter."
            });
        }

        // Add more checks here as data fields evolve (Billing, Client Updates)
    }

    // 2. Batch insert new risks
    if (detections.length > 0) {
        // We only want to insert if the risk doesn't already exist for this matter/type in 'open' status
        // For simplicity in this v1, we'll just insert and handle deduplication via status or uniqueness later
        const { error: insertError } = await supabase
            .from('matter_risks')
            .upsert(
                detections.map(d => ({
                    ...d,
                    status: 'open',
                    detected_at: now.toISOString()
                })),
                { onConflict: 'matter_id, risk_type, status' } // Assumes unique constraint exists
            );

        if (insertError) {
            console.error("Error inserting risks:", insertError);
        }
    }

    return detections;
}
