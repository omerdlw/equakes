"use client";

import { Button } from "@omerdlw/ui-sdk";
import type { ReactNode } from "react";
import { useSurfaceAction } from "@omerdlw/core/dock";
import { cn } from "@/design/tokens/recipe";
import { FLAT_PANE } from "@/design/tokens/surface";
import { Icon } from "@/design/primitives/icon";
import { DockLink } from "@/design/dock/link";

const ROW = "flex w-full min-w-0 items-center gap-2 select-none";

export function SurfaceHeader({ children }: { children: ReactNode }) {
  return (
    <div className={ROW} data-surface-header="">
      {children}
    </div>
  );
}

export function SurfaceHeaderActions({ children }: { children: ReactNode }) {
  useSurfaceAction(
    <div className="flex min-w-0 flex-1 flex-wrap items-end justify-end gap-2 *:pointer-events-auto">
      {children}
    </div>,
  );
  return null;
}

export function SurfaceHeaderTitle({ children }: { children: ReactNode }) {
  return (
    <span
      className="min-w-0 flex-1 truncate text-center text-callout font-semibold text-content"
      data-header-title=""
    >
      {children}
    </span>
  );
}

export function SurfaceHeaderPane({
  children,
  className,
  fit = false,
}: {
  children: ReactNode;
  className?: string;
  fit?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center",
        fit ? "shrink-0" : "flex-1",
        className,
      )}
    >
      {children}
    </div>
  );
}

const ACTION_BASE = `inline-flex h-ui-sm shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full text-ui-sm font-medium text-content ${FLAT_PANE}`;

const ACTION = {
  icon: `${ACTION_BASE} aspect-square`,
  text: `${ACTION_BASE} px-3`,
};

export function SurfaceHeaderAction({
  disabled,
  href,
  icon,
  label,
  loading,
  onClick,
  onNavigated,
  text = false,
}: {
  disabled?: boolean;
  href?: string;
  icon: string;
  label: string;
  loading?: boolean;
  onClick?: () => void;
  onNavigated?: () => void;
  text?: boolean;
}) {
  const content = (
    <>
      <Icon className="center shrink-0" icon={icon} size={16} />
      {text ? <span className="truncate tabular-nums">{label}</span> : null}
    </>
  );
  return href ? (
    <DockLink
      aria-label={text ? undefined : label}
      className={text ? ACTION.text : ACTION.icon}
      disabled={disabled}
      href={href}
      onNavigated={onNavigated}
      title={text ? undefined : label}
    >
      {content}
    </DockLink>
  ) : (
    <Button
      aria-label={text ? undefined : label}
      disabled={disabled}
      icon={!text}
      className={FLAT_PANE}
      loading={loading}
      onClick={onClick}
      shape="pill"
      size="sm"
      title={text ? undefined : label}
    >
      {content}
    </Button>
  );
}
