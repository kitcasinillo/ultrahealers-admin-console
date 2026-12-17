import React, { createContext, useContext, useEffect, useState } from "react";
import { type User, onAuthStateChanged, getIdTokenResult } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { setAnalyticsUserRole } from "../lib/analytics";

interface AdminUser extends User {
    isAdmin: boolean;
    superAdmin: boolean;
}

interface AdminAuthContextType {
    user: AdminUser | null;
    loading: boolean;
    isAdmin: boolean;
    logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextType>({
    user: null,
    loading: true,
    isAdmin: false,
    logout: async () => { },
});

export const useAdminAuth = () => useContext(AdminAuthContext);

export const AdminAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<AdminUser | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                try {
                    // Force token refresh to get latest claims
                    const idTokenResult = await getIdTokenResult(firebaseUser, true);

                    // Check for custom claims (from backend-server)
                    // Also fallback to a local env check just in case for development
                    const isAdminClaim = idTokenResult.claims.admin === true;
                    const isSuperAdminClaim = idTokenResult.claims.super_admin === true;

                    const allowedEmails = (import.meta.env.VITE_ADMIN_EMAILS || "")
                        .split(",")
                        .map((e: string) => e.trim().toLowerCase())
                        .filter(Boolean);
                    const normalizedEmail = (firebaseUser.email || "").trim().toLowerCase();
                    const isAllowedEmail = Boolean(normalizedEmail && allowedEmails.includes(normalizedEmail));

                    const isAuthorized = isAdminClaim || isSuperAdminClaim || isAllowedEmail;

                    setUser({
                        ...firebaseUser,
                        getIdToken: (forceRefresh?: boolean) => firebaseUser.getIdToken(forceRefresh),
                        getIdTokenResult: (forceRefresh?: boolean) => firebaseUser.getIdTokenResult(forceRefresh),
                        isAdmin: isAuthorized,
                        superAdmin: isSuperAdminClaim || isAllowedEmail,
                    } as AdminUser);

                    // Fetch user profile from Firestore (READ ONLY) for GA4 role tracking
                    try {
                        const profileSnap = await getDoc(doc(db, "profiles", firebaseUser.uid));
                        if (profileSnap.exists()) {
                            const profileData = profileSnap.data();
                            const role = profileData?.role || profileData?.profile?.role;
                            setAnalyticsUserRole(role);
                        } else {
                            // Fallback: check token claims if role was included
                            const role = (idTokenResult.claims as any)?.role;
                            setAnalyticsUserRole(role);
                        }
                    } catch (profileErr) {
                        console.warn("[Analytics] Unable to fetch user profile for GA4 role tracking:", profileErr);
                    }
                } catch (error) {
                    console.error("Error fetching custom claims:", error);
                    setUser({ ...firebaseUser, isAdmin: false, superAdmin: false } as AdminUser);
                }
            } else {
                setUser(null);
            }
            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const logout = async () => {
        try {
            await auth.signOut();
        } catch (error) {
            console.error("Logout Error:", error);
        }
    };

    return (
        <AdminAuthContext.Provider value={{ user, loading, isAdmin: user?.isAdmin ?? false, logout }}>
            {children}
        </AdminAuthContext.Provider>
    );
};
