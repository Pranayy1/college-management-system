import { useEffect, useMemo, useRef, useState } from "react";
import { Keyboard, Search, X } from "lucide-react";
import {
    KEYBOARD_SHORTCUTS,
    SHORTCUT_ROLES,
    getAvailableShortcuts
} from "../../config/keyboardShortcuts";

const CONTEXT_LABELS = {
    global: "General",
    attendance: "Attendance",
    marks: "Marks",
    students: "Students",
    faculties: "Faculties",
    "payment-verification": "Payment Verification",
    fees: "Fees"
};

export default function ShortcutHelpModal({
    open,
    onClose,
    role,
    context = "global",
    hasGrid = false,
    registry = KEYBOARD_SHORTCUTS
}) {
    const [query, setQuery] = useState("");
    const [viewScope, setViewScope] = useState("all"); // "all" | "page"
    const dialogRef = useRef(null);
    const searchInputRef = useRef(null);
    const closeButtonRef = useRef(null);
    const previousFocusRef = useRef(null);

    const isAllowedRole = SHORTCUT_ROLES.includes(role);

    useEffect(() => {
        if (!open || !isAllowedRole) return undefined;

        previousFocusRef.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;

        const focusTimer = window.setTimeout(() => {
            searchInputRef.current?.focus();
        }, 0);

        return () => {
            window.clearTimeout(focusTimer);
            const prev = previousFocusRef.current;
            if (prev && typeof prev.focus === "function") {
                prev.focus();
            }
        };
    }, [open, isAllowedRole]);

    useEffect(() => {
        if (!open || !isAllowedRole) return undefined;

        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                setQuery("");
                setViewScope("all");
                onClose?.();
                return;
            }

            if (event.key === "Tab" && dialogRef.current) {
                const focusables = Array.from(
                    dialogRef.current.querySelectorAll(
                        'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
                    )
                ).filter((el) => el.offsetParent !== null);

                if (focusables.length === 0) return;

                const first = focusables[0];
                const last = focusables[focusables.length - 1];

                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        };

        window.addEventListener("keydown", handleKeyDown, true);
        return () => window.removeEventListener("keydown", handleKeyDown, true);
    }, [open, isAllowedRole, onClose]);

    const handleClose = () => {
        setQuery("");
        setViewScope("all");
        onClose?.();
    };

    const contextLabel = CONTEXT_LABELS[context] || context;

    const availableShortcuts = useMemo(
        () =>
            getAvailableShortcuts({
                role,
                context,
                hasGrid,
                scope: viewScope,
                registry
            }),
        [role, context, hasGrid, viewScope, registry]
    );

    const filteredShortcuts = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return availableShortcuts;
        return availableShortcuts.filter((item) => {
            return (
                item.action.toLowerCase().includes(q) ||
                item.keys.toLowerCase().includes(q) ||
                item.module.toLowerCase().includes(q) ||
                (item.description || "").toLowerCase().includes(q)
            );
        });
    }, [availableShortcuts, query]);

    if (!open || !isAllowedRole) return null;

    return (
        <div
            className="fixed inset-0 z-[100] hidden lg:flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm"
            onClick={handleClose}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="shortcut-help-title"
                onClick={(event) => event.stopPropagation()}
                className="w-full max-w-2xl max-h-[82vh] flex flex-col overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl animate-in fade-in zoom-in-95 duration-200"
            >
                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-500/20 shrink-0">
                            <Keyboard className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                            <h2
                                id="shortcut-help-title"
                                className="text-base font-bold text-slate-900 dark:text-slate-100 truncate"
                            >
                                Keyboard Shortcuts
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {viewScope === "all"
                                    ? "Sorted A–Z · All permitted shortcuts"
                                    : `Sorted A–Z · Page related (${contextLabel})`}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        <div
                            role="group"
                            aria-label="Shortcut scope filter"
                            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80"
                        >
                            <button
                                type="button"
                                onClick={() => setViewScope("all")}
                                aria-pressed={viewScope === "all"}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                                    viewScope === "all"
                                        ? "bg-indigo-600 text-white shadow-xs"
                                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                                }`}
                            >
                                All Shortcuts
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewScope("page")}
                                aria-pressed={viewScope === "page"}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${
                                    viewScope === "page"
                                        ? "bg-indigo-600 text-white shadow-xs"
                                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                                }`}
                            >
                                This Page
                            </button>
                        </div>

                        <div className="h-6 w-px bg-slate-200 dark:bg-slate-800" aria-hidden="true" />

                        <button
                            ref={closeButtonRef}
                            type="button"
                            onClick={handleClose}
                            aria-label="Close Keyboard Shortcuts"
                            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Search Input */}
                <div className="px-6 py-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-950/40">
                    <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            ref={searchInputRef}
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Search shortcuts..."
                            aria-label="Search shortcuts"
                            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                        />
                    </div>
                </div>

                {/* Shortcut List */}
                <div
                    tabIndex={0}
                    aria-label="Available keyboard shortcuts list"
                    className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-slate-100 dark:divide-slate-800/60 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500/30"
                >
                    {filteredShortcuts.length === 0 ? (
                        <div className="py-12 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
                            No shortcuts found
                        </div>
                    ) : (
                        filteredShortcuts.map((item) => (
                            <div
                                key={item.id}
                                className="py-3 flex items-start justify-between gap-4"
                            >
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                            {item.action}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                            {item.module}
                                        </span>
                                    </div>
                                    {item.description && (
                                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                            {item.description}
                                        </p>
                                    )}
                                </div>

                                <kbd className="shrink-0 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold text-slate-800 dark:text-slate-200 shadow-xs">
                                    {item.keys}
                                </kbd>
                            </div>
                        ))
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>Showing {filteredShortcuts.length} shortcut(s)</span>
                    <span>
                        Press <kbd className="font-mono font-bold">Esc</kbd> to close
                    </span>
                </div>
            </div>
        </div>
    );
}
