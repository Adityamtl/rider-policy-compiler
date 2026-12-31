"use client";

import type { ReactNode } from "react";

/**
 * Layout wrapper for landing-page sections. Content is always rendered visible
 * (no scroll-gated opacity) so the page reads correctly without JavaScript,
 * in print, and in full-page captures.
 */
export function Reveal({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return <div className={className}>{children}</div>;
}
