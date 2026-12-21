import type { Level, PaymentChannel, RoomType } from "./types";

const money = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  currencyDisplay: "code",
  maximumFractionDigits: 0,
});

export const ghs = (n: number) => money.format(n).replace(/\u00a0/g, " ");

const num = new Intl.NumberFormat("en-GH");
export const fmtNum = (n: number) => num.format(n);

export const pct = (part: number, whole: number) =>
  whole === 0 ? "0%" : `${((part / whole) * 100).toFixed(1)}%`;

/** The hall runs on Ghana time (GMT, no daylight saving). */
export const HALL_TZ = "Africa/Accra";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: HALL_TZ,
});
const dateOnly = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: HALL_TZ,
});
const timeOnly = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: HALL_TZ,
});

export const fmtDateTime = (t: number) => dateTime.format(t);
export const fmtDate = (t: number) => dateOnly.format(t);
export const fmtTime = (t: number) => timeOnly.format(t);

export function timeAgo(t: number, now: number) {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export function splitDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

export function fmtDuration(ms: number) {
  const { days, hours, minutes, seconds } = splitDuration(ms);
  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

/** Coarse length of stay, e.g. "50m" or "3h 24m". */
export function fmtStay(ms: number) {
  const { days, hours, minutes } = splitDuration(ms);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(1, minutes)}m`;
}

export const roomTypeLabel = (t: RoomType) => `${t} in 1`;
export const levelLabel = (l: Level) => `Level ${l}`;

export const CHANNEL_LABEL: Record<PaymentChannel, string> = {
  momo: "Mobile Money",
  card: "Card",
  bank: "Bank",
  manual: "Manual",
};

/** For `<input type="datetime-local">`, in hall time (GMT). */
export function toLocalInput(t: number) {
  return new Date(t).toISOString().slice(0, 16);
}
export function fromLocalInput(v: string) {
  return Date.parse(`${v}:00Z`);
}
