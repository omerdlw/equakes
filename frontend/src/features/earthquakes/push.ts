import { project } from "@/shared/project";
import type { Position } from "./model";

const KEY = `${project.storagePrefix}-alerts`;

export interface AlertRule {
  minMagnitude: number;
  /** null: everywhere. */
  radiusKm: number | null;
}

export function pushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

export function savedRule(): AlertRule | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AlertRule) : null;
  } catch {
    return null;
  }
}

function keyBytes(base64: string): Uint8Array<ArrayBuffer> {
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

async function post(action: string, body: unknown): Promise<void> {
  const response = await fetch(`/api/push/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`push ${action}: ${response.status}`);
}

/** Subscribes this browser, or changes what an existing subscription hears. */
export async function enableAlerts(
  rule: AlertRule,
  position: Position | null,
): Promise<"on" | "denied"> {
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  await navigator.serviceWorker.register("/sw.js");
  const worker = await navigator.serviceWorker.ready;
  let subscription = await worker.pushManager.getSubscription();
  if (!subscription) {
    const response = await fetch("/api/push/key", { cache: "no-store" });
    if (!response.ok) throw new Error(`push key: ${response.status}`);
    const { key } = (await response.json()) as { key: string };
    subscription = await worker.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(key),
    });
  }
  await post("subscribe", {
    ...subscription.toJSON(),
    minMagnitude: rule.minMagnitude,
    ...(rule.radiusKm && position
      ? { ...position, radiusKm: rule.radiusKm }
      : {}),
  });
  localStorage.setItem(KEY, JSON.stringify(rule));
  return "on";
}

export async function disableAlerts(): Promise<void> {
  const worker = await navigator.serviceWorker.getRegistration("/sw.js");
  const subscription = await worker?.pushManager.getSubscription();
  if (subscription) {
    await post("unsubscribe", { endpoint: subscription.endpoint });
    await subscription.unsubscribe();
  }
  localStorage.removeItem(KEY);
}
