"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { UserProfile } from "@/lib/getUserProfile";

const UserContext = createContext<UserProfile | null>(null);

export function UserProvider({
    children,
    profile,
}: {
    children: ReactNode;
    profile: UserProfile;
}) {
    return (
        <UserContext.Provider value={profile}>{children}</UserContext.Provider>
    );
}

export function useUser(): UserProfile {
    const ctx = useContext(UserContext);
    if (!ctx) throw new Error("useUser must be used within a UserProvider");
    return ctx;
}
