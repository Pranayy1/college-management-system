export const SHORTCUT_ROLES = ["admin", "faculty"];

export const KEYBOARD_SHORTCUTS = [
    {
        id: "open-shortcut-help",
        action: "Open Shortcut Help",
        keys: "F1",
        key: "F1",
        modifiers: {},
        module: "Global",
        description: "Opens the Keyboard Shortcuts panel on desktop web screens.",
        roles: ["admin", "faculty"],
        contexts: ["global"],
        allowInInput: true,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "toggle-data-entry-mode",
        action: "Toggle Data-entry Mode",
        keys: "F2",
        key: "F2",
        modifiers: {},
        module: "Global",
        description: "Focuses the active data-entry grid for keyboard-first navigation.",
        roles: ["admin", "faculty"],
        contexts: ["global"],
        allowInInput: false,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "cancel-edit-or-close",
        action: "Cancel current edit / close dialog",
        keys: "Esc",
        key: "Escape",
        modifiers: {},
        module: "Global",
        description: "Clears active grid selection or closes the open dialog/panel.",
        roles: ["admin", "faculty"],
        contexts: ["global"],
        allowInInput: true,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "open-fee-management",
        action: "Open Fee Management",
        keys: "Alt + F",
        key: "f",
        modifiers: { alt: true },
        module: "Fee & Payments",
        description: "Opens the Fees Report view.",
        roles: ["admin", "faculty"],
        contexts: ["global"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "open-payment-verification",
        action: "Open Payment Verification",
        keys: "Alt + P",
        key: "p",
        modifiers: { alt: true },
        module: "Fee & Payments",
        description: "Opens Admin UPI Payment Verification.",
        roles: ["admin"],
        contexts: ["global"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "save-active-editor",
        action: "Save current data-entry form/grid",
        keys: "Ctrl + S",
        key: "s",
        modifiers: { ctrl: true },
        module: "Global",
        description: "Opens save confirmation when an eligible data-entry editor is active.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks", "students", "faculties"],
        implementedContexts: ["attendance", "marks", "students", "faculties"],
        allowInInput: true,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "submit-active-form",
        action: "Submit the active form",
        keys: "Ctrl + Enter",
        key: "Enter",
        modifiers: { ctrl: true },
        module: "Global",
        description: "Validates and submits the active marks grid or student/faculty form.",
        roles: ["admin", "faculty"],
        contexts: ["marks", "students", "faculties"],
        allowInInput: true,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "attendance-mark-present",
        action: "Mark selected student Present",
        keys: "P",
        key: "p",
        modifiers: {},
        module: "Attendance",
        description: "Marks the focused student row Present while the attendance grid is active.",
        roles: ["admin", "faculty"],
        contexts: ["attendance"],
        allowInInput: false,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "attendance-mark-absent",
        action: "Mark selected student Absent",
        keys: "A",
        key: "a",
        modifiers: {},
        module: "Attendance",
        description: "Marks the focused student row Absent while the attendance grid is active.",
        roles: ["admin", "faculty"],
        contexts: ["attendance"],
        allowInInput: false,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "attendance-mark-late",
        action: "Mark selected student Late",
        keys: "L",
        key: "l",
        modifiers: {},
        module: "Attendance",
        description: "Marks the focused student row Late while the attendance grid is active.",
        roles: ["admin", "faculty"],
        contexts: ["attendance"],
        allowInInput: false,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "attendance-mark-on-duty",
        action: "Mark selected student On Duty",
        keys: "O",
        key: "o",
        modifiers: {},
        module: "Attendance",
        description: "Marks the focused student row On Duty while the attendance grid is active.",
        roles: ["admin", "faculty"],
        contexts: ["attendance"],
        allowInInput: false,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "attendance-toggle-pa",
        action: "Toggle Present / Absent",
        keys: "Space",
        key: " ",
        modifiers: {},
        module: "Attendance",
        description: "Toggles Present and Absent when the student status is currently P or A.",
        roles: ["admin", "faculty"],
        contexts: ["attendance"],
        allowInInput: false,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-move-up",
        action: "Move one row up",
        keys: "↑",
        key: "ArrowUp",
        modifiers: {},
        module: "Grid Navigation",
        description: "Moves focus to the previous student row in the active grid.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-move-down",
        action: "Move one row down",
        keys: "↓",
        key: "ArrowDown",
        modifiers: {},
        module: "Grid Navigation",
        description: "Moves focus to the next student row in the active grid.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-move-left",
        action: "Move one editable column left",
        keys: "←",
        key: "ArrowLeft",
        modifiers: {},
        module: "Grid Navigation",
        description: "Moves focus left across editable options/columns in the active grid.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-move-right",
        action: "Move one editable column right",
        keys: "→",
        key: "ArrowRight",
        modifiers: {},
        module: "Grid Navigation",
        description: "Moves focus right across editable options/columns in the active grid.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-commit-next",
        action: "Commit current cell and move to next row",
        keys: "Enter",
        key: "Enter",
        modifiers: {},
        module: "Grid Navigation",
        description: "Keeps/validates the current value and moves down to the next student in the same column.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-commit-prev",
        action: "Commit current cell and move to previous row",
        keys: "Shift + Enter",
        key: "Enter",
        modifiers: { shift: true },
        module: "Grid Navigation",
        description: "Keeps/validates the current value and moves up to the previous student in the same column.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-row-start",
        action: "Move to first editable cell in row",
        keys: "Home",
        key: "Home",
        modifiers: {},
        module: "Grid Navigation",
        description: "Jumps to the first editable option/column in the current row.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-row-end",
        action: "Move to last editable cell in row",
        keys: "End",
        key: "End",
        modifiers: {},
        module: "Grid Navigation",
        description: "Jumps to the last editable option/column in the current row.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-first-cell",
        action: "Move to first cell in grid",
        keys: "Ctrl + Home",
        key: "Home",
        modifiers: { ctrl: true },
        module: "Grid Navigation",
        description: "Jumps to the top-left editable cell in the grid.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-last-cell",
        action: "Move to last cell in grid",
        keys: "Ctrl + End",
        key: "End",
        modifiers: { ctrl: true },
        module: "Grid Navigation",
        description: "Jumps to the bottom-right editable cell in the grid.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-page-up",
        action: "Move up by one grid page",
        keys: "Page Up",
        key: "PageUp",
        modifiers: {},
        module: "Grid Navigation",
        description: "Moves focus up by 10 rows in the active grid.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-page-down",
        action: "Move down by one grid page",
        keys: "Page Down",
        key: "PageDown",
        modifiers: {},
        module: "Grid Navigation",
        description: "Moves focus down by 10 rows in the active grid.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-clear-cell",
        action: "Clear selected editable cell",
        keys: "Delete",
        key: "Delete",
        modifiers: {},
        module: "Grid Navigation",
        description: "Resets the selected cell value without deleting database records.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-fill-down",
        action: "Fill selected value down",
        keys: "Ctrl + D",
        key: "d",
        modifiers: { ctrl: true },
        module: "Grid Navigation",
        description: "Copies the anchor row value across the Shift-selected row range.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks"],
        implementedContexts: ["attendance", "marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-copy-cells",
        action: "Copy selected grid cells",
        keys: "Ctrl + C",
        key: "c",
        modifiers: { ctrl: true },
        module: "Import & Export",
        description: "Copies the Shift-selected marks range in spreadsheet-compatible format.",
        roles: ["admin", "faculty"],
        contexts: ["marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-paste-cells",
        action: "Paste tabular data into grid",
        keys: "Ctrl + V",
        key: "v",
        modifiers: { ctrl: true },
        module: "Import & Export",
        description: "Pastes and validates spreadsheet rows/columns into the marks grid.",
        roles: ["admin", "faculty"],
        contexts: ["marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true
    },
    {
        id: "grid-tab-next",
        action: "Move to next editable cell / control",
        keys: "Tab",
        key: "Tab",
        modifiers: {},
        module: "Grid Navigation",
        description: "Follows standard accessible focus order across cells and form controls.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks", "students", "faculties"],
        allowInInput: true,
        requiresGrid: false,
        implemented: true,
        helpOnly: true
    },
    {
        id: "grid-tab-prev",
        action: "Move to previous editable cell / control",
        keys: "Shift + Tab",
        key: "Tab",
        modifiers: { shift: true },
        module: "Grid Navigation",
        description: "Moves focus backward in accessible tab order.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks", "students", "faculties"],
        allowInInput: true,
        requiresGrid: false,
        implemented: true,
        helpOnly: true
    },
    {
        id: "marks-enter-digits",
        action: "Enter numeric marks",
        keys: "0–9",
        key: "",
        modifiers: {},
        module: "Marks Entry",
        description: "Types numeric digits into the selected marks input cell.",
        roles: ["admin", "faculty"],
        contexts: ["marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true,
        helpOnly: true
    },
    {
        id: "marks-backspace-digit",
        action: "Delete previous digit in marks cell",
        keys: "Backspace",
        key: "Backspace",
        modifiers: {},
        module: "Marks Entry",
        description: "Removes the last typed digit while editing a marks cell.",
        roles: ["admin", "faculty"],
        contexts: ["marks"],
        allowInInput: true,
        requiresGrid: true,
        implemented: true,
        helpOnly: true
    },
    {
        id: "student-add",
        action: "Add a new student",
        keys: "Alt + N",
        key: "n",
        modifiers: { alt: true },
        module: "Student Management",
        description: "Opens the Add Student form.",
        roles: ["admin"],
        contexts: ["students"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "student-edit",
        action: "Edit the selected student",
        keys: "Alt + E",
        key: "e",
        modifiers: { alt: true },
        module: "Student Management",
        description: "Opens the Edit Student form for the selected record.",
        roles: ["admin"],
        contexts: ["students"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "student-delete",
        action: "Delete the selected student",
        keys: "Alt + D",
        key: "d",
        modifiers: { alt: true },
        module: "Student Management",
        description: "Opens deletion confirmation for the selected student.",
        roles: ["admin"],
        contexts: ["students"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "faculty-add",
        action: "Add a new faculty record",
        keys: "Alt + N",
        key: "n",
        modifiers: { alt: true },
        module: "Faculty Management",
        description: "Opens the Add Faculty form.",
        roles: ["admin"],
        contexts: ["faculties"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "faculty-edit",
        action: "Edit the selected faculty record",
        keys: "Alt + E",
        key: "e",
        modifiers: { alt: true },
        module: "Faculty Management",
        description: "Opens the Edit Faculty form for the selected record.",
        roles: ["admin"],
        contexts: ["faculties"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "faculty-delete",
        action: "Delete the selected faculty record",
        keys: "Alt + D",
        key: "d",
        modifiers: { alt: true },
        module: "Faculty Management",
        description: "Opens deletion confirmation for the selected faculty record.",
        roles: ["admin"],
        contexts: ["faculties"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "payment-open-review",
        action: "Open selected payment record",
        keys: "Enter",
        key: "Enter",
        modifiers: {},
        module: "Fee & Payments",
        description: "Opens the selected payment request for review.",
        roles: ["admin"],
        contexts: ["payment-verification"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "payment-approve",
        action: "Approve the selected payment",
        keys: "V",
        key: "v",
        modifiers: {},
        module: "Fee & Payments",
        description: "Starts verification approval confirmation for the active pending review.",
        roles: ["admin"],
        contexts: ["payment-verification"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "payment-reject",
        action: "Reject the selected payment",
        keys: "R",
        key: "r",
        modifiers: {},
        module: "Fee & Payments",
        description: "Opens rejection-reason flow for the active pending review.",
        roles: ["admin"],
        contexts: ["payment-verification"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    },
    {
        id: "open-import-data",
        action: "Open Import Data",
        keys: "Alt + I",
        key: "i",
        modifiers: { alt: true },
        module: "Import & Export",
        description: "Opens the Excel import dialog where supported.",
        roles: ["admin", "faculty"],
        contexts: ["attendance", "marks", "students", "faculties"],
        allowInInput: false,
        requiresGrid: false,
        implemented: true
    }
];

export function resolveShortcutContext(pathname = "") {
    if (pathname.includes("/take-attendance") || pathname.includes("/edit-attendance")) {
        return "attendance";
    }
    if (pathname.includes("/enter-marks") || pathname.includes("/edit-marks")) {
        return "marks";
    }
    if (pathname.includes("/students")) {
        return "students";
    }
    if (pathname.includes("/faculties")) {
        return "faculties";
    }
    if (pathname.includes("/payment-verification")) {
        return "payment-verification";
    }
    if (pathname.includes("/fees-report") || pathname.includes("/assign-fees")) {
        return "fees";
    }
    return "global";
}

export function isShortcutImplementedForContext(entry, context) {
    if (!entry?.implemented) return false;
    if (Array.isArray(entry.implementedContexts)) {
        return entry.implementedContexts.includes(context);
    }
    return true;
}

export function getAvailableShortcuts({
    role,
    context = "global",
    hasGrid = false,
    scope = "page",
    registry = KEYBOARD_SHORTCUTS
}) {
    if (!SHORTCUT_ROLES.includes(role)) {
        return [];
    }

    return registry
        .filter((entry) => {
            if (!entry.roles?.includes(role)) return false;
            if (scope === "all") {
                return Boolean(entry.implemented);
            }
            const matchesContext =
                entry.contexts?.includes("global") || entry.contexts?.includes(context);
            if (!matchesContext) return false;
            if (entry.requiresGrid && !hasGrid) return false;
            if (!isShortcutImplementedForContext(entry, context)) return false;
            return true;
        })
        .slice()
        .sort((a, b) => a.action.localeCompare(b.action, undefined, { sensitivity: "base" }));
}
