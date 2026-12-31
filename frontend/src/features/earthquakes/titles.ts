import type { Locale } from "@/shared/locale";

/** Page titles, readable on the server (copy.ts is a client module). */
export const TITLES: Record<
  Locale,
  { archive: string; stats: string; province: (name: string) => string }
> = {
  en: {
    archive: "Earthquake archive",
    stats: "Statistics",
    province: (name) => `Earthquakes in ${name}`,
  },
  tr: {
    archive: "Deprem arşivi",
    stats: "İstatistik",
    province: (name) => `${name} depremleri`,
  },
};
