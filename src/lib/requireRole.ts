import { redirect } from "next/navigation";
import { getUserProfile, type UserProfile } from "@/lib/getUserProfile";

export type AppRole = UserProfile["role"];

/**
 * Enforces server-side RBAC on dashboard pages and layouts.
 * Unauthenticated users go to /login; unauthorized roles go to /dashboard.
 */
export async function requireRole(allowedRoles: AppRole[]): Promise<UserProfile> {
    const profile = await getUserProfile();
    if (!profile) {
        redirect("/login");
    }
    if (!allowedRoles.includes(profile.role)) {
        redirect("/dashboard");
    }
    return profile;
}
