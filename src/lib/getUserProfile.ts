import { createClient } from '@/utils/supabase/server'

export type UserProfile = {
    id: string
    email: string
    name: string
    role: 'managing_partner' | 'associate' | 'paralegal' | 'admin'
    firm_id: string | null
    firm_name: string | null
    avatar_url: string | null
}

export async function getUserProfile(): Promise<UserProfile | null> {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null

    // Get profile and join with firm (Phase 0 Hierarchy)
    const { data: profile, error } = await supabase
        .from('profiles')
        .select(`
            id,
            full_name,
            role,
            firm_id,
            avatar_url,
            firms (
                name
            )
        `)
        .eq('id', user.id)
        .single()

    if (error || !profile) {
        console.error('Error fetching profile:', error)
        return null
    }

    return {
        id: profile.id,
        email: user.email || '',
        name: profile.full_name || 'User',
        role: profile.role as UserProfile['role'],
        firm_id: profile.firm_id,
        firm_name: (profile.firms as { name?: string } | null)?.name || null,
        avatar_url: (profile as { avatar_url?: string | null }).avatar_url || null,
    } as UserProfile
}
