"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { seedIfNeeded } from "@/data/seed";
import { createDefaultContainer } from "@/services/container";

export interface AppContextValue {
  isReady: boolean;
  error: string | null;
  retry: () => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

interface AppState {
  attempt: number;
  isReady: boolean;
  error: string | null;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>({
    attempt: 0,
    isReady: false,
    error: null,
  });

  const retry = useCallback(() => {
    setState((current) => ({
      attempt: current.attempt + 1,
      isReady: false,
      error: null,
    }));
  }, []);

  useEffect(() => {
    let active = true;

    seedIfNeeded(createDefaultContainer())
      .then((result) => {
        if (!active) {
          return;
        }

        setState((current) => {
          if (current.attempt !== state.attempt) {
            return current;
          }

          return result.ok
            ? { ...current, isReady: true, error: null }
            : { ...current, isReady: false, error: result.error.message };
        });
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setState((current) =>
          current.attempt === state.attempt
            ? { ...current, isReady: false, error: "Gagal menyiapkan data prototype." }
            : current,
        );
      });

    return () => {
      active = false;
    };
  }, [state.attempt]);

  return (
    <AppContext.Provider
      value={{ isReady: state.isReady, error: state.error, retry }}
    >
      {children}
    </AppContext.Provider>
  );
}
