import axios from "axios";
import { Capacitor } from "@capacitor/core";

// Browser builds use same-origin routing.
// Electron and Android need an absolute backend URL.
const isElectron =
    typeof window !== "undefined" &&
    window.location.protocol === "file:";

const isNative = Capacitor.isNativePlatform();
const configuredBackend = import.meta.env.VITE_BACKEND?.trim();

const isLocalBackend =
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/i.test(
        configuredBackend || ""
    );

// Never use localhost in a production build.
const useConfiguredBackend =
    Boolean(configuredBackend) &&
    !(import.meta.env.PROD && isLocalBackend);

const baseURL = useConfiguredBackend
    ? configuredBackend
    : (isElectron || isNative)
        ? "https://cms-beryl-seven.vercel.app"
        : "";

const api = axios.create({
    baseURL,
    withCredentials: true,
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error?.response?.status;
        const data = error?.response?.data;

        if (
            status === 403 &&
            data?.code === "PASSWORD_CHANGE_REQUIRED" &&
            typeof window !== "undefined"
        ) {
            localStorage.setItem("mustChangePassword", "true");
            localStorage.setItem(
                "passwordChangeReason",
                data.reason || "FIRST_LOGIN"
            );
            window.dispatchEvent(
                new CustomEvent("student-password-change-required", {
                    detail: { reason: data.reason || "FIRST_LOGIN" },
                })
            );
        }

        return Promise.reject(error);
    }
);

export default api;