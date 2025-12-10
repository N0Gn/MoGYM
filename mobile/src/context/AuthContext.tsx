import React, { createContext, useContext, useState, ReactNode } from "react";
import { login } from "../api/api";

type AuthContextType = {
  token: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
  loading: boolean;
  error: string | null;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn(email: string, password: string) {
    try {
      setLoading(true);
      setError(null);
      const data = await login(email, password);
      setToken(data.access_token);
    } catch (err: any) {
      console.log(err?.response?.data || err);
      setError("E-mail ou senha inválidos");
    } finally {
      setLoading(false);
    }
  }

  function signOut() {
    setToken(null);
  }

  return (
    <AuthContext.Provider value={{ token, signIn, signOut, loading, error }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
