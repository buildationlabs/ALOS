import { requireRole } from "@/lib/requireRole";

export default async function SettingsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // All authenticated firm members can visit /settings to update their own profile & avatar;
    // admin/partner-only sub-pages (/settings/team, /settings/recipients) enforce their own role guard.
    await requireRole(["managing_partner", "admin", "associate", "paralegal"]);
    return <>{children}</>;
}
