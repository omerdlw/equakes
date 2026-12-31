import type { AnchorHTMLAttributes, JSX, Ref } from "react";
import RouteLink, { type RouteLinkProps } from "@/lib/link";
import { INLINE_LINK, TONE } from "@/design/tokens/tones";
import { cn, recipe, type RecipeProps } from "@/design/tokens/recipe";

export const linkVariants = recipe({
  base: "cursor-pointer outline-none",
  variants: {
    variant: {
      inline: INLINE_LINK,
      reveal:
        "underline decoration-transparent underline-offset-2 hover:text-content hover:decoration-current",
      hairline:
        "border-b border-content-quaternary hover:border-content-tertiary",
      label: TONE.link,
      quiet: "text-content-secondary hover:text-content",
    },
  },
  defaultVariants: { variant: "inline" },
});

export type LinkVariants = RecipeProps<typeof linkVariants>;

type LinkProps = RouteLinkProps & LinkVariants;

export function Link({ className, variant, ...props }: LinkProps): JSX.Element {
  return (
    <RouteLink
      {...props}
      className={cn(variant && linkVariants({ variant }), className)}
    />
  );
}

interface ExternalLinkProps
  extends AnchorHTMLAttributes<HTMLAnchorElement>, LinkVariants {
  href: string;
  ref?: Ref<HTMLAnchorElement>;
}

export function ExternalLink({
  className,
  rel = "noopener noreferrer",
  target = "_blank",
  variant,
  ...props
}: ExternalLinkProps): JSX.Element {
  return (
    <a
      {...props}
      className={cn(variant && linkVariants({ variant }), className)}
      rel={rel}
      target={target}
    />
  );
}
