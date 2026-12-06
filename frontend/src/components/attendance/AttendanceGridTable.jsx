import { useCallback, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import {
    ATTENDANCE_STATUS_META,
    ATTENDANCE_STATUS_ORDER
} from "../../utils/attendanceStatus";

const PAGE_STEP = 10;

export default function AttendanceGridTable({
    students = [],
    attendanceByStudent = {},
    onStatusChange,
    onFillRange,
    onRequestSave,
    editable = true,
    loading = false,
    emptyMessage = "No students enrolled in this selection.",
    accent = "blue"
}) {
    const [activeCell, setActiveCell] = useState({ rowIndex: 0, colIndex: 0 });
    const [selectionRange, setSelectionRange] = useState(null); // { anchorRow, endRow }
    const cellRefs = useRef(new Map());

    const effectiveActiveCell =
        students.length === 0
            ? { rowIndex: 0, colIndex: 0 }
            : {
                rowIndex: Math.min(activeCell.rowIndex, students.length - 1),
                colIndex: Math.min(Math.max(activeCell.colIndex, 0), ATTENDANCE_STATUS_ORDER.length - 1)
            };

    const effectiveSelectionRange =
        selectionRange &&
        selectionRange.anchorRow < students.length &&
        selectionRange.endRow < students.length
            ? selectionRange
            : null;

    const focusCell = useCallback((rowIndex, colIndex) => {
        if (students.length === 0) return;
        const clampedRow = Math.max(0, Math.min(rowIndex, students.length - 1));
        const clampedCol = Math.max(0, Math.min(colIndex, ATTENDANCE_STATUS_ORDER.length - 1));
        setActiveCell({ rowIndex: clampedRow, colIndex: clampedCol });
        const key = `${clampedRow}-${clampedCol}`;
        const el = cellRefs.current.get(key);
        if (el) {
            el.focus();
        }
    }, [students.length]);

    const getRangeBounds = (range) => {
        if (!range) return null;
        return {
            start: Math.min(range.anchorRow, range.endRow),
            end: Math.max(range.anchorRow, range.endRow)
        };
    };

    const rangeBounds = getRangeBounds(effectiveSelectionRange);

    const handleRowClick = (event, rowIndex, studentId) => {
        if (event.shiftKey && students.length > 0) {
            const anchor = effectiveSelectionRange?.anchorRow ?? effectiveActiveCell.rowIndex;
            setSelectionRange({ anchorRow: anchor, endRow: rowIndex });
            focusCell(rowIndex, effectiveActiveCell.colIndex);
            return;
        }
        setSelectionRange(null);
        const currentStatus = attendanceByStudent[studentId] || "A";
        const currentCol = Math.max(0, ATTENDANCE_STATUS_ORDER.indexOf(currentStatus));
        focusCell(rowIndex, currentCol);
    };

    const handleCellKeyDown = (event, rowIndex, colIndex, student) => {
        const key = event.key;
        const lower = key.toLowerCase();

        // Preserve browser/system shortcuts (Alt+Left/Right, Ctrl+F, Meta, etc.)
        if (event.altKey || event.metaKey) {
            return;
        }

        // Ctrl+S: save only while grid is active
        if (event.ctrlKey && lower === "s") {
            if (editable && onRequestSave) {
                event.preventDefault();
                onRequestSave();
            }
            return;
        }

        // Ctrl+D: fill down only when a multi-row range is selected
        if (event.ctrlKey && lower === "d") {
            if (editable && rangeBounds && rangeBounds.end > rangeBounds.start) {
                event.preventDefault();
                const anchorStudent = students[effectiveSelectionRange.anchorRow];
                const sourceStatus = attendanceByStudent[anchorStudent?.student_id] || "A";
                const targetIds = students
                    .slice(rangeBounds.start, rangeBounds.end + 1)
                    .map((s) => s.student_id);
                onFillRange?.(targetIds, sourceStatus);
            }
            return;
        }

        // Ctrl+Home / Ctrl+End
        if (event.ctrlKey && key === "Home") {
            event.preventDefault();
            setSelectionRange(null);
            focusCell(0, 0);
            return;
        }
        if (event.ctrlKey && key === "End") {
            event.preventDefault();
            setSelectionRange(null);
            focusCell(students.length - 1, ATTENDANCE_STATUS_ORDER.length - 1);
            return;
        }

        // Do not intercept other Ctrl combinations (Ctrl+F, Ctrl+R, Ctrl+C, etc.)
        if (event.ctrlKey) {
            return;
        }

        // Esc: clear active range selection without discarding form
        if (key === "Escape") {
            if (effectiveSelectionRange) {
                event.preventDefault();
                event.stopPropagation();
                setSelectionRange(null);
            }
            return;
        }

        // Navigation keys
        if (key === "ArrowDown") {
            event.preventDefault();
            const nextRow = Math.min(students.length - 1, rowIndex + 1);
            if (event.shiftKey) {
                const anchor = effectiveSelectionRange?.anchorRow ?? rowIndex;
                setSelectionRange({ anchorRow: anchor, endRow: nextRow });
            } else {
                setSelectionRange(null);
            }
            focusCell(nextRow, colIndex);
            return;
        }

        if (key === "ArrowUp") {
            event.preventDefault();
            const prevRow = Math.max(0, rowIndex - 1);
            if (event.shiftKey) {
                const anchor = effectiveSelectionRange?.anchorRow ?? rowIndex;
                setSelectionRange({ anchorRow: anchor, endRow: prevRow });
            } else {
                setSelectionRange(null);
            }
            focusCell(prevRow, colIndex);
            return;
        }

        if (key === "ArrowRight") {
            event.preventDefault();
            setSelectionRange(null);
            focusCell(rowIndex, Math.min(ATTENDANCE_STATUS_ORDER.length - 1, colIndex + 1));
            return;
        }

        if (key === "ArrowLeft") {
            event.preventDefault();
            setSelectionRange(null);
            focusCell(rowIndex, Math.max(0, colIndex - 1));
            return;
        }

        if (key === "Home") {
            event.preventDefault();
            setSelectionRange(null);
            focusCell(rowIndex, 0);
            return;
        }

        if (key === "End") {
            event.preventDefault();
            setSelectionRange(null);
            focusCell(rowIndex, ATTENDANCE_STATUS_ORDER.length - 1);
            return;
        }

        if (key === "PageUp") {
            event.preventDefault();
            setSelectionRange(null);
            focusCell(Math.max(0, rowIndex - PAGE_STEP), colIndex);
            return;
        }

        if (key === "PageDown") {
            event.preventDefault();
            setSelectionRange(null);
            focusCell(Math.min(students.length - 1, rowIndex + PAGE_STEP), colIndex);
            return;
        }

        // Enter / Shift+Enter: commit current value and move vertically in same column
        if (key === "Enter") {
            event.preventDefault();
            setSelectionRange(null);
            const targetRow = event.shiftKey
                ? Math.max(0, rowIndex - 1)
                : Math.min(students.length - 1, rowIndex + 1);
            focusCell(targetRow, colIndex);
            return;
        }

        if (!editable) return;

        // Status single-letter shortcuts: P, A, L, O (never H per student)
        const upper = key.toUpperCase();
        if (ATTENDANCE_STATUS_ORDER.includes(upper)) {
            event.preventDefault();
            onStatusChange?.(student.student_id, upper);
            const nextCol = ATTENDANCE_STATUS_ORDER.indexOf(upper);
            focusCell(rowIndex, nextCol);
            return;
        }

        // Space: toggle P <-> A only when current status is P or A
        if (key === " ") {
            event.preventDefault();
            const current = attendanceByStudent[student.student_id] || "A";
            if (current === "P") {
                onStatusChange?.(student.student_id, "A");
                focusCell(rowIndex, ATTENDANCE_STATUS_ORDER.indexOf("A"));
            } else if (current === "A") {
                onStatusChange?.(student.student_id, "P");
                focusCell(rowIndex, ATTENDANCE_STATUS_ORDER.indexOf("P"));
            }
            return;
        }

        // Delete: reset selected cell(s) to default A without deleting DB records
        if (key === "Delete") {
            event.preventDefault();
            if (rangeBounds) {
                const targetIds = students
                    .slice(rangeBounds.start, rangeBounds.end + 1)
                    .map((s) => s.student_id);
                onFillRange?.(targetIds, "A");
            } else {
                onStatusChange?.(student.student_id, "A");
                focusCell(rowIndex, ATTENDANCE_STATUS_ORDER.indexOf("A"));
            }
        }
    };

    const hoverRowClass =
        accent === "indigo"
            ? "hover:bg-indigo-50/50 dark:hover:bg-indigo-500/5"
            : "hover:bg-blue-50/50 dark:hover:bg-blue-500/5";

    return (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
            {effectiveSelectionRange && rangeBounds && rangeBounds.end > rangeBounds.start && (
                <div className="px-4 py-2 bg-indigo-50 dark:bg-indigo-500/10 border-b border-indigo-200 dark:border-indigo-500/20 text-xs font-semibold text-indigo-700 dark:text-indigo-300 flex items-center justify-between">
                    <span>
                        {rangeBounds.end - rangeBounds.start + 1} rows selected — press{" "}
                        <kbd className="font-mono font-bold">Ctrl + D</kbd> to fill down{" "}
                        <span className="font-mono font-bold">
                            {attendanceByStudent[students[effectiveSelectionRange.anchorRow]?.student_id] || "A"}
                        </span>
                        , or <kbd className="font-mono font-bold">Esc</kbd> to clear.
                    </span>
                </div>
            )}

            <div className="w-full overflow-x-auto">
                <table
                    data-shortcut-grid="attendance"
                    role="grid"
                    aria-label="Student attendance status grid"
                    className="w-full table-fixed min-w-[540px]"
                >
                    <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50">
                        <tr>
                            <th className="w-[24%] sm:w-[22%] px-4 sm:px-6 py-4 text-left text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
                                Roll No
                            </th>
                            <th className="w-[34%] sm:w-[36%] px-2 sm:px-4 py-4 text-left text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
                                Student Name
                            </th>
                            <th className="w-[42%] sm:w-[42%] px-4 sm:px-6 py-4 text-center text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
                                Attendance Status
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                        {loading ? (
                            <tr>
                                <td colSpan="3" className="px-6 py-12 text-center">
                                    <div className="flex flex-col items-center gap-2 text-slate-500">
                                        <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
                                        <p className="text-sm font-medium tracking-tight">Syncing records...</p>
                                    </div>
                                </td>
                            </tr>
                        ) : students.length === 0 ? (
                            <tr>
                                <td colSpan="3" className="px-6 py-12 text-center text-slate-500 dark:text-slate-400 text-sm">
                                    {emptyMessage}
                                </td>
                            </tr>
                        ) : (
                            students.map((student, rowIndex) => {
                                const currentStatus = attendanceByStudent[student.student_id] || "A";
                                const isInRange =
                                    rangeBounds &&
                                    rowIndex >= rangeBounds.start &&
                                    rowIndex <= rangeBounds.end;

                                return (
                                    <tr
                                        key={student.student_id}
                                        data-row-index={rowIndex}
                                        data-student-id={student.student_id}
                                        onClick={(e) => handleRowClick(e, rowIndex, student.student_id)}
                                        className={`${
                                            isInRange
                                                ? "bg-indigo-50/80 dark:bg-indigo-500/15"
                                                : rowIndex % 2 === 0
                                                    ? "bg-transparent"
                                                    : "bg-slate-50/50 dark:bg-slate-800/20"
                                        } ${hoverRowClass} transition-colors cursor-pointer`}
                                    >
                                        <td className="px-4 sm:px-6 py-3.5">
                                            <div className="text-[11px] sm:text-xs font-mono font-bold text-slate-600 dark:text-slate-400 truncate">
                                                {student.rollnumber}
                                            </div>
                                        </td>

                                        <td className="px-2 sm:px-4 py-3.5">
                                            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                                {student.firstname} {student.lastname}
                                            </div>
                                        </td>

                                        <td
                                            className="px-3 sm:px-6 py-3 text-center"
                                            data-row-index={rowIndex}
                                            data-student-id={student.student_id}
                                            data-column-index={0}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <div
                                                role="radiogroup"
                                                aria-label={`Attendance status for ${student.firstname} ${student.lastname}`}
                                                className="inline-flex items-center gap-1 sm:gap-1.5"
                                            >
                                                {ATTENDANCE_STATUS_ORDER.map((code, colIndex) => {
                                                    const meta = ATTENDANCE_STATUS_META[code];
                                                    const isSelected = currentStatus === code;
                                                    const isActiveGridCell =
                                                        effectiveActiveCell.rowIndex === rowIndex &&
                                                        effectiveActiveCell.colIndex === colIndex;

                                                    return (
                                                        <button
                                                            key={code}
                                                            type="button"
                                                            role="radio"
                                                            aria-checked={isSelected}
                                                            aria-label={`${meta.label} (${code})`}
                                                            disabled={!editable}
                                                            tabIndex={isActiveGridCell ? 0 : -1}
                                                            data-row-index={rowIndex}
                                                            data-student-id={student.student_id}
                                                            data-column-index={colIndex}
                                                            ref={(el) => {
                                                                const cellKey = `${rowIndex}-${colIndex}`;
                                                                if (el) {
                                                                    cellRefs.current.set(cellKey, el);
                                                                } else {
                                                                    cellRefs.current.delete(cellKey);
                                                                }
                                                            }}
                                                            onFocus={() => setActiveCell({ rowIndex, colIndex })}
                                                            onKeyDown={(e) => handleCellKeyDown(e, rowIndex, colIndex, student)}
                                                            onClick={() => {
                                                                if (!editable) return;
                                                                setSelectionRange(null);
                                                                onStatusChange?.(student.student_id, code);
                                                                focusCell(rowIndex, colIndex);
                                                            }}
                                                            className={`px-2 sm:px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/60 disabled:opacity-45 disabled:cursor-not-allowed ${
                                                                isSelected ? meta.activeClass : meta.idleClass
                                                            }`}
                                                        >
                                                            <span className="font-mono font-black">{meta.shortLabel}</span>
                                                            <span className="hidden xl:inline ml-1 font-semibold">
                                                                {meta.label}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
