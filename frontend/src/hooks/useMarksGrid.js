import { useCallback, useMemo, useRef, useState } from "react";
import { sanitizeMarkValue } from "../utils/marksGrid";

const PAGE_STEP = 10;

export function useMarksGrid({
    students = [],
    marks = {},
    setMarks,
    hasPractical = false,
    maxTheory = 100,
    maxPractical = 0,
    onRequestSave,
    onValidationError
}) {
    const inputRefs = useRef(new Map());
    const cellOriginalRef = useRef(null);
    const [selectionRange, setSelectionRange] = useState(null); // { anchorRow, endRow, colIndex }

    const maxCol = hasPractical ? 1 : 0;

    const effectiveSelectionRange = useMemo(() => (
        selectionRange &&
        selectionRange.anchorRow < students.length &&
        selectionRange.endRow < students.length &&
        selectionRange.colIndex <= maxCol
            ? selectionRange
            : null
    ), [selectionRange, students.length, maxCol]);

    const selectionBounds = useMemo(() => (
        effectiveSelectionRange
            ? {
                start: Math.min(effectiveSelectionRange.anchorRow, effectiveSelectionRange.endRow),
                end: Math.max(effectiveSelectionRange.anchorRow, effectiveSelectionRange.endRow),
                colIndex: effectiveSelectionRange.colIndex
            }
            : null
    ), [effectiveSelectionRange]);

    const getFieldForCol = useCallback(
        (colIndex) => (colIndex === 1 && hasPractical ? "practical" : "theory"),
        [hasPractical]
    );

    const getMaxForCol = useCallback(
        (colIndex) => (colIndex === 1 && hasPractical ? Number(maxPractical ?? 0) : Number(maxTheory ?? 100)),
        [hasPractical, maxPractical, maxTheory]
    );

    const registerInputRef = useCallback((rowIndex, colIndex) => (el) => {
        const key = `${rowIndex}-${colIndex}`;
        if (el) {
            inputRefs.current.set(key, el);
        } else {
            inputRefs.current.delete(key);
        }
    }, []);

    const focusCell = useCallback(
        (rowIndex, colIndex) => {
            if (students.length === 0) return;
            const clampedRow = Math.max(0, Math.min(rowIndex, students.length - 1));
            const clampedCol = Math.max(0, Math.min(colIndex, maxCol));
            const el = inputRefs.current.get(`${clampedRow}-${clampedCol}`);
            if (el) {
                el.focus();
                if (typeof el.select === "function") {
                    el.select();
                }
            }
        },
        [students.length, maxCol]
    );

    const handleCellFocus = useCallback((event, rowIndex, colIndex, currentValue) => {
        cellOriginalRef.current = {
            rowIndex,
            colIndex,
            value: currentValue ?? ""
        };
        if (typeof event.target.select === "function") {
            event.target.select();
        }
    }, []);

    const validateSingleCell = useCallback(
        (rowIndex, colIndex) => {
            const student = students[rowIndex];
            if (!student) return true;
            const field = getFieldForCol(colIndex);
            const raw = marks[student.rollnumber]?.[field];
            if (raw === "" || raw === null || raw === undefined) return true;
            const num = Number(raw);
            const max = getMaxForCol(colIndex);
            if (!Number.isFinite(num) || num < 0) {
                onValidationError?.(`${field === "theory" ? "Theory" : "Practical"} marks cannot be negative.`);
                return false;
            }
            if (num > max) {
                onValidationError?.(
                    `${field === "theory" ? "Theory" : "Practical"} marks cannot exceed ${max}.`
                );
                return false;
            }
            return true;
        },
        [students, marks, getFieldForCol, getMaxForCol, onValidationError]
    );

    const handleCellKeyDown = useCallback(
        (event, rowIndex, colIndex, student) => {
            const key = event.key;
            const lower = key.toLowerCase();

            // Never intercept Alt/Meta browser shortcuts or Ctrl+F/Ctrl+R/Ctrl+A
            if (event.altKey || event.metaKey) return;

            if (event.ctrlKey && (lower === "s" || key === "Enter")) {
                event.preventDefault();
                onRequestSave?.();
                return;
            }

            // Ctrl+D: fill down across multi-row selection range
            if (event.ctrlKey && lower === "d") {
                if (selectionBounds && selectionBounds.end > selectionBounds.start) {
                    event.preventDefault();
                    const field = getFieldForCol(selectionBounds.colIndex);
                    const max = getMaxForCol(selectionBounds.colIndex);
                    const anchorStudent = students[effectiveSelectionRange.anchorRow];
                    const sourceValue = marks[anchorStudent?.rollnumber]?.[field] ?? "";

                    if (sourceValue !== "" && (Number(sourceValue) < 0 || Number(sourceValue) > max)) {
                        onValidationError?.(`Cannot fill down invalid value (${sourceValue}); max is ${max}.`);
                        return;
                    }

                    setMarks((prev) => {
                        const next = { ...prev };
                        for (let r = selectionBounds.start; r <= selectionBounds.end; r++) {
                            const targetRoll = students[r]?.rollnumber;
                            if (targetRoll !== undefined) {
                                next[targetRoll] = {
                                    ...next[targetRoll],
                                    [field]: sourceValue
                                };
                            }
                        }
                        return next;
                    });
                }
                return;
            }

            // Ctrl+C: copy multi-row selection in TSV format; single-cell copy uses browser default
            if (event.ctrlKey && lower === "c") {
                if (selectionBounds && selectionBounds.end > selectionBounds.start && navigator.clipboard?.writeText) {
                    event.preventDefault();
                    const field = getFieldForCol(selectionBounds.colIndex);
                    const lines = [];
                    for (let r = selectionBounds.start; r <= selectionBounds.end; r++) {
                        const roll = students[r]?.rollnumber;
                        const val = marks[roll]?.[field];
                        lines.push(val === "" || val === undefined || val === null ? "" : String(val));
                    }
                    navigator.clipboard.writeText(lines.join("\n")).catch(() => {});
                }
                return;
            }

            if (event.ctrlKey && key === "Home") {
                event.preventDefault();
                setSelectionRange(null);
                focusCell(0, 0);
                return;
            }

            if (event.ctrlKey && key === "End") {
                event.preventDefault();
                setSelectionRange(null);
                focusCell(students.length - 1, maxCol);
                return;
            }

            if (event.ctrlKey) return;

            if (key === "Escape") {
                if (effectiveSelectionRange) {
                    event.preventDefault();
                    event.stopPropagation();
                    setSelectionRange(null);
                    return;
                }
                const orig = cellOriginalRef.current;
                if (orig && orig.rowIndex === rowIndex && orig.colIndex === colIndex) {
                    const field = getFieldForCol(colIndex);
                    const current = marks[student.rollnumber]?.[field] ?? "";
                    if (String(current) !== String(orig.value)) {
                        event.preventDefault();
                        event.stopPropagation();
                        setMarks((prev) => ({
                            ...prev,
                            [student.rollnumber]: {
                                ...prev[student.rollnumber],
                                [field]: orig.value
                            }
                        }));
                    }
                }
                return;
            }

            if (key === "ArrowDown") {
                event.preventDefault();
                const nextRow = Math.min(students.length - 1, rowIndex + 1);
                if (event.shiftKey) {
                    const anchor = effectiveSelectionRange?.anchorRow ?? rowIndex;
                    setSelectionRange({ anchorRow: anchor, endRow: nextRow, colIndex });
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
                    setSelectionRange({ anchorRow: anchor, endRow: prevRow, colIndex });
                } else {
                    setSelectionRange(null);
                }
                focusCell(prevRow, colIndex);
                return;
            }

            if (key === "ArrowRight" && hasPractical) {
                event.preventDefault();
                setSelectionRange(null);
                focusCell(rowIndex, Math.min(maxCol, colIndex + 1));
                return;
            }

            if (key === "ArrowLeft" && hasPractical) {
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
                focusCell(rowIndex, maxCol);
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

            if (key === "Enter") {
                event.preventDefault();
                setSelectionRange(null);
                if (!validateSingleCell(rowIndex, colIndex)) {
                    return;
                }
                const targetRow = event.shiftKey
                    ? Math.max(0, rowIndex - 1)
                    : Math.min(students.length - 1, rowIndex + 1);
                focusCell(targetRow, colIndex);
                return;
            }

            if (key === "Delete") {
                event.preventDefault();
                if (selectionBounds) {
                    const field = getFieldForCol(selectionBounds.colIndex);
                    setMarks((prev) => {
                        const next = { ...prev };
                        for (let r = selectionBounds.start; r <= selectionBounds.end; r++) {
                            const targetRoll = students[r]?.rollnumber;
                            if (targetRoll !== undefined) {
                                next[targetRoll] = { ...next[targetRoll], [field]: "" };
                            }
                        }
                        return next;
                    });
                } else {
                    const field = getFieldForCol(colIndex);
                    setMarks((prev) => ({
                        ...prev,
                        [student.rollnumber]: { ...prev[student.rollnumber], [field]: "" }
                    }));
                }
                return;
            }

            // Allow Backspace, Tab, digits 0-9; block invalid symbols like e/E/+/-/.
            if (key === "Backspace" || key === "Tab") return;
            if (/^\d$/.test(key)) return;
            if (key.length === 1) {
                event.preventDefault();
            }
        },
        [
            onRequestSave,
            selectionBounds,
            getFieldForCol,
            getMaxForCol,
            students,
            effectiveSelectionRange,
            marks,
            onValidationError,
            setMarks,
            focusCell,
            maxCol,
            hasPractical,
            validateSingleCell
        ]
    );

    const handleCellPaste = useCallback(
        (event, startRow, startCol) => {
            const text = event.clipboardData?.getData("text") || "";
            if (!text.includes("\t") && !text.includes("\n") && !text.includes("\r")) {
                return; // Normal single-cell paste
            }

            event.preventDefault();
            const rawRows = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
            if (rawRows.length > 1 && rawRows[rawRows.length - 1] === "") {
                rawRows.pop();
            }

            const updates = [];
            for (let rOffset = 0; rOffset < rawRows.length; rOffset++) {
                const targetRow = startRow + rOffset;
                if (targetRow >= students.length) break;

                const cols = rawRows[rOffset].split("\t");
                for (let cOffset = 0; cOffset < cols.length; cOffset++) {
                    const targetCol = startCol + cOffset;
                    if (targetCol > maxCol) break;

                    const cellStr = cols[cOffset].trim();
                    const field = getFieldForCol(targetCol);
                    const max = getMaxForCol(targetCol);

                    if (cellStr === "") {
                        updates.push({ roll: students[targetRow].rollnumber, field, value: "" });
                        continue;
                    }

                    if (!/^\d+$/.test(cellStr)) {
                        onValidationError?.(
                            `Invalid pasted mark "${cellStr}" at row ${rOffset + 1}. Only non-negative whole numbers are allowed.`
                        );
                        return;
                    }

                    const sanitized = sanitizeMarkValue(cellStr);
                    if (Number(sanitized) > max) {
                        onValidationError?.(
                            `Pasted mark ${sanitized} at row ${rOffset + 1} exceeds maximum (${max}).`
                        );
                        return;
                    }

                    updates.push({ roll: students[targetRow].rollnumber, field, value: sanitized });
                }
            }

            setMarks((prev) => {
                const next = { ...prev };
                updates.forEach(({ roll, field, value }) => {
                    next[roll] = { ...next[roll], [field]: value };
                });
                return next;
            });
        },
        [students, maxCol, getFieldForCol, getMaxForCol, onValidationError, setMarks]
    );

    const isCellInSelection = useCallback(
        (rowIndex, colIndex) =>
            Boolean(
                selectionBounds &&
                    selectionBounds.colIndex === colIndex &&
                    rowIndex >= selectionBounds.start &&
                    rowIndex <= selectionBounds.end
            ),
        [selectionBounds]
    );

    return {
        registerInputRef,
        handleCellFocus,
        handleCellKeyDown,
        handleCellPaste,
        selectionBounds,
        isCellInSelection
    };
}
