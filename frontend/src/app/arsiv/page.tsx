import type { JSX } from "react";
import type { Metadata } from "next";
import { parseArchive } from "@/features/earthquakes/archive-model";
import { ArchiveView } from "@/features/earthquakes/archive-view";
import { TITLES } from "@/features/earthquakes/titles";
import { getArchive } from "@/features/earthquakes/server";
import { requestLocale } from "@/shared/locale-server";
import { project } from "@/shared/project";

export async function generateMetadata(): Promise<Metadata> {
  const title = TITLES[await requestLocale()].archive;
  return { title: { absolute: `${title} — ${project.name}` } };
}

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<JSX.Element> {
  const filters = parseArchive(await searchParams);
  return <ArchiveView filters={filters} result={await getArchive(filters)} />;
}
