import { createClient } from '@/utils/supabase/server';
import { SettingsView } from '@/components/settings/SettingsView';
import { redirect } from 'next/navigation';

export const metadata = {
    title: 'Settings - ALOS',
    description: 'Manage your profile and application preferences.',
};

export default async function SettingsPage() {
    const supabase = await createClient();

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        redirect('/login');
    }

    // Prepare user data for component
    const userData = {
        id: user.id,
        email: user.email,
        full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
        role: user.app_metadata?.role || 'User',
    };

    return (
        <div className="h-full">
            <SettingsView user={userData} />
        </div>
    );
}
