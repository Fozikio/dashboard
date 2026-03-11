import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Parse a timestamp that may be an ISO string or a Firestore {_seconds, _nanoseconds} object */
function parseTimestamp(timestamp: unknown): number {
  if (typeof timestamp === "string") return new Date(timestamp).getTime();
  if (timestamp && typeof timestamp === "object" && "_seconds" in timestamp) {
    return (timestamp as { _seconds: number })._seconds * 1000;
  }
  return NaN;
}

/** Format a timestamp to relative time (e.g., "3m ago", "2h ago") */
export function timeAgo(timestamp: string | unknown): string {
  const now = Date.now();
  const then = parseTimestamp(timestamp);
  if (isNaN(then)) return "";
  const diff = Math.floor((now - then) / 1000);

  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(then).toLocaleDateString();
}

/** Format a timestamp to short date-time */
export function formatDateTime(timestamp: string | unknown): string {
  const ms = parseTimestamp(timestamp);
  if (isNaN(ms)) return "";
  return new Date(ms).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Truncate text to a max length with ellipsis */
export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 1) + "\u2026";
}
