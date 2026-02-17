import { createClient } from '@/utils/supabase/server'

export type UserProfile = {
    id: string
    email: string
    name: string
    role: 'managing_partner' | 'associate' | 'paralegal' | 'admin'
    firm_name: string | null
    trial_expires_at: string | null
}

export async function getUserProfile(): Promise<UserProfile | null> {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    const { data: profile } = await supabase
        .from('users')
        .select('id, email, name, role, firm_name, trial_expires_at')
        .eq('id', user.id)
        .single()

    return profile as UserProfile | null
}
