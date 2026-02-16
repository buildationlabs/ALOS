import { Database } from '@/types/database.types'

export type Case = Database['public']['Tables']['cases']['Row'] & {
    employees?: { name: string } | null
}
