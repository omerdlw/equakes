"use client";

import type { ComponentProps, JSX } from "react";
import Link from "next/link";

export type RouteLinkProps = Omit<
  ComponentProps<typeof Link>,
  "href" | "scroll"
> & { href: string };

export default function RouteLink(props: RouteLinkProps): JSX.Element {
  return <Link scroll={false} {...props} />;
}
