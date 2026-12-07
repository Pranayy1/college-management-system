import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { WifiOff } from "lucide-react";
import api from "../../utils/api";
import useLayout from "../../hooks/layout/useLayout";
import Sidebar from "./Sidebar";
import AppHeader from "./AppHeader";
import ShortcutHelpModal from "../ui/ShortcutHelpModal";
import { useKeyboardShortcuts } from "../../hooks/useKeyboardShortcuts";
import {
    SHORTCUT_ROLES,
    resolveShortcutContext
} from "../../config/keyboardShortcuts";

const DESKTOP_BREAKPOINT_PX = 1024;

const AppLayout = ({
                       role,
                       title,
                       profileEndpoint,
                       navigation,
                       updateEvent,
                       getProfile,
                       lockContent = false,
                       renderLockedOverlay = null,
                   }) => {
    const location = useLocation();
    const navigate = useNavigate();

    const {
        user,
        theme,
        isOffline,
        isSidebarOpen,
        openSections,
        checking,
        retryError,
        imgBust,
        toggleSidebar,
        closeSidebar,
        toggleSection,
        closeSections,
        toggleTheme,
        handleLogout,
        retryConnection,
    } = useLayout({
        role,
        profileEndpoint,
        updateEvent,
        skipProfileFetch: Boolean(lockContent),
    });

    const isShortcutRole = SHORTCUT_ROLES.includes(role);
    const mainRef = useRef(null);

    const [isDesktopWeb, setIsDesktopWeb] = useState(() => {
        if (typeof window === "undefined") return false;
        return window.innerWidth >= DESKTOP_BREAKPOINT_PX && !Capacitor.isNativePlatform();
    });
    const [showShortcutHelp, setShowShortcutHelp] = useState(false);
    const [dataEntryState, setDataEntryState] = useState({ active: false, path: "" });
    const [hasGrid, setHasGrid] = useState(false);
    const [pageActionsState, setPageActionsState] = useState({ path: "", handlers: {} });

    useEffect(() => {
        if (!isShortcutRole) return undefined;
        const updateDesktop = () => {
            const desktop =
                window.innerWidth >= DESKTOP_BREAKPOINT_PX && !Capacitor.isNativePlatform();
            setIsDesktopWeb(desktop);
            if (!desktop) {
                setShowShortcutHelp(false);
            }
        };
        window.addEventListener("resize", updateDesktop);
        return () => window.removeEventListener("resize", updateDesktop);
    }, [isShortcutRole]);

    useEffect(() => {
        if (!isShortcutRole || !mainRef.current) return undefined;

        const updateGridPresence = () => {
            const found = Boolean(mainRef.current?.querySelector("[data-shortcut-grid]"));
            setHasGrid((prev) => (prev === found ? prev : found));
        };

        const frameId = window.requestAnimationFrame(updateGridPresence);
        const observer = new MutationObserver(updateGridPresence);
        observer.observe(mainRef.current, { childList: true, subtree: true });

        return () => {
            window.cancelAnimationFrame(frameId);
            observer.disconnect();
        };
    }, [isShortcutRole, location.pathname]);

    const shortcutContext = useMemo(
        () => resolveShortcutContext(location.pathname),
        [location.pathname]
    );

    const dataEntryMode = Boolean(
        isShortcutRole &&
        isDesktopWeb &&
        hasGrid &&
        dataEntryState.active &&
        dataEntryState.path === location.pathname
    );

    const registerShortcutActions = useCallback((handlers) => {
        setPageActionsState({
            path: location.pathname,
            handlers: handlers || {}
        });
    }, [location.pathname]);

    const focusActiveGrid = useCallback(() => {
        const grid = mainRef.current?.querySelector("[data-shortcut-grid]");
        if (!grid) return false;
        const target =
            grid.querySelector('[tabindex="0"]:not([disabled])') ||
            grid.querySelector('button:not([disabled]), input:not([disabled]), select:not([disabled])');
        if (target && typeof target.focus === "function") {
            target.focus();
            return true;
        }
        return false;
    }, []);

    const shortcutActions = useMemo(() => {
        if (!isShortcutRole || !isDesktopWeb) return {};

        const pageHandlers =
            pageActionsState.path === location.pathname ? pageActionsState.handlers : {};

        const baseActions = {
            "open-shortcut-help": () => {
                setShowShortcutHelp((prev) => !prev);
            },
            "toggle-data-entry-mode": () => {
                if (!hasGrid) return;
                const nextActive = !dataEntryMode;
                setDataEntryState({ active: nextActive, path: location.pathname });
                if (nextActive) {
                    focusActiveGrid();
                } else if (document.activeElement instanceof HTMLElement) {
                    document.activeElement.blur();
                }
            },
            "cancel-edit-or-close": () => {
                if (showShortcutHelp) {
                    setShowShortcutHelp(false);
                    return;
                }
                if (dataEntryMode) {
                    setDataEntryState({ active: false, path: location.pathname });
                    if (document.activeElement instanceof HTMLElement) {
                        document.activeElement.blur();
                    }
                }
            },
            "open-fee-management": () => {
                navigate(role === "admin" ? "/admin/fees-report" : "/faculty/fees-report");
            },
        };

        if (role === "admin") {
            baseActions["open-payment-verification"] = () => {
                navigate("/admin/payment-verification");
            };
        }

        return {
            ...baseActions,
            ...pageHandlers
        };
    }, [
        isShortcutRole,
        isDesktopWeb,
        pageActionsState,
        location.pathname,
        hasGrid,
        dataEntryMode,
        focusActiveGrid,
        showShortcutHelp,
        navigate,
        role
    ]);

    useKeyboardShortcuts({
        role: isShortcutRole ? role : null,
        context: shortcutContext,
        actions: shortcutActions,
        enabled: isShortcutRole && isDesktopWeb && !isOffline,
        hasGrid
    });

    const outletContext = useMemo(() => {
        if (!isShortcutRole) return undefined;
        return {
            dataEntryMode,
            setDataEntryMode: (active) =>
                setDataEntryState({ active: Boolean(active), path: location.pathname }),
            registerShortcutActions,
            shortcutContext
        };
    }, [isShortcutRole, dataEntryMode, location.pathname, registerShortcutActions, shortcutContext]);

    const BASE_URL = api.defaults.baseURL;

    const profile = getProfile({
        user,
        baseUrl: BASE_URL,
        imgBust,
    });

    return (
        <>
            {isOffline &&
                createPortal(
                    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-md px-4 transition-all">
                        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-2xl text-center max-w-sm w-full animate-in zoom-in-95 duration-300">
                            <div className="w-16 h-16 bg-red-50 dark:bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
                                <WifiOff className="w-8 h-8" />
                            </div>

                            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                                Connection Lost
                            </h2>

                            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                                We cannot reach the academic server. Please
                                verify your network connection to resume.
                            </p>

                            {retryError && (
                                <p className="text-xs font-semibold text-red-500 mt-3">
                                    {retryError}
                                </p>
                            )}

                            <button
                                type="button"
                                disabled={checking}
                                onClick={retryConnection}
                                className="mt-8 w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-lg shadow-blue-500/30 active:scale-95 disabled:opacity-50"
                            >
                                {checking
                                    ? "Verifying Connection..."
                                    : "Retry Connection"}
                            </button>
                        </div>
                    </div>,
                    document.body
                )}

            <div className="h-[100dvh] flex bg-slate-50 dark:bg-slate-950 overflow-hidden text-slate-900 dark:text-slate-100 transition-colors duration-300 font-sans">
                <Sidebar
                    isOpen={isSidebarOpen}
                    profile={profile}
                    navigation={navigation}
                    openSections={openSections}
                    toggleSection={toggleSection}
                    closeSidebar={closeSidebar}
                    closeSections={closeSections}
                />

                <div
                    className={`flex-1 min-w-0 flex flex-col transition-all duration-300 ease-in-out ${
                        isSidebarOpen
                            ? "lg:ml-[280px]"
                            : "ml-0"
                    }`}
                >
                    <AppHeader
                        title={title}
                        theme={theme}
                        toggleSidebar={toggleSidebar}
                        toggleTheme={toggleTheme}
                        handleLogout={handleLogout}
                        onOpenShortcutHelp={
                            isShortcutRole && isDesktopWeb
                                ? () => setShowShortcutHelp(true)
                                : null
                        }
                        dataEntryMode={dataEntryMode}
                    />

                    <main
                        ref={mainRef}
                        className="flex-1 overflow-x-hidden overflow-y-auto bg-slate-50 dark:bg-slate-950 relative scroll-smooth"
                    >
                        {lockContent ? (
                            <div
                                className="flex h-full min-h-[320px] items-center justify-center p-6 text-center text-sm font-medium text-slate-400 select-none"
                                aria-hidden="true"
                            >
                                Student Portal is locked until your password is updated.
                            </div>
                        ) : (
                            <Outlet context={outletContext} />
                        )}
                    </main>
                </div>
            </div>

            {lockContent &&
                typeof renderLockedOverlay === "function" &&
                renderLockedOverlay({ handleLogout, refreshUser: () => {} })}

            {isShortcutRole && (
                <ShortcutHelpModal
                    open={showShortcutHelp && isDesktopWeb}
                    onClose={() => setShowShortcutHelp(false)}
                    role={role}
                    context={shortcutContext}
                    hasGrid={hasGrid}
                />
            )}
        </>
    );
};

export default AppLayout;
