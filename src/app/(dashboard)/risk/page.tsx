import { createClient } from '@/utils/supabase/server';
import { requireRole } from '@/lib/requireRole';
import { RiskDashboard } from '@/components/risk/RiskDashboard';

export const metadata = {
    title: 'Risk Monitor - ALOS',
    description: 'Real-time risk assessment and AI recommendations.',
};

export default async function RiskPage() {
    await requireRole(['managing_partner']);
    const supabase = await createClient();

    // 1. Fetch all active cases
    const { data: cases } = await supabase
        .from('cases')
        .select('id, client_name, risk_score')
        .eq('status', 'active')
        .order('risk_score', { ascending: false });

    // 2. Fetch pending recommendations
    const { data: recommendations } = await supabase
        .from('recommendations')
        .select(`
            id,
            description,
            priority,
            cases:case_id (
                id,
                client_name
            )
        `)
        .eq('status', 'pending');

    // Calc Stats
    const total = cases?.length || 0;
    const high = cases?.filter(c => (c.risk_score || 0) > 60).length || 0;
    const medium = cases?.filter(c => (c.risk_score || 0) > 30 && (c.risk_score || 0) <= 60).length || 0;
    const low = cases?.filter(c => (c.risk_score || 0) <= 30).length || 0;

    // Transform Recommendations
    const formattedRecs = (recommendations || []).map(r => ({
        id: r.id,
        description: r.description,
        priority: r.priority as any,
        // @ts-expect-error join type
        case_name: r.cases?.client_name || 'Unknown Case',
        // @ts-expect-error join type
        case_id: r.cases?.id || ''
    }));

    return (
        <div className="h-full flex flex-col space-y-6">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Risk Intelligence</h1>
                    <p className="text-sm text-gray-500">Autonomous risk monitoring and mitigation strategies.</p>
                </div>
            </div>

            <RiskDashboard
                stats={{ high, medium, low, total }}
                riskyCases={cases?.slice(0, 5) || []}
                recommendations={formattedRecs}
            />
        </div>
    );
}
