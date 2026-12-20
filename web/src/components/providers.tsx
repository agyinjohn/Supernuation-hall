"use client";

import { Suspense, use, type ReactNode } from "react";
import { browser } from "react-dom";
import { StoreProvider } from "@/lib/store";
import { ToastProvider } from "./ui/overlays";

/**
 * The demo keeps its data in localStorage, so the app renders in the
 * browser only. When the real API is connected, this gate can go.
 */
function BrowserOnly({ children }: { children: ReactNode }) {
  use(browser("Demo data lives in localStorage."));
  return (
    <StoreProvider>
      <ToastProvider>{children}</ToastProvider>
    </StoreProvider>
  );
}

export function AppProviders({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <BrowserOnly>{children}</BrowserOnly>
    </Suspense>
  );
}
