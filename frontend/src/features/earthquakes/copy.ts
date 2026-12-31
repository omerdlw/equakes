"use client";

import { useLocale } from "@/shared/locale-provider";
import type { Locale } from "@/shared/locale";
import { project } from "@/shared/project";

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

const en = {
  dock: {
    description: project.tagline.en,
    search: "Search",
    searchTooltip: "Search earthquakes",
    language: "TR",
    languageTooltip: "Türkçe'ye geç",
  },
  views: {
    label: "View",
    map: "Map",
    table: "Table",
    grid: "Grid",
    list: "List",
  },
  updated: {
    now: "Updated just now",
    seconds: (n: number) => `Updated ${n} s ago`,
    minutes: (n: number) => `Updated ${n} min ago`,
  },
  refresh: "Refresh now",
  loading: "Loading earthquakes…",
  announce: (magnitude: string, place: string) =>
    `New earthquake: M ${magnitude}, ${place}`,
  headline: {
    count: (n: string) => `${n} earthquakes in the last 24 hours`,
    one: "1 earthquake in the last 24 hours",
    none: "No earthquakes in the last 24 hours",
    latest: "Latest",
    strongest: "Strongest",
    felt: (n: number) =>
      n === 1 ? "1 was M4 or above." : `${n} were M4 or above.`,
    filtered: "No earthquakes match these filters",
    filteredTotal: (n: string) =>
      `${n} earthquakes were recorded in the last 24 hours, none of them with these filters.`,
  },
  strip: {
    label: (hour: string, n: number) =>
      `Earthquakes per hour; busiest at ${hour}, ${plural(n, "earthquake", "earthquakes")}.`,
    empty: (hour: string) => `${hour} · no earthquakes`,
    bar: (hour: string, n: number, magnitude: string) =>
      `${hour} · ${plural(n, "earthquake", "earthquakes")} · strongest M${magnitude}`,
    now: "Now",
  },
  filters: {
    source: "Source",
    all: "All",
    near: "Distance",
    anywhere: "Anywhere",
    within: (km: number) => `Within ${km} km`,
    noPosition: "Your location couldn't be read, so distance isn't applied.",
    minimum: "Minimum magnitude",
    anyMagnitude: "Any magnitude",
    anyShort: "Any M",
  },
  sources: {
    stale: (source: string, ago: string) =>
      `Can't reach ${source}; showing data from ${ago}.`,
    down: (source: string) => `Can't reach ${source} right now.`,
  },
  list: {
    down: "Earthquake data is unavailable right now. Trying again shortly.",
    empty: (oneSource: boolean, minimum: boolean): string =>
      oneSource && minimum
        ? "Try a lower magnitude or all sources."
        : oneSource
          ? "Try all sources."
          : "Try a lower magnitude or a wider distance.",
    clear: "Clear filters",
    more: (n: number) => `Show ${n} more`,
    revised: "Revised",
  },
  table: {
    caption: "Earthquakes of the last 24 hours; sort by the column headers.",
    magnitude: "M",
    place: "Place",
    depth: "Depth",
    time: "Time",
    source: "Source",
  },
  grid: {
    bands: ["Last hour", "1–6 hours ago", "6–12 hours ago", "12–24 hours ago"],
    depth: "deep",
  },
  map: {
    summary: "Map summary",
    title: "Last 24 hours",
    collapse: "Collapse panel",
    expand: "Expand panel",
    none: "No earthquakes to show.",
    count: (n: number): string => (n === 1 ? "earthquake" : "earthquakes"),
    strongest: "strongest",
    felt: "at M4+",
    legend: "Magnitude colours",
    latest: "Latest earthquake",
    total: "Earthquakes",
    top: "Strongest",
    feltLabel: "M4 and up",
    live: "Live",
    reported: (n: number) => `${n} agencies report it`,
    away: (km: number) => `${km} km from you`,
    failed:
      "The map couldn't open in this browser. The table and grid views show the same earthquakes.",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "All of Türkiye",
    credits: "Map data",
    contributors: "OpenStreetMap contributors",
  },
  search: {
    title: "Search earthquakes",
    label: "Place, province, magnitude or source",
    latest: "Latest",
    results: "Results",
    empty: "No earthquakes match this search.",
    hint: "Try a place name, or a number such as 3 for M3 and above.",
  },
  detail: {
    summary: "Earthquake summary",
    depth: "Depth",
    epicentre: "Epicentre",
    source: "Source",
    province: "Province",
    readings: "What each agency measured",
    nearby: (km: number) => `Within ${km} km, last 24 hours`,
    open: (source: string) => `Open in the ${source} list`,
  },
  nav: {
    live: "Live",
    archive: "Archive",
    stats: "Statistics",
    alerts: "Alerts",
  },
  archive: {
    title: "Earthquake archive",
    from: "From",
    to: "To",
    province: "Province",
    allProvinces: "All provinces",
    sort: "Sort by",
    newest: "Newest",
    strongest: "Strongest",
    total: (n: string) => `${n} events`,
    none: "No events match. Try a wider date range or a lower magnitude.",
    previous: "Previous",
    next: "Next",
    page: (page: number, of: number) => `Page ${page} of ${of}`,
    down: "The archive can't be reached right now.",
    when: "Date and time",
  },
  stats: {
    title: "Statistics",
    range: "Period",
    days: (n: number) => `${n} days`,
    total: "Events",
    strongest: "Strongest",
    daily: "Events per day",
    weekly: "Events per week",
    since: (date: string) =>
      `Records begin on ${date}. Older months hold fewer small events.`,
    tiers: "By magnitude",
    provinces: "Most active provinces",
    count: (n: number) => plural(n, "event", "events"),
    max: (m: string) => `strongest M${m}`,
    none: "Nothing recorded in this period.",
  },
  province: {
    title: (name: string) => `Earthquakes in ${name}`,
    note: "The last 30 days.",
    recent: "Latest events",
    all: "See all in the archive",
    every: "All provinces",
  },
  alerts: {
    title: "Alerts",
    intro: "Also when this page is closed.",
    minimum: "Minimum magnitude",
    where: "Distance (km)",
    everywhere: "All",
    denied:
      "Notifications are blocked. Allow them in your browser's site settings.",
    unsupported: "This browser can't receive notifications here.",
    noPosition:
      "Your location couldn't be read. Choose All, or allow location.",
    failed: "Alerts couldn't be set up. Try again.",
  },
  footer: {
    sources: "Sources:",
    kandilli:
      "Boğaziçi University Kandilli Observatory and Earthquake Research Institute",
    and: "and",
    emsc: "European-Mediterranean Seismological Centre",
    rights: "The data belongs to these institutions.",
  },
};

export type Copy = typeof en;

const TO: Record<string, string> = {
  Kandilli: "Kandilli'ye",
  AFAD: "AFAD'a",
  EMSC: "EMSC'ye",
};

const tr: Copy = {
  dock: {
    description: project.tagline.tr,
    search: "Ara",
    searchTooltip: "Deprem ara",
    language: "EN",
    languageTooltip: "Switch to English",
  },
  views: {
    label: "Görünüm",
    map: "Harita",
    table: "Tablo",
    grid: "Izgara",
    list: "Liste",
  },
  updated: {
    now: "Az önce güncellendi",
    seconds: (n) => `Son güncelleme ${n} sn önce`,
    minutes: (n) => `Son güncelleme ${n} dk önce`,
  },
  refresh: "Şimdi yenile",
  loading: "Depremler yükleniyor…",
  announce: (magnitude, place) => `Yeni deprem: M ${magnitude}, ${place}`,
  headline: {
    count: (n) => `Son 24 saatte ${n} deprem`,
    one: "Son 24 saatte 1 deprem",
    none: "Son 24 saatte deprem yok",
    latest: "Sonuncusu",
    strongest: "En büyüğü",
    felt: (n) => `${n} tanesi M4 ve üstü.`,
    filtered: "Bu filtrelere uyan deprem yok",
    filteredTotal: (n) =>
      `Son 24 saatte ${n} deprem kaydedildi, hiçbiri bu filtrelere uymuyor.`,
  },
  strip: {
    label: (hour, n) =>
      `Saatlik deprem sayısı; en yoğun saat ${hour}, ${n} deprem.`,
    empty: (hour) => `${hour} · deprem yok`,
    bar: (hour, n, magnitude) =>
      `${hour} · ${n} deprem · en büyük M${magnitude}`,
    now: "Şimdi",
  },
  filters: {
    source: "Kaynak",
    all: "Tümü",
    near: "Uzaklık",
    anywhere: "Her yer",
    within: (km) => `${km} km içinde`,
    noPosition: "Konumunuz okunamadı, uzaklık uygulanmıyor.",
    minimum: "En düşük büyüklük",
    anyMagnitude: "Tüm büyüklükler",
    anyShort: "Tüm M",
  },
  sources: {
    stale: (source, ago) =>
      `${TO[source] ?? source} ulaşılamıyor; ${ago}ki veri gösteriliyor.`,
    down: (source) => `${TO[source] ?? source} şu an ulaşılamıyor.`,
  },
  list: {
    down: "Deprem verisine şu an ulaşılamıyor. Birazdan yeniden denenecek.",
    empty: (oneSource, minimum) =>
      oneSource && minimum
        ? "Daha düşük bir büyüklük ya da tüm kaynakları deneyin."
        : oneSource
          ? "Tüm kaynakları deneyin."
          : "Daha düşük bir büyüklük ya da daha geniş bir uzaklık deneyin.",
    clear: "Filtreleri temizle",
    more: (n) => `${n} deprem daha göster`,
    revised: "Revize",
  },
  table: {
    caption: "Son 24 saatin depremleri; sütun başlıklarıyla sıralanır.",
    magnitude: "M",
    place: "Yer",
    depth: "Derinlik",
    time: "Zaman",
    source: "Kaynak",
  },
  grid: {
    bands: ["Son 1 saat", "1–6 saat önce", "6–12 saat önce", "12–24 saat önce"],
    depth: "derinlik",
  },
  map: {
    summary: "Harita özeti",
    title: "Son 24 saat",
    collapse: "Paneli daralt",
    expand: "Paneli genişlet",
    none: "Gösterilecek deprem yok.",
    count: () => "deprem",
    strongest: "en büyük",
    felt: "tanesi M4+",
    legend: "Büyüklük renkleri",
    latest: "Son deprem",
    total: "Deprem",
    top: "En büyük",
    feltLabel: "M4 ve üstü",
    live: "Canlı",
    reported: (n) => `${n} kurum bildirdi`,
    away: (km) => `size ${km} km`,
    failed:
      "Harita bu tarayıcıda açılamadı. Depremleri tablo ya da ızgara görünümünde görebilirsiniz.",
    zoomIn: "Yakınlaştır",
    zoomOut: "Uzaklaştır",
    fit: "Türkiye'nin tamamı",
    credits: "Harita verisi",
    contributors: "OpenStreetMap katkıcıları",
  },
  search: {
    title: "Deprem ara",
    label: "Yer, il, büyüklük ya da kaynak",
    latest: "En son",
    results: "Sonuçlar",
    empty: "Bu aramaya uyan deprem yok.",
    hint: "Bir yer adı ya da M3 ve üstü için 3 gibi bir sayı deneyin.",
  },
  detail: {
    summary: "Deprem özeti",
    depth: "Derinlik",
    epicentre: "Merkez üssü",
    source: "Kaynak",
    province: "İl",
    readings: "Kurumların ölçümleri",
    nearby: (km) => `${km} km içinde son 24 saat`,
    open: (source) => `${source} listesinde aç`,
  },
  nav: {
    live: "Canlı",
    archive: "Arşiv",
    stats: "İstatistik",
    alerts: "Bildirimler",
  },
  archive: {
    title: "Deprem arşivi",
    from: "Başlangıç",
    to: "Bitiş",
    province: "İl",
    allProvinces: "Tüm iller",
    sort: "Sıralama",
    newest: "En yeni",
    strongest: "En büyük",
    total: (n) => `${n} deprem`,
    none: "Uyan deprem yok. Tarih aralığını genişletin ya da büyüklüğü düşürün.",
    previous: "Önceki",
    next: "Sonraki",
    page: (page, of) => `Sayfa ${page} / ${of}`,
    down: "Arşive şu an ulaşılamıyor.",
    when: "Tarih ve saat",
  },
  stats: {
    title: "İstatistik",
    range: "Dönem",
    days: (n) => `${n} gün`,
    total: "Deprem",
    strongest: "En büyük",
    daily: "Günlük deprem sayısı",
    weekly: "Haftalık deprem sayısı",
    since: (date) =>
      `Kayıtlar ${date} tarihinde başlıyor. Eski aylarda küçük depremler daha az.`,
    tiers: "Büyüklüğe göre",
    provinces: "En hareketli iller",
    count: (n) => `${n} deprem`,
    max: (m) => `en büyük M${m}`,
    none: "Bu dönemde kayıt yok.",
  },
  province: {
    title: (name) => `${name} depremleri`,
    note: "Son 30 gün.",
    recent: "Son depremler",
    all: "Tümünü arşivde gör",
    every: "Tüm iller",
  },
  alerts: {
    title: "Bildirimler",
    intro: "Sayfa kapalıyken de haber verir.",
    minimum: "En düşük büyüklük",
    where: "Uzaklık (km)",
    everywhere: "Tümü",
    denied:
      "Bildirimler engellenmiş. Tarayıcının site ayarlarından izin verin.",
    unsupported: "Bu tarayıcı burada bildirim alamıyor.",
    noPosition: "Konumunuz okunamadı. Tümü’nü seçin ya da konum izni verin.",
    failed: "Bildirim kurulamadı. Yeniden deneyin.",
  },
  footer: {
    sources: "Kaynaklar:",
    kandilli:
      "Boğaziçi Üniversitesi Kandilli Rasathanesi ve Deprem Araştırma Enstitüsü",
    and: "ve",
    emsc: "Avrupa-Akdeniz Sismoloji Merkezi",
    rights: "Veriler ilgili kurumlara aittir.",
  },
};

export const COPY: Record<Locale, Copy> = { en, tr };

export function useCopy(): { locale: Locale; t: Copy } {
  const { locale } = useLocale();
  return { locale, t: COPY[locale] };
}
