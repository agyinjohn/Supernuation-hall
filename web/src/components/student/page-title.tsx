"use client";

import { createContext, useContext, useId, useLayoutEffect, type Dispatch, type SetStateAction } from "react";

export interface BarTitle {
  owner: string;
  title: string;
  sub?: string;
  back?: { href: string; label: string };
}

/**
 * Lets a page set the student top bar's title. The shell owns the state.
 * Pages kept hidden in the background lose their effects, so only the page
 * on screen holds the title.
 */
export const StudentTitleContext = createContext<Dispatch<SetStateAction<BarTitle | null>> | null>(null);

/** Puts the page title, a short subtitle and an optional back arrow in the student top bar. */
export function StudentTitle({ title, sub, back }: { title: string; sub?: string; back?: { href: string; label: string } }) {
  const set = useContext(StudentTitleContext);
  const owner = useId();
  const backHref = back?.href;
  const backLabel = back?.label;
  useLayoutEffect(() => {
    if (!set) return;
    set({ owner, title, sub, back: backHref && backLabel ? { href: backHref, label: backLabel } : undefined });
    return () => set((cur) => (cur?.owner === owner ? null : cur));
  }, [set, owner, title, sub, backHref, backLabel]);
  return null;
}
