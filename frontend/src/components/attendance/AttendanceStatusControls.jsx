import { CalendarOff, Keyboard, RotateCcw } from "lucide-react";
import { ATTENDANCE_STATUS_META, ATTENDANCE_STATUS_ORDER } from "../../utils/attendanceStatus";

export function AttendanceStatusCapsule({
    counts = null,
    isHoliday = false,
    canModifySession = true,
    onMarkAll = null,
    onRequestHolidayToggle = null,
    savingHoliday = false
}) {
    return (
        <section
            aria-label="Attendance status legend and session controls"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
        >
            <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
                        <Keyboard className="w-3.5 h-3.5 text-indigo-500" />
                        Keys:
                    </span>
                    {ATTENDANCE_STATUS_ORDER.map((code) => {
                        const meta = ATTENDANCE_STATUS_META[code];
                        return (
                            <span
                                key={code}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold ${meta.badgeClass}`}
                            >
                                <kbd className="font-mono font-black">{meta.shortLabel}</kbd>
                                <span>= {meta.label}</span>
                                {counts && (
                                    <span className="opacity-75 font-mono">({counts[code] ?? 0})</span>
                                )}
                            </span>
                        );
                    })}
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold">
                        <span className="font-mono font-black">H</span>
                        <span>= Holiday (Session)</span>
                    </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Press <span className="font-mono font-semibold">P / A / L / O</span> while a student row in the grid is focused, <span className="font-mono font-semibold">Enter</span> for next student, <span className="font-mono font-semibold">Shift + Arrows</span> then <span className="font-mono font-semibold">Ctrl + D</span> to fill down. Holiday applies to the whole class session.
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!isHoliday && canModifySession && onMarkAll && (
                    <>
                        <button
                            type="button"
                            onClick={() => onMarkAll("P")}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors"
                        >
                            All Present
                        </button>
                        <button
                            type="button"
                            onClick={() => onMarkAll("A")}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors"
                        >
                            All Absent
                        </button>
                    </>
                )}

                {canModifySession && onRequestHolidayToggle && (
                    <button
                        type="button"
                        onClick={onRequestHolidayToggle}
                        disabled={savingHoliday}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors disabled:opacity-50 ${
                            isHoliday
                                ? "border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-500/20"
                                : "border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/20"
                        }`}
                    >
                        {isHoliday ? <RotateCcw className="w-3.5 h-3.5" /> : <CalendarOff className="w-3.5 h-3.5" />}
                        <span>{isHoliday ? "Remove Holiday" : "Mark Holiday"}</span>
                    </button>
                )}
            </div>
        </section>
    );
}

export function AttendanceHolidayBanner({
    date,
    canModifySession = true,
    onRemoveHoliday = null,
    savingHoliday = false
}) {
    return (
        <section
            role="status"
            className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
            <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0">
                    <CalendarOff className="w-5 h-5" />
                </div>
                <div>
                    <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                        Holiday Marked for {date}
                    </h3>
                    <p className="text-xs text-amber-800/90 dark:text-amber-300/90 mt-1">
                        This class session is recorded as a Holiday. Individual student attendance editing is disabled and this date is excluded from total classes and percentage calculations.
                    </p>
                </div>
            </div>

            {canModifySession && onRemoveHoliday && (
                <button
                    type="button"
                    onClick={onRemoveHoliday}
                    disabled={savingHoliday}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors shrink-0 disabled:opacity-50"
                >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{savingHoliday ? "Updating..." : "Remove Holiday"}</span>
                </button>
            )}
        </section>
    );
}
