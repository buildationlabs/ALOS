"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    User,
    Bot,
    Shield,
    CreditCard,
    Settings as SettingsIcon,
    Terminal,
    Users,
    Zap,
    Save,
    Loader2,
    Check,
    MessageSquare as MessageIcon,
    Camera,
} from "lucide-react";
import { RecipientManagement } from "@/components/dashboard/RecipientManagement";
import { createClient } from "@/utils/supabase/client";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";
import clsx from "clsx";

interface SettingsViewProps {
    user: {
        id: string;
        email: string | undefined;
        full_name: string;
        role: string;
        firm_id?: string | null;
        firm_name?: string;
        avatar_url?: string | null;
        firm_settings?: Record<string, unknown>;
    };
}

const ALL_TABS = [
    { id: "profile", title: "My Profile", icon: User, adminOnly: false },
    { id: "general", title: "Firm General", icon: SettingsIcon, adminOnly: true },
    { id: "ai", title: "AI & Cortex", icon: Bot, adminOnly: true },
    { id: "communications", title: "Communications", icon: MessageIcon, adminOnly: true },
    { id: "team", title: "Team & Auth", icon: Users, adminOnly: true },
    { id: "billing", title: "Economics", icon: CreditCard, adminOnly: true },
    { id: "advanced", title: "Advanced", icon: Terminal, adminOnly: true },
];

export function SettingsView({ user }: SettingsViewProps) {
    const router = useRouter();
    const isFirmAdmin = ["managing_partner", "admin"].includes(user.role);
    const visibleTabs = ALL_TABS.filter((t) => !t.adminOnly || isFirmAdmin);

    const [activeTab, setActiveTab] = useState("profile");
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [cacheResetNotice, setCacheResetNotice] = useState<string | null>(null);

    const [displayName, setDisplayName] = useState(user.full_name || "");
    const [avatarUrl, setAvatarUrl] = useState<string | null>(user.avatar_url || null);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    const existing = user.firm_settings || {};

    const [formData, setFormData] = useState({
        legalName: user.firm_name || "ALOS Chambers LLP",
        baseJurisdiction: (existing.baseJurisdiction as string) || "New York, USA",
        defaultLanguage: (existing.defaultLanguage as string) || "English (US)",
        aiModel: (existing.aiModel as string) || "gemini-3.5-flash-lite",
        cortexBehaviorEnabled:
            typeof existing.cortexBehaviorEnabled === "boolean"
                ? existing.cortexBehaviorEnabled
                : true,
        trustThreshold: (existing.trustThreshold as string) || "2500",
        billingInterval: (existing.billingInterval as string) || "Bi-Weekly",
    });

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
            setSaveError("Please upload a PNG, JPG, WebP, or GIF image.");
            return;
        }
        if (file.size > 2 * 1024 * 1024) {
            setSaveError("Please choose an image smaller than 2 MB.");
            return;
        }

        setUploadingAvatar(true);
        setSaveError(null);

        try {
            const supabase = createClient();
            const ext = file.name.split(".").pop()?.toLowerCase() || "png";
            const filePath = `${user.id}/avatar-${Date.now()}.${ext}`;

            const { error: uploadError } = await supabase.storage
                .from("profile-avatars")
                .upload(filePath, file, { upsert: true });

            if (uploadError) {
                setSaveError(getFriendlyErrorMessage(uploadError));
                setUploadingAvatar(false);
                return;
            }

            const { data: urlData } = supabase.storage
                .from("profile-avatars")
                .getPublicUrl(filePath);

            const publicUrl = urlData.publicUrl;

            const { error: updateError } = await supabase
                .from("profiles")
                .update({ avatar_url: publicUrl })
                .eq("id", user.id);

            if (updateError) {
                setSaveError(getFriendlyErrorMessage(updateError));
            } else {
                setAvatarUrl(publicUrl);
                setSaved(true);
                setTimeout(() => setSaved(false), 2500);
                router.refresh();
            }
        } catch (err) {
            setSaveError(getFriendlyErrorMessage(err));
        } finally {
            setUploadingAvatar(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        setSaveError(null);
        const supabase = createClient();

        try {
            if (displayName.trim() && displayName.trim() !== user.full_name) {
                const { error: profileErr } = await supabase
                    .from("profiles")
                    .update({ full_name: displayName.trim(), name: displayName.trim() })
                    .eq("id", user.id);

                if (profileErr) {
                    setSaveError(getFriendlyErrorMessage(profileErr));
                    setSaving(false);
                    return;
                }
            }

            if (isFirmAdmin && user.firm_id) {
                const { error } = await supabase
                    .from("firms")
                    .update({
                        name: formData.legalName,
                        settings: {
                            baseJurisdiction: formData.baseJurisdiction,
                            defaultLanguage: formData.defaultLanguage,
                            aiModel: formData.aiModel,
                            cortexBehaviorEnabled: formData.cortexBehaviorEnabled,
                            trustThreshold: formData.trustThreshold,
                            billingInterval: formData.billingInterval,
                        },
                    })
                    .eq("id", user.firm_id);

                if (error) {
                    setSaveError(getFriendlyErrorMessage(error));
                    setSaving(false);
                    return;
                }
            }

            setSaving(false);
            setSaved(true);
            router.refresh();
            setTimeout(() => setSaved(false), 2500);
        } catch (err) {
            setSaveError(getFriendlyErrorMessage(err));
            setSaving(false);
        }
    };

    const handleResetDiscoveryCache = () => {
        if (typeof window !== "undefined") {
            Object.keys(sessionStorage).forEach((key) => {
                if (key.startsWith("alos_")) {
                    sessionStorage.removeItem(key);
                }
            });
        }
        setCacheResetNotice("Local session briefing & discovery cache cleared.");
        setTimeout(() => setCacheResetNotice(null), 3000);
    };

    const ActiveTabIcon = visibleTabs.find((t) => t.id === activeTab)?.icon || User;

    return (
        <div className="bg-primary rounded-3xl p-6 lg:p-8 shadow-xl flex flex-col lg:flex-row gap-8 max-w-6xl mx-auto">
            {/* Sidebar Navigation */}
            <aside className="w-full lg:w-64 space-y-1">
                <p className="px-4 mb-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    System Settings
                </p>
                {visibleTabs.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={clsx(
                                "w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group text-sm font-medium",
                                activeTab === tab.id
                                    ? "bg-accent text-primary shadow-md font-bold"
                                    : "text-gray-300 hover:text-white hover:bg-white/10"
                            )}
                        >
                            <Icon
                                className={clsx(
                                    "w-4 h-4",
                                    activeTab === tab.id ? "text-primary" : "text-gray-400 group-hover:text-accent"
                                )}
                            />
                            <span>{tab.title}</span>
                        </button>
                    );
                })}
            </aside>

            {/* Content Area */}
            <main className="flex-1 min-w-0">
                <div className="bg-primary-light/30 border border-white/10 rounded-3xl p-6 lg:p-8 backdrop-blur-xl flex flex-col min-h-[560px]">
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-6 border-b border-white/10">
                        <div className="flex items-center space-x-4">
                            <div className="p-3 bg-accent/10 rounded-xl">
                                <ActiveTabIcon className="w-6 h-6 text-accent" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white tracking-tight">
                                    {visibleTabs.find((t) => t.id === activeTab)?.title}
                                </h2>
                                <p className="text-xs text-gray-300 font-medium">
                                    {activeTab === "profile"
                                        ? "Manage your personal details and profile picture."
                                        : "Configure your firm's operational parameters."}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className={clsx(
                                "px-6 py-2.5 rounded-xl font-bold text-sm flex items-center space-x-2 transition-all",
                                saved ? "bg-green-500 text-white" : "bg-accent text-primary hover:opacity-90"
                            )}
                        >
                            {saving ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : saved ? (
                                <Check className="w-4 h-4" />
                            ) : (
                                <Save className="w-4 h-4" />
                            )}
                            <span>{saved ? "Changes Saved" : "Save Changes"}</span>
                        </button>
                    </div>

                    {saveError && (
                        <div className="mb-6 rounded-xl border border-red-400/30 bg-red-500/10 p-3 text-xs text-red-200">
                            {saveError}
                        </div>
                    )}

                    {/* Tab Content */}
                    <div className="flex-1 space-y-8">
                        {activeTab === "profile" && (
                            <div className="space-y-8">
                                {/* Avatar Upload Card */}
                                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 p-6 bg-white/10 border border-white/15 rounded-2xl">
                                    <div className="relative">
                                        {avatarUrl ? (
                                            <img
                                                src={avatarUrl}
                                                alt={displayName || user.full_name}
                                                className="h-20 w-20 rounded-full object-cover border-2 border-accent"
                                            />
                                        ) : (
                                            <div className="h-20 w-20 rounded-full bg-accent/20 border-2 border-accent/50 flex items-center justify-center text-accent text-2xl font-bold">
                                                {(displayName || user.full_name).charAt(0)}
                                            </div>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="text-sm font-bold text-white">Profile Picture</h3>
                                        <p className="text-xs text-gray-300">
                                            Upload a PNG, JPG, or WebP photo (max 2 MB). It appears across your sidebar and header.
                                        </p>
                                        <label className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-primary rounded-lg text-xs font-bold cursor-pointer hover:opacity-90 transition-opacity">
                                            {uploadingAvatar ? (
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            ) : (
                                                <Camera className="w-3.5 h-3.5" />
                                            )}
                                            <span>{uploadingAvatar ? "Uploading..." : "Upload Photo"}</span>
                                            <input
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp,image/gif"
                                                onChange={handleAvatarChange}
                                                disabled={uploadingAvatar}
                                                className="hidden"
                                            />
                                        </label>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">
                                            Full Name
                                        </label>
                                        <input
                                            value={displayName}
                                            onChange={(e) => setDisplayName(e.target.value)}
                                            type="text"
                                            className="w-full bg-white/10 border border-white/15 rounded-xl p-3 text-sm text-white outline-none focus:ring-1 focus:ring-accent"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">
                                            Email Address
                                        </label>
                                        <input
                                            value={user.email || ""}
                                            disabled
                                            type="email"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-gray-300 cursor-not-allowed"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === "general" && isFirmAdmin && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">
                                            Legal Name
                                        </label>
                                        <input
                                            name="legalName"
                                            value={formData.legalName}
                                            onChange={handleInputChange}
                                            type="text"
                                            className="w-full bg-white/10 border border-white/15 rounded-xl p-3 text-sm text-white outline-none focus:ring-1 focus:ring-accent"
                                            placeholder="e.g. ALOS Chambers LLP"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">
                                            Base Jurisdiction
                                        </label>
                                        <input
                                            name="baseJurisdiction"
                                            value={formData.baseJurisdiction}
                                            onChange={handleInputChange}
                                            type="text"
                                            className="w-full bg-white/10 border border-white/15 rounded-xl p-3 text-sm text-white outline-none focus:ring-1 focus:ring-accent"
                                            placeholder="e.g. New York, USA"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">
                                        Default Language for Filings
                                    </label>
                                    <select
                                        name="defaultLanguage"
                                        value={formData.defaultLanguage}
                                        onChange={handleInputChange}
                                        className="w-full bg-primary border border-white/15 rounded-xl p-3 text-sm text-white outline-none focus:ring-1 focus:ring-accent"
                                    >
                                        <option value="English (US)">English (US)</option>
                                        <option value="English (UK)">English (UK)</option>
                                        <option value="Hausa">Hausa</option>
                                        <option value="Yoruba">Yoruba</option>
                                    </select>
                                </div>
                            </div>
                        )}

                        {activeTab === "ai" && isFirmAdmin && (
                            <div className="space-y-6">
                                <div className="p-4 bg-accent/10 border border-accent/25 rounded-2xl flex items-start space-x-4">
                                    <Zap className="w-5 h-5 text-accent mt-1 shrink-0" />
                                    <div>
                                        <p className="text-sm font-bold text-white">Autonomous Policy</p>
                                        <p className="text-xs text-gray-200">
                                            All Cortex Chat, Briefings, Operational Queries, and RAG Summaries run directly on Google Gemini via your GEMINI_API_KEY.
                                        </p>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">
                                            Active Associate Model
                                        </label>
                                        <select
                                            name="aiModel"
                                            value={formData.aiModel}
                                            onChange={handleInputChange}
                                            className="w-full bg-primary border border-white/15 rounded-xl p-3 text-sm text-white outline-none focus:ring-1 focus:ring-accent"
                                        >
                                            <option value="gemini-3.5-flash-lite">Google Gemini 3.5 Flash-Lite (Recommended — Fastest)</option>
                                            <option value="gemini-4-hydrogen">Google Gemini 4 Hydrogen (Auto-fallback enabled)</option>
                                            <option value="gemini-4-neon">Google Gemini 4 Neon (Fast Frontier)</option>
                                            <option value="gemini-4-carbon">Google Gemini 4 Carbon (Deep Reasoning)</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">
                                            Cortex Behavior
                                        </label>
                                        <div
                                            className="flex items-center p-4 bg-white/10 border border-white/15 rounded-xl cursor-pointer"
                                            onClick={() =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    cortexBehaviorEnabled: !prev.cortexBehaviorEnabled,
                                                }))
                                            }
                                        >
                                            <div className="flex-1">
                                                <p className="text-sm font-medium text-white">Proactive Drafting</p>
                                                <p className="text-[10px] text-gray-300 uppercase tracking-tight">
                                                    Allow AI to auto-draft motions for stalled cases
                                                </p>
                                            </div>
                                            <div
                                                className={clsx(
                                                    "w-10 h-6 rounded-full relative transition-colors",
                                                    formData.cortexBehaviorEnabled ? "bg-accent" : "bg-white/20"
                                                )}
                                            >
                                                <div
                                                    className={clsx(
                                                        "absolute top-1 w-4 h-4 bg-primary rounded-full transition-all duration-300",
                                                        formData.cortexBehaviorEnabled ? "right-1" : "left-1"
                                                    )}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === "communications" && isFirmAdmin && (
                            <div className="bg-white rounded-2xl p-6 text-gray-900">
                                <RecipientManagement />
                            </div>
                        )}

                        {activeTab === "team" && isFirmAdmin && (
                            <div className="space-y-6">
                                <h3 className="text-xs font-bold text-gray-300 uppercase tracking-widest">
                                    Active Staff Roles
                                </h3>
                                <div className="space-y-2">
                                    {["Managing Partner", "Associate", "Paralegal", "Admin"].map((role) => (
                                        <div
                                            key={role}
                                            className="flex items-center justify-between p-4 bg-white/10 border border-white/15 rounded-xl"
                                        >
                                            <div className="flex items-center space-x-3">
                                                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
                                                    <User className="w-4 h-4 text-gray-200" />
                                                </div>
                                                <span className="text-sm text-white">{role}</span>
                                            </div>
                                            <span className="text-[10px] px-2 py-1 bg-white/10 rounded text-gray-200 uppercase font-bold tracking-tighter">
                                                Global ACL
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === "billing" && isFirmAdmin && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="p-6 bg-white/10 border border-white/15 rounded-2xl space-y-3">
                                    <label className="text-[10px] font-bold text-gray-300 uppercase tracking-widest block">
                                        Trust Account Threshold (USD)
                                    </label>
                                    <input
                                        name="trustThreshold"
                                        type="number"
                                        min="0"
                                        value={formData.trustThreshold}
                                        onChange={handleInputChange}
                                        className="w-full bg-white/10 border border-white/15 rounded-xl p-3 text-xl font-bold text-white outline-none focus:ring-1 focus:ring-accent"
                                    />
                                    <p className="text-xs text-gray-300 italic">
                                        Trigger automated replenishment alerts below this value.
                                    </p>
                                </div>
                                <div className="p-6 bg-white/10 border border-white/15 rounded-2xl space-y-3">
                                    <label className="text-[10px] font-bold text-gray-300 uppercase tracking-widest block">
                                        Auto-Billing Interval
                                    </label>
                                    <select
                                        name="billingInterval"
                                        value={formData.billingInterval}
                                        onChange={handleInputChange}
                                        className="w-full bg-primary border border-white/15 rounded-xl p-3 text-lg font-bold text-white outline-none focus:ring-1 focus:ring-accent"
                                    >
                                        <option value="Weekly">Weekly</option>
                                        <option value="Bi-Weekly">Bi-Weekly</option>
                                        <option value="Monthly">Monthly</option>
                                    </select>
                                    <p className="text-xs text-gray-300 italic">
                                        Schedule for automatic draft invoice generation.
                                    </p>
                                </div>
                            </div>
                        )}

                        {activeTab === "advanced" && isFirmAdmin && (
                            <div className="space-y-6">
                                <div className="p-6 bg-red-500/10 border border-red-400/25 rounded-2xl space-y-2">
                                    <h3 className="text-red-300 font-bold flex items-center">
                                        <Shield className="w-4 h-4 mr-2" />
                                        Critical System Overrides
                                    </h3>
                                    <p className="text-xs text-gray-300">
                                        Reset cached session states and discovery triggers for this workspace.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleResetDiscoveryCache}
                                    className="w-full p-4 bg-white/10 border border-white/15 rounded-xl text-xs font-bold text-white uppercase tracking-widest hover:bg-red-500/15 hover:border-red-400/30 transition-all flex items-center justify-center"
                                >
                                    Reset Discovery Engine Cache
                                </button>
                                {cacheResetNotice && (
                                    <p className="text-xs text-green-300 text-center font-medium">
                                        {cacheResetNotice}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
