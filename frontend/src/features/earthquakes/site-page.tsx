"use client";

import type { JSX, ReactNode } from "react";
import { usePage } from "@omerdlw/core/kernel";
import { DockClear } from "@/design/dock/control";
import { cn, CONTAINER_CLASS, PAGE_CLASS } from "@/design/tokens";
import { project } from "@/shared/project";
import { FeedFooter } from "./parts/feed-footer";
import { type Command, useSiteDock } from "./use-site-dock";

/** The frame of every page that is not the live one. */
export function SitePage({
  children,
  action,
  command,
  description = project.name,
  section,
  title,
}: {
  action?: JSX.Element;
  children: ReactNode;
  /** A dock button only this page has. */
  command?: Command;
  description?: string;
  section: "archive" | "stats" | "province";
  title: string;
}): JSX.Element {
  usePage({
    dock: { action, description, name: section, title },
  });
  useSiteDock(command);

  return (
    <main className={`ui-scene ${PAGE_CLASS}`} id="main">
      <DockClear extra="2rem" />
      <div className={cn(CONTAINER_CLASS, "max-w-5xl gap-6 pt-16 sm:pt-20")}>
        <h1 className="sr-only">{title}</h1>
        {children}
        <FeedFooter />
      </div>
    </main>
  );
}
