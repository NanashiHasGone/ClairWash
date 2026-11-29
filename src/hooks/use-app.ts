"use client";

import { useContext } from "react";
import { AppContext } from "@/providers/app-provider";

export function useApp() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error("useApp harus dipakai di dalam AppProvider");
  }

  return context;
}
