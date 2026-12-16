"use client";

import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, CheckCircle, Loader2, Eye, EyeOff, Mail } from "lucide-react";
import Link from "next/link";
import { ALOSLogo } from "@/components/brand/ALOSLogo";
import { getFriendlyErrorMessage } from "@/lib/errorMessages";

export default function SignupPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);
    const [success, setSuccess] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [formData, setFormData] = useState({
        fullName: "",
        email: "",
        password: "",
        confirmPassword: "",
        firmName: "",
        role: "managing_partner",
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!formData.fullName.trim()) {
            setError("Please enter your full name.");
            return;
        }
        if (!formData.firmName.trim()) {
            setError("Please enter your law firm name.");
            return;
        }
        if (formData.password !== formData.confirmPassword) {
            setError("Your passwords do not match. Please re-enter them.");
            return;
        }
        if (formData.password.length < 6) {
            setError("Your password must be at least 6 characters long.");
            return;
        }

        setLoading(true);

        try {
            const supabase = createClient();

            // 1. Create Auth User
            const { data: authData, error: signUpError } = await supabase.auth.signUp({
                email: formData.email.trim(),
                password: formData.password,
                options: {
                    data: {
                        full_name: formData.fullName.trim(),
                        firm_name: formData.firmName.trim(),
                        role: "managing_partner",
                    },
                    emailRedirectTo: `${window.location.origin}/auth/callback`,
                },
            });

            if (signUpError) {
                setError(getFriendlyErrorMessage(signUpError, "signup"));
                setLoading(false);
                return;
            }

            const user = authData.user;
            if (!user) {
                setError(getFriendlyErrorMessage("Missing user after signUp", "signup"));
                setLoading(false);
                return;
            }

            // Supabase returns an empty identities array when email already exists and confirmation is enabled
            if (Array.isArray(user.identities) && user.identities.length === 0) {
                setError("An account with this email already exists. Please sign in instead.");
                setLoading(false);
                return;
            }

            // 2. Atomically create Firm & Profile (works even when email confirmation leaves session null)
            const { error: setupError } = await supabase.rpc("complete_firm_signup", {
                p_user_id: user.id,
                p_firm_name: formData.firmName.trim(),
                p_full_name: formData.fullName.trim(),
            });

            if (setupError) {
                setError(getFriendlyErrorMessage(setupError, "signup"));
                setLoading(false);
                return;
            }

            setLoading(false);

            if (!authData.session) {
                setNeedsEmailConfirmation(true);
                return;
            }

            setSuccess(true);
            setTimeout(() => {
                router.push("/dashboard");
                router.refresh();
            }, 1500);
        } catch (err) {
            setError(getFriendlyErrorMessage(err, "signup"));
            setLoading(false);
        }
    };

    if (needsEmailConfirmation) {
        return (
            <div className="min-h-screen bg-surface-muted flex flex-col justify-center py-12 sm:px-6 lg:px-8">
                <div className="sm:mx-auto sm:w-full sm:max-w-md">
                    <div className="bg-white py-10 px-6 shadow-lg sm:rounded-xl sm:px-10 text-center space-y-4">
                        <div className="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-blue-100">
                            <Mail className="h-7 w-7 text-primary" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900">Check your email</h2>
                        <p className="text-sm text-gray-600">
                            Your firm <strong>{formData.firmName}</strong> has been registered! We sent a
                            confirmation link to <strong>{formData.email}</strong>.
                        </p>
                        <p className="text-xs text-gray-500">
                            Click the link in your inbox to activate your account, then sign in.
                        </p>
                        <div className="pt-2">
                            <Link
                                href="/login"
                                className="inline-flex justify-center w-full py-2.5 px-4 rounded-md text-sm font-semibold text-white bg-primary hover:bg-primary-light transition-colors"
                            >
                                Go to Sign In
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (success) {
        return (
            <div className="min-h-screen bg-surface-muted flex flex-col justify-center py-12 sm:px-6 lg:px-8">
                <div className="sm:mx-auto sm:w-full sm:max-w-md">
                    <div className="bg-white py-10 px-6 shadow-lg sm:rounded-xl sm:px-10 text-center">
                        <div className="mx-auto flex items-center justify-center h-14 w-14 rounded-full bg-green-100 mb-4">
                            <CheckCircle className="h-8 w-8 text-green-600" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">
                            Firm Registered!
                        </h2>
                        <p className="text-gray-600 mb-1">
                            Welcome to ALOS. Your <strong>7-day free trial</strong> has started.
                        </p>
                        <p className="text-sm text-gray-500">
                            Redirecting to your firm&apos;s dashboard...
                        </p>
                        <div className="mt-4">
                            <Loader2 className="h-5 w-5 animate-spin text-primary mx-auto" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-surface-muted flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-lg">
                <div className="flex justify-center">
                    <ALOSLogo size="lg" variant="full" />
                </div>
                <p className="mt-4 text-center text-sm text-gray-600">
                    Register your firm · Start your <strong>7-day free trial</strong>
                </p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg">
                <div className="bg-white py-8 px-6 shadow-lg sm:rounded-xl sm:px-10">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div>
                            <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">
                                Full Name
                            </label>
                            <input
                                id="fullName"
                                name="fullName"
                                type="text"
                                required
                                value={formData.fullName}
                                onChange={handleChange}
                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                                placeholder="e.g. Adaeze Okwu"
                            />
                        </div>

                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                                Work Email
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                required
                                value={formData.email}
                                onChange={handleChange}
                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                                placeholder="adaeze@yourfirm.com"
                            />
                        </div>

                        <div>
                            <label htmlFor="firmName" className="block text-sm font-medium text-gray-700">
                                Law Firm Name
                            </label>
                            <input
                                id="firmName"
                                name="firmName"
                                type="text"
                                required
                                value={formData.firmName}
                                onChange={handleChange}
                                className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                                placeholder="e.g. Okwu & Partners"
                            />
                        </div>

                        <input type="hidden" name="role" value="managing_partner" />

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                    Password
                                </label>
                                <div className="mt-1 relative">
                                    <input
                                        id="password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        required
                                        value={formData.password}
                                        onChange={handleChange}
                                        className="block w-full px-3 py-2 pr-10 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                                        placeholder="Min 6 characters"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 transition-colors"
                                        tabIndex={-1}
                                    >
                                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                                    Confirm Password
                                </label>
                                <div className="mt-1 relative">
                                    <input
                                        id="confirmPassword"
                                        name="confirmPassword"
                                        type={showConfirmPassword ? "text" : "password"}
                                        required
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        className="block w-full px-3 py-2 pr-10 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-primary focus:border-primary sm:text-sm"
                                        placeholder="Repeat password"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600 transition-colors"
                                        tabIndex={-1}
                                    >
                                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {error && (
                            <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded">
                                <p className="text-sm text-red-700">{error}</p>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-semibold text-white bg-primary hover:bg-primary-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {loading ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                                "Start 7-Day Free Trial"
                            )}
                        </button>
                    </form>

                    <div className="mt-6 bg-blue-50 rounded-lg p-4 border border-blue-100 text-center">
                        <p className="text-xs text-blue-800">
                            Full access to all ALOS features for 7 days.
                        </p>
                    </div>

                    <div className="mt-6 text-center">
                        <Link
                            href="/login"
                            className="inline-flex items-center text-sm font-medium text-primary hover:text-primary-light transition-colors"
                        >
                            <ArrowLeft className="h-4 w-4 mr-1" />
                            Already have an account? Sign in
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
