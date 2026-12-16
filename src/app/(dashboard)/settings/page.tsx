import { createClient } from '@/utils/supabase/server';
import { getUserProfile } from '@/lib/getUserProfile';
import { SettingsView } from '@/components/settings/SettingsView';
import { redirect } from 'next/navigation';

export const metadata = {
    title: 'Settings - ALOS',
    description: 'Manage your profile and application preferences.',
};

export default async function SettingsPage() {
    const profile = await getUserProfile();

    if (!profile) {
        redirect('/login');
    }

    const supabase = await createClient();
    let firmSettings: Record<string, unknown> = {};

    if (profile.firm_id) {
        const { data: firm } = await supabase
            .from('firms')
            .select('name, settings')
            .eq('id', profile.firm_id)
            .single();

        if (firm?.settings && typeof firm.settings === 'object') {
            firmSettings = firm.settings as Record<string, unknown>;
        }
    }

    const userData = {
        id: profile.id,
        email: profile.email,
        full_name: profile.name,
        role: profile.role,
        firm_id: profile.firm_id,
        firm_name: profile.firm_name || 'ALOS Chambers LLP',
        avatar_url: profile.avatar_url,
        firm_settings: firmSettings,
    };

    return (
        <div className="h-full">
            <SettingsView user={userData} />
        </div>
    );
}
