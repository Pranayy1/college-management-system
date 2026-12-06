import { useEffect, useRef } from "react";
import {
    KEYBOARD_SHORTCUTS,
    SHORTCUT_ROLES,
    isShortcutImplementedForContext
} from "../config/keyboardShortcuts";

const RESERVED_BROWSER_KEYS = [
    { key: "f", ctrl: true },
    { key: "r", ctrl: true },
    { key: "t", ctrl: true },
    { key: "w", ctrl: true },
    { key: "l", ctrl: true },
    { key: "ArrowLeft", alt: true },
    { key: "ArrowRight", alt: true }
];

function isEditableElement(target) {
    if (!target || !(target instanceof HTMLElement)) return false;
    const tag = target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
        return true;
    }
    if (target.isContentEditable) {
        return true;
    }
    if (target.getAttribute("role") === "searchbox") {
        return true;
    }
    return false;
}

function isReservedBrowserShortcut(event) {
    const lowerKey = String(event.key || "").toLowerCase();
    return RESERVED_BROWSER_KEYS.some((combo) => {
        const keyMatches =
            combo.key.length === 1 ? lowerKey === combo.key : event.key === combo.key;
        if (!keyMatches) return false;
        return (
            Boolean(combo.ctrl) === event.ctrlKey &&
            Boolean(combo.alt) === event.altKey &&
            !event.metaKey
        );
    });
}

function matchesShortcutEntry(event, entry) {
    const mods = entry.modifiers || {};
    if (Boolean(mods.ctrl) !== event.ctrlKey) return false;
    if (Boolean(mods.alt) !== event.altKey) return false;
    if (Boolean(mods.shift) !== event.shiftKey) return false;
    if (event.metaKey) return false;

    const targetKey = String(entry.key || "");
    if (targetKey.length === 1) {
        return String(event.key || "").toLowerCase() === targetKey.toLowerCase();
    }
    return event.key === targetKey;
}

export function useKeyboardShortcuts({
    role,
    registry = KEYBOARD_SHORTCUTS,
    context = "global",
    actions = {},
    enabled = true,
    hasGrid = false
}) {
    const stateRef = useRef({
        role,
        registry,
        context,
        actions,
        enabled,
        hasGrid
    });

    useEffect(() => {
        stateRef.current = {
            role,
            registry,
            context,
            actions,
            enabled,
            hasGrid
        };
    }, [role, registry, context, actions, enabled, hasGrid]);

    useEffect(() => {
        if (!enabled || !SHORTCUT_ROLES.includes(role)) {
            return undefined;
        }

        const handleKeyDown = (event) => {
            if (event.defaultPrevented) return;
            if (isReservedBrowserShortcut(event)) return;

            const current = stateRef.current;
            if (!current.enabled || !SHORTCUT_ROLES.includes(current.role)) {
                return;
            }

            const inEditable = isEditableElement(event.target);

            for (const entry of current.registry) {
                if (entry.helpOnly) continue;
                if (!entry.roles?.includes(current.role)) continue;

                const matchesContext =
                    entry.contexts?.includes("global") ||
                    entry.contexts?.includes(current.context);
                if (!matchesContext) continue;

                if (entry.requiresGrid && !current.hasGrid) continue;
                if (!isShortcutImplementedForContext(entry, current.context)) continue;
                if (inEditable && !entry.allowInInput) continue;
                if (!matchesShortcutEntry(event, entry)) continue;

                const handler = current.actions?.[entry.id];
                if (typeof handler !== "function") continue;

                if (event.repeat && !entry.allowRepeat) {
                    return;
                }

                event.preventDefault();
                handler(event, entry);
                return;
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [enabled, role]);
}
