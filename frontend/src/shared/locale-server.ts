import "server-only";

import { cookies } from "next/headers";
import { type Locale, LOCALE_COOKIE, parseLocale } from "./locale";

export async function requestLocale(): Promise<Locale> {
  return parseLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}
