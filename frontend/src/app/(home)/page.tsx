import { type JSX, Suspense } from "react";
import type { Metadata } from "next";
import {
  type FeedFilters,
  HomeShell,
  HomeSkeleton,
  HomeView,
  parseFilters,
  parseView,
  type QuakeView,
} from "@/features/earthquakes";
import { getFeed } from "@/features/earthquakes/server";
import { requestLocale } from "@/shared/locale-server";
import { project } from "@/shared/project";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale();
  return {
    description: project.description[locale],
    title: { absolute: `${project.name} — ${project.homeTitle[locale]}` },
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<JSX.Element> {
  const params = await searchParams;
  const filters = parseFilters(params);
  const view = parseView(params);
  return (
    <HomeShell filters={filters} view={view}>
      <Suspense fallback={<HomeSkeleton filters={filters} view={view} />}>
        <LiveHome filters={filters} view={view} />
      </Suspense>
    </HomeShell>
  );
}

async function LiveHome({
  filters,
  view,
}: {
  filters: FeedFilters;
  view: QuakeView;
}): Promise<JSX.Element> {
  const feed = await getFeed();
  return (
    <HomeView initialFeed={feed} initialFilters={filters} initialView={view} />
  );
}
