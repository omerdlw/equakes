export const project = Object.freeze({
  name: "EQuakes",
  shortName: "EQuakes",
  description: {
    en: "Live earthquakes in and around Türkiye, from Kandilli, AFAD and EMSC.",
    tr: "Türkiye ve çevresindeki son depremler, Kandilli, AFAD ve EMSC verileriyle.",
  },
  tagline: {
    en: "Live earthquakes in Türkiye",
    tr: "Türkiye'de son depremler",
  },
  homeTitle: {
    en: "Latest earthquakes",
    tr: "Son depremler",
  },
  url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/+$/,
    "",
  ),
  storagePrefix: "EQ",
});
