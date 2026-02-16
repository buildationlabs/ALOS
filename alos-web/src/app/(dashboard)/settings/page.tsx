import { createClient } from '@/utils/supabase/server';
import { SettingsForm } from '@/components/settings/SettingsForm';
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
        full_name: user.user_metadata?.full_name || '',
        role: user.app_metadata?.role || 'User', // 'role' often in app_metadata
    };

    return (
        <div className="h-full flex flex-col space-y-6">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Account Settings</h1>
                    <p className="text-sm text-gray-500">Manage your identity and preferences.</p>
                </div>
            </div>

            <SettingsForm user={userData} />
        </div>
    );
}
