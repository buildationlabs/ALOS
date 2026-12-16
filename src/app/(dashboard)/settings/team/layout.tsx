import { requireRole } from "@/lib/requireRole";

export default async function TeamSettingsLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    await requireRole(["managing_partner", "admin"]);
    return <>{children}</>;
}
