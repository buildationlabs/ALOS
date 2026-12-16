import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get('code')
    const next = searchParams.get('next') ?? '/dashboard'

    if (code) {
        const supabase = await createClient()
        const { data, error } = await supabase.auth.exchangeCodeForSession(code)
        if (!error) {
            const user = data.user
            if (user?.user_metadata?.firm_name) {
                await supabase.rpc('complete_firm_signup', {
                    p_user_id: user.id,
                    p_firm_name: String(user.user_metadata.firm_name),
                    p_full_name: String(user.user_metadata.full_name || 'Managing Partner'),
                })
            }
            return NextResponse.redirect(`${origin}${next}`)
        }
    }

    return NextResponse.redirect(`${origin}/login?error=auth_failed`)
}
