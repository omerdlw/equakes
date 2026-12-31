import { lazySurface } from "@omerdlw/core/dock";

export const earthquakeDetailSurface = lazySurface(() =>
  import("./detail-surface").then((m) => m.earthquakeDetailSurface),
);

export const earthquakeSearchSurface = lazySurface(() =>
  import("./search-surface").then((m) => m.earthquakeSearchSurface),
);

export const earthquakeAlertsSurface = lazySurface(() =>
  import("./alerts-surface").then((m) => m.earthquakeAlertsSurface),
);
