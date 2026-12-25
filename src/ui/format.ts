import { useEffect, useState } from "react";

const dollars = new Intl.NumberFormat("en", { style: "currency", currency: "USD" });
export const money = (value: number) => dollars.format(value);
export const date = (time: number) => new Date(time).toLocaleDateString("en", { dateStyle: "medium" });
export const clock = (time: number) => new Date(time).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });

export function ago(time: number, now: number): string {
  const minutes = Math.floor((now - time) / 60_000);
  if (minutes < 1) return "Now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
}

export function duration(seconds: number | null): string {
  if (seconds === null) return "–";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
  return `${(seconds / 3600).toFixed(1)}h`;
}

export const timer = (milliseconds: number) => {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

/** The current time, updated at the given pace. */
export function useNow(every = 1000): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(interval);
  }, [every]);
  return now;
}
