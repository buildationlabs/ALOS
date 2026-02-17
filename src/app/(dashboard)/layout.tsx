import { getUserProfile } from "@/lib/getUserProfile";
import { redirect } from "next/navigation";
import { UserProvider } from "@/components/providers/UserProvider";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { CortexChat } from "@/components/cortex/CortexChat";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const profile = await getUserProfile();

    if (!profile) {
        redirect("/login");
    }

    return (
        <UserProvider profile={profile}>
            <div className="flex bg-surface-muted min-h-screen">
                <Sidebar />
                <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                    <Header />
                    <main className="flex-1 overflow-y-auto px-6 py-8">
                        {children}
                    </main>
                </div>
            </div>
            <CortexChat />
        </UserProvider>
    );
}
