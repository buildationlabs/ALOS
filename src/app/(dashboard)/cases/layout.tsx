import { requireRole } from "@/lib/requireRole";

export default async function CasesLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    await requireRole(["managing_partner", "associate", "paralegal"]);
    return <>{children}</>;
}
