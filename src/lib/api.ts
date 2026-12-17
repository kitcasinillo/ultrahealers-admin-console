import axios, { type InternalAxiosRequestConfig } from "axios";
import { auth } from "./firebase";

// Standardize baseURL to the server root
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

const api = axios.create({
    baseURL: API_URL,
    timeout: 30000,
    headers: {
        "Content-Type": "application/json",
    },
});

type RetryableRequestConfig = InternalAxiosRequestConfig & {
    _retryAuth?: boolean;
};

// Request interceptor: attach current Firebase Admin ID token
api.interceptors.request.use(
    async (config) => {
        const currentUser = auth.currentUser;
        if (currentUser && !config.headers?.Authorization) {
            try {
                const token = await currentUser.getIdToken();
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
            } catch (err) {
                console.warn("Failed to attach admin auth token:", err);
            }
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor: refresh expired token once on 401; otherwise sign out and redirect to /login
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const status = error?.response?.status;
        const originalConfig = error?.config as RetryableRequestConfig | undefined;

        if (status === 401 && originalConfig && !originalConfig._retryAuth) {
            const currentUser = auth.currentUser;
            if (currentUser) {
                originalConfig._retryAuth = true;
                try {
                    const refreshedToken = await currentUser.getIdToken(true);
                    if (refreshedToken) {
                        originalConfig.headers.Authorization = `Bearer ${refreshedToken}`;
                        return api(originalConfig);
                    }
                } catch {
                    // Token refresh failed (expired or revoked) -> sign out below
                }
            }

            try {
                await auth.signOut();
            } catch {
                // Ignore sign-out errors
            }
            if (typeof window !== "undefined" && window.location.pathname !== "/login") {
                window.location.assign("/login");
            }
        }

        return Promise.reject(error);
    }
);

export default api;
