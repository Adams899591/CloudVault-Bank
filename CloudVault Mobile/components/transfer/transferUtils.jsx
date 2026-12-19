export { money, groupDigits, makeKey } from "../airtime/airtimeUtils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const MINT = "#34e6a0";
export const AMBER = "#ffb36b";
export const RED = "#ff6b6b";

/* quick amount buttons: each tap adds to what is typed */
export const QUICK = [5000, 10000, 20000, 50000];

/* "2026-11-28T09:42:00+01:00" -> "Nov 28, 2026" */
export const shortDate = (iso) => {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};

/* 600 -> "10:00" */
export const mmss = (seconds) => {
  const s = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};