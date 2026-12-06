export const ATTENDANCE_STATUS_ORDER = ["P", "A", "L", "O"];

export const ATTENDANCE_STATUS_META = {
    P: {
        code: "P",
        label: "Present",
        shortLabel: "P",
        attended: true,
        activeClass:
            "bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-500/20",
        idleClass:
            "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300",
        badgeClass:
            "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30"
    },
    A: {
        code: "A",
        label: "Absent",
        shortLabel: "A",
        attended: false,
        activeClass:
            "bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-500/20",
        idleClass:
            "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-rose-400 hover:text-rose-700 dark:hover:text-rose-300",
        badgeClass:
            "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-500/30"
    },
    L: {
        code: "L",
        label: "Late",
        shortLabel: "L",
        attended: true,
        activeClass:
            "bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-500/20",
        idleClass:
            "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-400 hover:text-amber-700 dark:hover:text-amber-300",
        badgeClass:
            "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-500/30"
    },
    O: {
        code: "O",
        label: "On Duty",
        shortLabel: "O",
        attended: true,
        activeClass:
            "bg-sky-600 text-white border-sky-600 shadow-sm shadow-sky-500/20",
        idleClass:
            "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-sky-400 hover:text-sky-700 dark:hover:text-sky-300",
        badgeClass:
            "bg-sky-50 dark:bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-500/30"
    }
};

export const VALID_STUDENT_STATUSES = new Set(ATTENDANCE_STATUS_ORDER);

export function normalizeRecordStatus(record) {
    const raw = String(record?.status ?? "").trim().toUpperCase();
    if (VALID_STUDENT_STATUSES.has(raw)) {
        return raw;
    }
    return Number(record?.present) === 1 ? "P" : "A";
}

export function buildDefaultAttendanceMap(students, defaultStatus = "A") {
    const safeDefault = VALID_STUDENT_STATUSES.has(defaultStatus) ? defaultStatus : "A";
    const map = {};
    (students || []).forEach((student) => {
        map[student.student_id] = safeDefault;
    });
    return map;
}

export function buildAttendancePayloadRecords(students, attendanceByStudent) {
    return (students || []).map((student) => {
        const status = attendanceByStudent?.[student.student_id];
        return {
            student_id: student.student_id,
            status: VALID_STUDENT_STATUSES.has(status) ? status : "A"
        };
    });
}

export function summarizeAttendanceStatuses(students, attendanceByStudent) {
    const counts = { P: 0, A: 0, L: 0, O: 0 };
    (students || []).forEach((student) => {
        const status = attendanceByStudent?.[student.student_id] || "A";
        if (status in counts) {
            counts[status] += 1;
        }
    });
    return counts;
}
