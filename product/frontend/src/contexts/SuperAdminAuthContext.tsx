"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { getSAUser, clearSASession, type SuperAdminUser } from "@/lib/superadmin-auth";
import { useRouter } from "next/navigation";

interface SAAuthContextValue {
  admin: SuperAdminUser | null;
  loading: boolean;
  logout: () => void;
  refresh: () => void;
}

const SAAuthContext = createContext<SAAuthContextValue>({
  admin: null, loading: true, logout: () => {}, refresh: () => {},
});

export function SuperAdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<SuperAdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refresh = () => {
    setAdmin(getSAUser());
    setLoading(false);
  };

  useEffect(() => { refresh(); }, []);

  const logout = () => {
    clearSASession();
    setAdmin(null);
    router.push("/superadmin/login");
  };

  return (
    <SAAuthContext.Provider value={{ admin, loading, logout, refresh }}>
      {children}
    </SAAuthContext.Provider>
  );
}

export function useSAAuth() {
  return useContext(SAAuthContext);
}
