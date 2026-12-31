import type { MetadataRoute } from "next";
import { PROVINCES, provinceSlug } from "@/features/earthquakes/model";
import { project } from "@/shared/project";

type Page = [
  path: string,
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"],
  priority: number,
];

const PAGES: readonly Page[] = [
  ["", "daily", 1],
  ["/arsiv", "daily", 0.6],
  ["/istatistik", "daily", 0.6],
  ...PROVINCES.map((name): Page => [`/il/${provinceSlug(name)}`, "daily", 0.5]),
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return PAGES.map(([path, changeFrequency, priority]) => ({
    changeFrequency,
    lastModified,
    priority,
    url: `${project.url}${path}`,
  }));
}
