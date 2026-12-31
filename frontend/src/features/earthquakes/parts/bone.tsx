"use client";

import type { JSX, ReactNode } from "react";

const WORDS = "lorem ipsum dolor sit amet consectetur adipiscing elit ";

/** Placeholder text of a given length, hidden behind its own bone. */
export function filler(length: number, offset = 0): string {
  return WORDS.repeat(4).slice(offset, offset + length);
}

export function Bone({ children }: { children: ReactNode }): JSX.Element {
  return (
    <span className="ui-skeleton rounded-mark text-transparent select-none">
      {children}
    </span>
  );
}
