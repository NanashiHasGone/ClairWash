"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useApp } from "@/hooks/use-app";
import { createError } from "@/lib/errors";
import { err, type Result } from "@/lib/result";
import {
  createAuthService,
  type AuthService,
} from "@/services/auth.service";
import type { ProfileInput, RegisterCustomerInput } from "@/schemas/auth";
import type { User } from "@/types/entities";

export interface SessionContextValue {
  user: User | null;
  isReady: boolean;
  signIn: (email: string, password: string) => Promise<Result<User>>;
  signOut: () => Result<void>;
  signUp: (input: RegisterCustomerInput) => Promise<Result<User>>;
  updateProfile: (input: ProfileInput) => Result<User>;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

interface SessionState {
  initialized: boolean;
  user: User | null;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const app = useApp();
  const [state, setState] = useState<SessionState>({
    initialized: false,
    user: null,
  });
  const service: AuthService = useMemo(() => createAuthService(), []);

  useEffect(() => {
    if (!app.isReady || state.initialized) {
      return;
    }

    let active = true;

    service
      .getCurrentUser()
      .then((result) => {
        if (!active) {
          return;
        }
        setState({
          initialized: true,
          user: result.ok ? result.value : null,
        });
      })
      .catch(() => {
        if (active) {
          setState({ initialized: true, user: null });
        }
      });

    return () => {
      active = false;
    };
  }, [app.isReady, service, state.initialized]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await service.login({ email, password });

      if (result.ok) {
        setState({ initialized: true, user: result.value });
      }

      return result;
    },
    [service],
  );

  const signOut = useCallback(() => {
    const result = service.logout();

    if (result.ok) {
      setState({ initialized: true, user: null });
    }

    return result;
  }, [service]);

  const signUp = useCallback(
    async (input: RegisterCustomerInput) => {
      const result = await service.registerCustomer(input);

      if (result.ok) {
        setState({ initialized: true, user: result.value });
      }

      return result;
    },
    [service],
  );

  const updateProfile = useCallback(
    (input: ProfileInput) => {
      if (!state.user) {
        return err(createError("FORBIDDEN", "Masuk untuk mengubah profil."));
      }

      const result = service.updateCustomerProfile(state.user.id, input);

      if (result.ok) {
        setState((current) => ({ ...current, user: result.value }));
      }

      return result;
    },
    [service, state.user],
  );

  const value = useMemo(
    () => ({
      user: state.user,
      isReady: app.isReady && state.initialized,
      signIn,
      signOut,
      signUp,
      updateProfile,
    }),
    [
      app.isReady,
      signIn,
      signOut,
      signUp,
      state.initialized,
      state.user,
      updateProfile,
    ],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
