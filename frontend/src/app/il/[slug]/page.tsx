import type { JSX } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parseArchive } from "@/features/earthquakes/archive-model";
import { TITLES } from "@/features/earthquakes/titles";
import { provinceFromSlug } from "@/features/earthquakes/model";
import { getArchive, getStats, serverNow } from "@/features/earthquakes/server";
import { ProvinceView } from "@/features/earthquakes/stats-view";
import { requestLocale } from "@/shared/locale-server";
import { project } from "@/shared/project";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const name = provinceFromSlug((await params).slug);
  if (!name) return {};
  const title = TITLES[await requestLocale()].province(name);
  return { title: { absolute: `${title} — ${project.name}` } };
}

export default async function ProvincePage({
  params,
}: Props): Promise<JSX.Element> {
  const province = provinceFromSlug((await params).slug);
  if (!province) notFound();
  const [stats, archive] = await Promise.all([
    getStats(30, province),
    getArchive(parseArchive({ province })),
  ]);
  return (
    <ProvinceView
      now={serverNow()}
      province={province}
      recent={archive?.earthquakes ?? null}
      stats={stats}
    />
  );
}
