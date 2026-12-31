import type { JSX } from "react";
import type { Metadata } from "next";
import { STAT_DAYS } from "@/features/earthquakes/archive-model";
import { TITLES } from "@/features/earthquakes/titles";
import { getStats, serverNow } from "@/features/earthquakes/server";
import { StatsView } from "@/features/earthquakes/stats-view";
import { requestLocale } from "@/shared/locale-server";
import { project } from "@/shared/project";

export async function generateMetadata(): Promise<Metadata> {
  const title = TITLES[await requestLocale()].stats;
  return { title: { absolute: `${title} — ${project.name}` } };
}

export default async function StatsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}): Promise<JSX.Element> {
  const asked = Number((await searchParams).days);
  const days = STAT_DAYS.find((d) => d === asked) ?? 7;
  return (
    <StatsView days={days} now={serverNow()} stats={await getStats(days)} />
  );
}
