"use client";

import { useState } from "react";
import {
    User,
    Bot,
    Shield,
    Globe,
    CreditCard,
    Settings as SettingsIcon,
    Terminal,
    Users,
    Zap,
    Save,
    Loader2,
    Check,
    MessageSquare as MessageIcon
} from "lucide-react";
import { RecipientManagement } from "@/components/dashboard/RecipientManagement";
import clsx from "clsx";

interface SettingsViewProps {
    user: {
        id: string;
        email: string | undefined;
        full_name: string;
        role: string;
    };
}

const TABS = [
    { id: 'general', title: 'General', icon: SettingsIcon },
    { id: 'ai', title: 'AI & Cortex', icon: Bot },
    { id: 'communications', title: 'Communications', icon: MessageIcon },
    { id: 'team', title: 'Team & Auth', icon: Users },
    { id: 'billing', title: 'Economics', icon: CreditCard },
    { id: 'advanced', title: 'Advanced', icon: Terminal },
];

export function SettingsView({ user }: SettingsViewProps) {
    const [activeTab, setActiveTab] = useState('general');
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    const [formData, setFormData] = useState({
        legalName: 'ALOS Chambers LLP',
        baseJurisdiction: 'New York, USA',
        defaultLanguage: 'English (US)',
        aiModel: 'Google Gemini 3 Pro (via OpenRouter)',
        cortexBehaviorEnabled: true,
        trustThreshold: '2500',
        billingInterval: 'Bi-Weekly'
    });

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = () => {
        setSaving(true);
        setTimeout(() => {
            // Future: integrate API call here to save formData
            setSaving(false);
            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
        }, 1200);
    };

    return (
        <div className="flex flex-col lg:flex-row h-full gap-8 max-w-6xl mx-auto">
            {/* Sidebar Navigation */}
            <aside className="w-full lg:w-64 space-y-1">
                <p className="px-4 mb-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">System Settings</p>
                {TABS.map((tab) => {
                    const Icon = tab.icon;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={clsx(
                                "w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group text-sm font-medium",
                                activeTab === tab.id
                                    ? "bg-accent text-primary shadow-[0_4px_20px_rgba(var(--color-accent),0.3)]"
                                    : "text-gray-400 hover:text-white hover:bg-white/5"
                            )}
                        >
                            <Icon className={clsx("w-4 h-4", activeTab === tab.id ? "text-primary" : "text-gray-500 group-hover:text-accent")} />
                            <span>{tab.title}</span>
                        </button>
                    );
                })}
            </aside>

            {/* Content Area */}
            <main className="flex-1 min-w-0">
                <div className="bg-primary-light/10 border border-white/10 rounded-3xl p-8 backdrop-blur-xl flex flex-col h-full min-h-[600px]">

                    {/* Header */}
                    <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/5">
                        <div className="flex items-center space-x-4">
                            <div className="p-3 bg-accent/10 rounded-xl">
                                {TABS.find(t => t.id === activeTab)?.icon({ className: "w-6 h-6 text-accent" })}
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white tracking-tight">{TABS.find(t => t.id === activeTab)?.title}</h2>
                                <p className="text-xs text-gray-500 font-medium">Configure your firm's operational parameters.</p>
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
                            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> :
                                saved ? <Check className="w-4 h-4" /> :
                                    <Save className="w-4 h-4" />}
                            <span>{saved ? "Changes Saved" : "Save Changes"}</span>
                        </button>
                    </div>

                    {/* Tab Content */}
                    <div className="flex-1 space-y-8">
                        {activeTab === 'general' && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Legal Name</label>
                                        <input
                                            name="legalName"
                                            value={formData.legalName}
                                            onChange={handleInputChange}
                                            type="text"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:ring-1 focus:ring-accent"
                                            placeholder="e.g. ALOS Chambers LLP" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Base Jurisdiction</label>
                                        <input
                                            name="baseJurisdiction"
                                            value={formData.baseJurisdiction}
                                            onChange={handleInputChange}
                                            type="text"
                                            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:ring-1 focus:ring-accent"
                                            placeholder="e.g. New York, USA" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Default Language for Filings</label>
                                    <select
                                        name="defaultLanguage"
                                        value={formData.defaultLanguage}
                                        onChange={handleInputChange}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:ring-1 focus:ring-accent"
                                    >
                                        <option value="English (US)">English (US)</option>
                                        <option value="English (UK)">English (UK)</option>
                                        <option value="Hausa">Hausa</option>
                                        <option value="Yoruba">Yoruba</option>
                                    </select>
                                </div>
                            </div>
                        )}

                        {activeTab === 'ai' && (
                            <div className="space-y-6">
                                <div className="p-4 bg-accent/5 border border-accent/20 rounded-2xl flex items-start space-x-4">
                                    <Zap className="w-5 h-5 text-accent mt-1 shrink-0" />
                                    <div>
                                        <p className="text-sm font-bold text-white">Autonomous Policy</p>
                                        <p className="text-xs text-gray-400">Current model is leveraging OpenRouter with Gemini 3 Pro Preview.</p>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Active Associate Model</label>
                                        <select
                                            name="aiModel"
                                            value={formData.aiModel}
                                            onChange={handleInputChange}
                                            className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-white outline-none focus:ring-1 focus:ring-accent"
                                        >
                                            <option value="Google Gemini 3 Pro (via OpenRouter)">Google Gemini 3 Pro (via OpenRouter)</option>
                                            <option value="HuggingFace Model Placeholder">HuggingFace Model Placeholder</option>
                                            <option value="DeepSeek R1 (External)">DeepSeek R1 (External)</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Cortex Behavior</label>
                                        <div
                                            className="flex items-center p-4 bg-white/5 border border-white/10 rounded-xl cursor-pointer"
                                            onClick={() => setFormData(prev => ({ ...prev, cortexBehaviorEnabled: !prev.cortexBehaviorEnabled }))}
                                        >
                                            <div className="flex-1">
                                                <p className="text-sm font-medium text-white">Proactive Drafting</p>
                                                <p className="text-[10px] text-gray-500 uppercase tracking-tight">Allow AI to auto-draft motions for stalled cases</p>
                                            </div>
                                            <div className="w-10 h-6 bg-accent rounded-full relative">
                                                <div className={clsx(
                                                    "absolute top-1 w-4 h-4 bg-primary rounded-full transition-all duration-300",
                                                    formData.cortexBehaviorEnabled ? "right-1" : "left-1 border border-accent bg-transparent"
                                                )} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'communications' && (
                            <div className="space-y-6">
                                <RecipientManagement />
                            </div>
                        )}

                        {activeTab === 'team' && (
                            <div className="space-y-6">
                                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Active Staff Roles</h3>
                                <div className="space-y-2">
                                    {['Managing Partner', 'Associate', 'Paralegal', 'Admin'].map((role) => (
                                        <div key={role} className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl">
                                            <div className="flex items-center space-x-3">
                                                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                                                    <User className="w-4 h-4 text-gray-400" />
                                                </div>
                                                <span className="text-sm text-white">{role}</span>
                                            </div>
                                            <span className="text-[10px] px-2 py-1 bg-white/10 rounded text-gray-400 uppercase font-bold tracking-tighter">Global ACL</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === 'billing' && (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="p-6 bg-white/5 border border-white/10 rounded-2xl space-y-4">
                                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Trust Account Threshold</p>
                                        <p className="text-2xl font-bold text-white">$2,500.00</p>
                                        <p className="text-xs text-gray-500 italic">Trigger automated replenishment alerts below this value.</p>
                                    </div>
                                    <div className="p-6 bg-white/5 border border-white/10 rounded-2xl space-y-4">
                                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Auto-Billing Interval</p>
                                        <p className="text-2xl font-bold text-white">Bi-Weekly</p>
                                        <p className="text-xs text-gray-500 italic">Invoices are auto-drafted every 1st and 15th.</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'advanced' && (
                            <div className="space-y-6">
                                <div className="p-6 bg-red-500/5 border border-red-500/20 rounded-2xl space-y-2">
                                    <h3 className="text-red-500 font-bold flex items-center">
                                        <Shield className="w-4 h-4 mr-2" />
                                        Critical System Overrides
                                    </h3>
                                    <p className="text-xs text-gray-500">Enable direct database debugging and low-level engine control. Only for authorized technical audit.</p>
                                </div>
                                <button className="w-full p-4 bg-white/5 border border-white/10 rounded-xl text-xs font-bold text-white uppercase tracking-widest hover:bg-red-500/10 hover:border-red-500/20 transition-all flex items-center justify-center">
                                    Reset Discovery Engine Cache
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
