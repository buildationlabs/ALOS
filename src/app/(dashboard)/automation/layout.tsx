import { requireRole } from "@/lib/requireRole";

export default async function AutomationLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    await requireRole(["managing_partner", "admin"]);
    return <>{children}</>;
}
