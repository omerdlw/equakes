"use client";

import {
  createContext,
  type JSX,
  type ReactNode,
  use,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { usePage } from "@omerdlw/core/kernel";
import { project } from "@/shared/project";
import { useCopy } from "./copy";
import { useSiteDock } from "./use-site-dock";
import {
  type FeedFilters as Filters,
  filtersToSearch,
  type QuakeView,
} from "./model";
import { ViewSwitch } from "./parts/view-switch";

interface HomeDockState {
  changeView: (view: QuakeView) => void;
  search: () => void;
  view: QuakeView;
}

const HomeDockContext = createContext<(state: HomeDockState | null) => void>(
  () => {},
);

export function HomeShell({
  children,
  filters,
  view,
}: {
  children: ReactNode;
  filters: Filters;
  view: QuakeView;
}): JSX.Element {
  const router = useRouter();
  const { t } = useCopy();
  const [live, setLive] = useState<HomeDockState | null>(null);

  const changeView =
    live?.changeView ??
    ((next: QuakeView) =>
      router.replace(filtersToSearch(filters, next) || "/", { scroll: false }));

  usePage({
    dock: {
      action: <ViewSwitch onChange={changeView} value={live?.view ?? view} />,
      description: t.dock.description,
      name: "home",
      title: project.name,
    },
  });

  const search = live?.search ?? null;
  const searchCommand = useMemo(
    () => ({
      disabled: search === null,
      icon: "solar:magnifer-linear",
      key: "search",
      label: t.dock.search,
      tooltip: t.dock.searchTooltip,
      onClick: search ?? undefined,
    }),
    [search, t],
  );
  useSiteDock(searchCommand);

  return <HomeDockContext value={setLive}>{children}</HomeDockContext>;
}

export function useHomeDock(state: HomeDockState): void {
  const publish = use(HomeDockContext);
  useEffect(() => {
    publish(state);
  }, [publish, state]);
  useEffect(() => () => publish(null), [publish]);
}
