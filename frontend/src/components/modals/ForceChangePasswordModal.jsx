import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
    AlertCircle,
    CheckCircle2,
    Eye,
    EyeOff,
    KeyRound,
    Lock,
    LogOut,
    ShieldAlert
} from "lucide-react";
import api from "../../utils/api";
import Button from "../ui/Button";
import Spinner from "../ui/Spinner";

const PASSWORD_RULES = [
    {
        id: "length",
        label: "At least 8 characters",
        test: (pw) => pw.length >= 8
    },
    {
        id: "letter",
        label: "Contains at least one letter",
        test: (pw) => /[A-Za-z]/.test(pw)
    },
    {
        id: "number",
        label: "Contains at least one number",
        test: (pw) => /[0-9]/.test(pw)
    },
    {
        id: "different",
        label: "Different from current password",
        test: (pw, current) => Boolean(pw) && pw !== current
    },
    {
        id: "match",
        label: "Matches confirm password",
        test: (pw, _current, confirm) => Boolean(pw) && pw === confirm
    }
];

const ForceChangePasswordModal = ({
    open,
    reason = "FIRST_LOGIN",
    onSuccess,
    onLogout
}) => {
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [submitting, setSubmitting] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!open) return undefined;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const preventEscape = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
            }
        };

        window.addEventListener("keydown", preventEscape, true);

        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener("keydown", preventEscape, true);
        };
    }, [open]);

    const ruleStates = useMemo(
        () =>
            PASSWORD_RULES.map((rule) => ({
                ...rule,
                passed: rule.test(newPassword, currentPassword, confirmPassword)
            })),
        [newPassword, currentPassword, confirmPassword]
    );

    const allRulesPassed = useMemo(
        () => Boolean(currentPassword) && ruleStates.every((rule) => rule.passed),
        [currentPassword, ruleStates]
    );

    if (!open) return null;

    const isExpired = reason === "EXPIRED";
    const heading = isExpired
        ? "Password Expired"
        : "Change Default Password";
    const description = isExpired
        ? "Your password has reached the 180-day security limit. Please set a new password to continue using the Student Portal."
        : "For your account security, you must change your temporary password on first login before accessing the Student Portal.";

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");

        if (!currentPassword || !newPassword || !confirmPassword) {
            setError("Please fill in all password fields.");
            return;
        }

        if (!allRulesPassed) {
            const firstFailed = ruleStates.find((rule) => !rule.passed);
            setError(
                firstFailed
                    ? `Requirement not met: ${firstFailed.label}.`
                    : "Please meet all password requirements."
            );
            return;
        }

        setSubmitting(true);
        try {
            const token = localStorage.getItem("token");
            const res = await api.post(
                "/api/auth/change-password",
                {
                    currentPassword,
                    newPassword,
                    confirmPassword
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            onSuccess?.(res.data);
        } catch (err) {
            setError(
                err?.response?.data?.message ||
                    "Failed to update password. Please try again."
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleSignOut = async () => {
        if (submitting || loggingOut) return;
        setLoggingOut(true);
        try {
            await onLogout?.();
        } finally {
            setLoggingOut(false);
        }
    };

    return createPortal(
        <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/75 px-4 py-6 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-labelledby="force-password-modal-title"
        >
            <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                {/* Header */}
                <div className="border-b border-slate-100 px-6 py-5 dark:border-slate-800">
                    <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-indigo-100 bg-indigo-50 text-indigo-600 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-400">
                            <ShieldAlert className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                                Student Security Policy
                            </p>
                            <h2
                                id="force-password-modal-title"
                                className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white"
                            >
                                {heading}
                            </h2>
                            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                                {description}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
                    {error && (
                        <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-600 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Current Password */}
                    <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Current Password
                        </label>
                        <div className="relative">
                            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type={showCurrent ? "text" : "password"}
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                autoComplete="current-password"
                                required
                                placeholder="Enter current password"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm font-medium text-slate-900 outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                            />
                            <button
                                type="button"
                                onClick={() => setShowCurrent((prev) => !prev)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500"
                                aria-label={showCurrent ? "Hide current password" : "Show current password"}
                            >
                                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                    </div>

                    {/* New Password */}
                    <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            New Password
                        </label>
                        <div className="relative">
                            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type={showNew ? "text" : "password"}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                autoComplete="new-password"
                                required
                                placeholder="Minimum 8 chars (letters & numbers)"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm font-medium text-slate-900 outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                            />
                            <button
                                type="button"
                                onClick={() => setShowNew((prev) => !prev)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500"
                                aria-label={showNew ? "Hide new password" : "Show new password"}
                            >
                                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                    </div>

                    {/* Confirm Password */}
                    <div className="space-y-1.5">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            Confirm New Password
                        </label>
                        <div className="relative">
                            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type={showConfirm ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                autoComplete="new-password"
                                required
                                placeholder="Re-enter new password"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm font-medium text-slate-900 outline-none transition-all focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirm((prev) => !prev)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-indigo-500"
                                aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                            >
                                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                    </div>

                    {/* Live Validation Rules */}
                    <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Password Requirements
                        </p>
                        <ul className="space-y-1.5">
                            {ruleStates.map((rule) => (
                                <li
                                    key={rule.id}
                                    className={`flex items-center gap-2 text-xs font-medium transition-colors ${
                                        rule.passed
                                            ? "text-emerald-600 dark:text-emerald-400"
                                            : "text-slate-500 dark:text-slate-400"
                                    }`}
                                >
                                    <CheckCircle2
                                        className={`h-3.5 w-3.5 shrink-0 ${
                                            rule.passed
                                                ? "text-emerald-500"
                                                : "text-slate-300 dark:text-slate-700"
                                        }`}
                                    />
                                    <span>{rule.label}</span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row">
                        <Button
                            type="button"
                            variant="secondary"
                            size="lg"
                            className="sm:w-auto"
                            onClick={handleSignOut}
                            disabled={submitting || loggingOut}
                        >
                            <LogOut className="h-4 w-4" />
                            <span>{loggingOut ? "Signing Out..." : "Sign Out"}</span>
                        </Button>

                        <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            className="flex-1"
                            disabled={submitting || loggingOut}
                        >
                            {submitting ? (
                                <>
                                    <Spinner size="sm" />
                                    <span>Updating Password...</span>
                                </>
                            ) : (
                                "Update Password & Continue"
                            )}
                        </Button>
                    </div>
                </form>
            </div>
        </div>,
        document.body
    );
};

export default ForceChangePasswordModal;
