"use client";

import type { JSX, ReactNode } from "react";

export function EmptyLine({ children }: { children: ReactNode }): JSX.Element {
  return (
    <p className="py-14 text-center text-body text-content-tertiary">
      {children}
    </p>
  );
}
