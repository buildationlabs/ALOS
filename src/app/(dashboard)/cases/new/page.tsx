"use client";

import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
    ArrowLeft,
    Save,
    Loader2,
    Users,
    CheckCircle2,
    ShieldCheck,
    FileText,
    Scale,
    AlertCircle,
    ChevronRight,
    ChevronLeft
} from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import { useUser } from "@/components/providers/UserProvider";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

const STEPS = [
    { id: 'identity', title: 'Client & Matter', icon: FileText },
    { id: 'compliance', title: 'Conflict & KYC', icon: ShieldCheck },
    { id: 'strategy', title: 'Facts & Strategy', icon: Scale },
    { id: 'economics', title: 'Team & Economics', icon: Users },
];

export default function NewCasePage() {
    const router = useRouter();
    const user = useUser();
    const [currentStep, setCurrentStep] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [associates, setAssociates] = useState<{ id: string, name: string }[]>([]);
    const [paralegals, setParalegals] = useState<{ id: string, name: string }[]>([]);

    // Form State
    const [formData, setFormData] = useState({
        client_name: '',
        case_type: 'civil',
        jurisdiction: '',
        opposing_counsel: '',
        adverse_party: '',
        conflict_check: false,
        kyc_verified: false,
        facts_summary: '',
        risk_level: 'medium',
        assigned_associate_id: user.id,
        assigned_paralegal_id: '',
        billing_mode: 'hourly'
    });

    const [conflicts, setConflicts] = useState<{ id: string, client_name: string }[]>([]);
    const [checkingConflicts, setCheckingConflicts] = useState(false);

    const checkConflicts = async (adverseParty: string) => {
        if (!adverseParty || adverseParty.length < 3) return;

        setCheckingConflicts(true);
        const supabase = createClient();

        const { data } = await supabase
            .from('cases')
            .select('id, client_name, adverse_party')
            .ilike('client_name', `%${adverseParty}%`)
            .eq('firm_id', user.firm_id);

        const { data: data2 } = await supabase
            .from('cases')
            .select('id, client_name, adverse_party')
            .ilike('adverse_party', `%${adverseParty}%`)
            .eq('firm_id', user.firm_id);

        const allResults = [...(data || []), ...(data2 || [])];
        // Remove duplicates/current case
        const uniqueResults = allResults.filter((v, i, a) => a.findIndex(t => t.id === v.id) === i);

        setConflicts(uniqueResults);
        setCheckingConflicts(false);
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target as any;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? (e.target as any).checked : value
        }));

        if (name === 'adverse_party' && value.length > 2) {
            checkConflicts(value);
        }
    };

    const handleNext = () => {
        if (currentStep < STEPS.length - 1) setCurrentStep(currentStep + 1);
    };

    const handleBack = () => {
        if (currentStep > 0) setCurrentStep(currentStep - 1);
    };

    const handleSubmit = async () => {
        setLoading(true);
        setError(null);

        const supabase = createClient();

        // Insert case
        const { data: caseData, error: insertError } = await supabase
            .from("cases")
            .insert({
                client_name: formData.client_name,
                case_type: formData.case_type as any,
                jurisdiction: formData.jurisdiction,
                primary_lawyer_id: formData.assigned_associate_id,
                assigned_associate_id: formData.assigned_associate_id,
                assigned_paralegal_id: formData.assigned_paralegal_id || null,
                firm_id: user.firm_id,
                opposing_counsel: formData.opposing_counsel,
                adverse_party: formData.adverse_party,
                status: "active",
                risk_score: formData.risk_level === 'high' ? 80 : formData.risk_level === 'medium' ? 50 : 20,
            })
            .select()
            .single();

        if (insertError) {
            setError(getFriendlyErrorMessage(insertError));
            setLoading(false);
            return;
        }

        // Log initial activity
        await supabase.from("activities").insert({
            case_id: caseData.id,
            user_id: user.id,
            activity_type: "other",
            description: `Case onboarded via Law Firm Wizard. KYC Status: ${formData.kyc_verified ? 'Verified' : 'Pending'}. Facts: ${formData.facts_summary.substring(0, 50)}...`
        });

        router.push(`/cases/${caseData.id}`);
        router.refresh();
    };

    return (
        <div className="max-w-4xl mx-auto bg-primary rounded-3xl p-6 lg:p-10 shadow-xl mb-12">
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-4">
                    <Link href="/cases" className="p-2 hover:bg-white/10 rounded-full transition-colors">
                        <ArrowLeft className="h-5 w-5 text-gray-400" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">Case Onboarding</h1>
                        <p className="text-xs text-gray-500 font-medium">Step {currentStep + 1} of {STEPS.length}: {STEPS[currentStep].title}</p>
                    </div>
                </div>
            </div>

            {/* Stepper UI */}
            <div className="flex items-center justify-between mb-10 px-4">
                {STEPS.map((step, idx) => {
                    const Icon = step.icon;
                    const isActive = idx === currentStep;
                    const isCompleted = idx < currentStep;
                    return (
                        <div key={idx} className="flex items-center flex-1 last:flex-none">
                            <div className="flex flex-col items-center group">
                                <div className={clsx(
                                    "w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 border-2",
                                    isActive ? "bg-accent border-accent text-primary scale-110 shadow-[0_0_15px_rgba(var(--color-accent),0.5)]" :
                                        isCompleted ? "bg-green-500/20 border-green-500 text-green-500" :
                                            "bg-white/5 border-white/10 text-gray-500"
                                )}>
                                    {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                                </div>
                                <span className={clsx(
                                    "mt-2 text-[10px] font-bold uppercase tracking-wider",
                                    isActive ? "text-accent" : "text-gray-500"
                                )}>{step.title}</span>
                            </div>
                            {idx < STEPS.length - 1 && (
                                <div className={clsx(
                                    "h-0.5 mx-4 flex-1 transition-colors duration-500",
                                    idx < currentStep ? "bg-green-500" : "bg-white/10"
                                )} />
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Wizard Content */}
            <div className="bg-primary-light/20 border border-white/10 rounded-3xl p-8 backdrop-blur-xl shadow-2xl">
                {error && (
                    <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-xl flex items-center space-x-3">
                        <AlertCircle className="w-5 h-5" />
                        <span className="text-sm font-medium">{error}</span>
                    </div>
                )}

                {/* Step 1: Identity */}
                {currentStep === 0 && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Client Name / Corporate Entity</label>
                                <input
                                    type="text"
                                    name="client_name"
                                    value={formData.client_name}
                                    onChange={handleInputChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:ring-1 focus:ring-accent outline-none transition-all"
                                    placeholder="e.g. Acme Legal Matters Ltd"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Jurisdiction</label>
                                <input
                                    type="text"
                                    name="jurisdiction"
                                    value={formData.jurisdiction}
                                    onChange={handleInputChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:ring-1 focus:ring-accent outline-none transition-all"
                                    placeholder="e.g. High Court, Abuja"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Matter Category</label>
                            <select
                                name="case_type"
                                value={formData.case_type}
                                onChange={handleInputChange}
                                className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:ring-1 focus:ring-accent outline-none transition-all appearance-none"
                            >
                                <option value="criminal">Criminal Defense</option>
                                <option value="civil">Civil Litigation</option>
                                <option value="corporate">Corporate / M&A</option>
                                <option value="immigration">Immigration</option>
                                <option value="other">Other</option>
                            </select>
                        </div>
                    </div>
                )}

                {/* Step 2: Compliance */}
                {currentStep === 1 && (
                    <div className="space-y-8">
                        <div className="p-6 bg-accent/5 border border-accent/20 rounded-2xl">
                            <h3 className="text-accent font-bold mb-2 flex items-center">
                                <ShieldCheck className="w-4 h-4 mr-2" />
                                Mandatory Compliance Checks
                            </h3>
                            <p className="text-xs text-gray-400">Scan for conflicts and verify identities before proceeding.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Adverse Party / Opposing Party</label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        name="adverse_party"
                                        value={formData.adverse_party}
                                        onChange={handleInputChange}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:ring-1 focus:ring-accent outline-none transition-all"
                                        placeholder="e.g. Globex Corp"
                                    />
                                    {checkingConflicts && (
                                        <div className="absolute right-4 top-4">
                                            <Loader2 className="w-4 h-4 animate-spin text-accent" />
                                        </div>
                                    )}
                                </div>
                                {conflicts.length > 0 && (
                                    <div className="mt-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                                        <p className="text-[10px] font-bold text-red-500 uppercase flex items-center mb-1">
                                            <AlertCircle className="w-3 h-3 mr-1" />
                                            Potential Conflict Found
                                        </p>
                                        <ul className="text-xs text-gray-400 space-y-1">
                                            {conflicts.map(c => (
                                                <li key={c.id}>Matched with: <span className="text-white">{c.client_name}</span></li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Opposing Counsel</label>
                                <input
                                    type="text"
                                    name="opposing_counsel"
                                    value={formData.opposing_counsel}
                                    onChange={handleInputChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:ring-1 focus:ring-accent outline-none transition-all"
                                    placeholder="e.g. Harvey Specter, LLC"
                                />
                            </div>
                        </div>

                        <div className="space-y-4">
                            <label className="flex items-center p-4 bg-white/5 border border-white/10 rounded-xl cursor-pointer hover:bg-white/10 transition-colors">
                                <input
                                    type="checkbox"
                                    name="conflict_check"
                                    checked={formData.conflict_check}
                                    onChange={handleInputChange}
                                    className="w-5 h-5 rounded border-white/20 bg-transparent text-accent focus:ring-accent"
                                />
                                <div className="ml-4">
                                    <p className="text-sm font-bold text-white">Conflict of Interest Scan Confirmed</p>
                                    <p className="text-[10px] text-gray-500 uppercase tracking-tight">Verified by {user.name} on {new Date().toLocaleDateString()}</p>
                                </div>
                            </label>

                            <label className="flex items-center p-4 bg-white/5 border border-white/10 rounded-xl cursor-pointer hover:bg-white/10 transition-colors">
                                <input
                                    type="checkbox"
                                    name="kyc_verified"
                                    checked={formData.kyc_verified}
                                    onChange={handleInputChange}
                                    className="w-5 h-5 rounded border-white/20 bg-transparent text-accent focus:ring-accent"
                                />
                                <div className="ml-4">
                                    <p className="text-sm font-bold text-white">KYC & Identity Verification</p>
                                    <p className="text-[10px] text-gray-500 uppercase tracking-tight">Valid ID, Proof of Address, or Corporate registration verified</p>
                                </div>
                            </label>
                        </div>
                    </div>
                )}

                {/* Step 3: Strategy */}
                {currentStep === 2 && (
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Case Facts & Background</label>
                            <textarea
                                name="facts_summary"
                                value={formData.facts_summary}
                                onChange={handleInputChange}
                                rows={5}
                                className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:ring-1 focus:ring-accent outline-none transition-all resize-none"
                                placeholder="Summary of the matter, key dates, and primary factual disputes..."
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Preliminary Risk Assessment</label>
                            <div className="grid grid-cols-3 gap-4">
                                {['low', 'medium', 'high'].map((level) => (
                                    <button
                                        key={level}
                                        type="button"
                                        onClick={() => setFormData(prev => ({ ...prev, risk_level: level }))}
                                        className={clsx(
                                            "py-3 rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all",
                                            formData.risk_level === level ?
                                                "bg-accent border-accent text-primary" :
                                                "bg-white/5 border-white/10 text-gray-500 hover:text-white"
                                        )}
                                    >
                                        {level}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Step 4: Economics */}
                {currentStep === 3 && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Lead Counsel / Associate</label>
                                <select
                                    name="assigned_associate_id"
                                    value={formData.assigned_associate_id}
                                    onChange={handleInputChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:ring-1 focus:ring-accent outline-none transition-all"
                                >
                                    {associates.map(a => (
                                        <option key={a.id} value={a.id}>{a.name} ({a.id === user.id ? 'You' : 'Associate'})</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Paralegal Support</label>
                                <select
                                    name="assigned_paralegal_id"
                                    value={formData.assigned_paralegal_id}
                                    onChange={handleInputChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:ring-1 focus:ring-accent outline-none transition-all"
                                >
                                    <option value="">No paralegal assigned</option>
                                    {paralegals.map(p => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Billing Arrangement</label>
                            <div className="grid grid-cols-2 gap-4">
                                {['hourly', 'contingency', 'retainer', 'pro-bono'].map((mode) => (
                                    <button
                                        key={mode}
                                        type="button"
                                        onClick={() => setFormData(prev => ({ ...prev, billing_mode: mode }))}
                                        className={clsx(
                                            "py-3 rounded-xl border text-[10px] font-bold uppercase tracking-widest transition-all",
                                            formData.billing_mode === mode ?
                                                "bg-accent border-accent text-primary" :
                                                "bg-white/5 border-white/10 text-gray-500 hover:text-white"
                                        )}
                                    >
                                        {mode.replace('-', ' ')}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Navigation Buttons */}
                <div className="mt-10 flex items-center justify-between pt-6 border-t border-white/10">
                    <button
                        onClick={handleBack}
                        disabled={currentStep === 0}
                        className={clsx(
                            "flex items-center space-x-2 text-sm font-bold text-gray-500 hover:text-white transition-all",
                            currentStep === 0 && "opacity-0 pointer-events-none"
                        )}
                    >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Previous</span>
                    </button>

                    {currentStep < STEPS.length - 1 ? (
                        <button
                            onClick={handleNext}
                            className="bg-accent text-primary px-8 py-3 rounded-xl font-bold flex items-center space-x-2 hover:opacity-90 transition-all shadow-[0_0_20px_rgba(var(--color-accent),0.3)]"
                        >
                            <span>Next Step</span>
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    ) : (
                        <button
                            onClick={handleSubmit}
                            disabled={loading}
                            className="bg-accent text-primary px-8 py-3 rounded-xl font-bold flex items-center space-x-2 hover:opacity-90 transition-all shadow-[0_0_20px_rgba(var(--color-accent),0.3)] disabled:opacity-50"
                        >
                            {loading ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <>
                                    <Save className="w-4 h-4" />
                                    <span>Onboard Matter</span>
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
