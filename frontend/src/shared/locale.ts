import { project } from "./project";

export type Locale = "en" | "tr";
const LOCALES: readonly Locale[] = ["en", "tr"];
const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = `${project.storagePrefix}-locale`;
export const LOCALE_MAX_AGE = 60 * 60 * 24 * 365;

export function parseLocale(value: string | null | undefined): Locale {
  return LOCALES.includes(value as Locale) ? (value as Locale) : DEFAULT_LOCALE;
}

export function intlTag(locale: Locale): string {
  return locale === "tr" ? "tr-TR" : "en-GB";
}
