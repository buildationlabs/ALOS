/**
 * ALOS Risk Detection Engine (Behavior 1)
 * Calculates a litigation-specific risk score (0-100) based on 
 * firm-wide data and world-class litigation signals.
 */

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
        'class_action': 15,
        'commercial': 12,
        'intellectual_property': 12,
        'employment': 8,
        'civil': 5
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

export function getRiskLevel(score: number): 'low' | 'medium' | 'high' | 'critical' {
    if (score >= 85) return 'critical';
    if (score >= 60) return 'high';
    if (score >= 30) return 'medium';
    return 'low';
}
