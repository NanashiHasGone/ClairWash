"use client";

import { useContext } from "react";
import { SessionContext } from "@/providers/session-provider";

export function useSession() {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error("useSession harus dipakai di dalam SessionProvider");
  }

  return context;
}
