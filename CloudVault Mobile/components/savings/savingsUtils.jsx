export { money, groupDigits, makeKey } from "../airtime/airtimeUtils";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const MONTH_NAMES = MONTHS_LONG;

export const MINT = "#34e6a0";
export const AMBER = "#ffb36b";
export const RED = "#ff6b6b";

/* the pictures a plan can have (MaterialCommunityIcons names) */
export const ICONS = [
  { key: "piggy-bank-outline", label: "Savings", color: "#34e6a0" },
  { key: "gift-outline", label: "Gift", color: "#ff8fb1" },
  { key: "airplane", label: "Travel", color: "#6fd0ff" },
  { key: "home-outline", label: "Home", color: "#f5c84c" },
  { key: "school-outline", label: "School", color: "#b79cff" },
  { key: "car-outline", label: "Car", color: "#ff9f5c" },
  { key: "cellphone", label: "Gadget", color: "#5cd6c8" },
  { key: "shield-check-outline", label: "Emergency", color: "#7dffb0" },
];

export const iconColor = (key) => ICONS.find((i) => i.key === key)?.color || MINT;

export const SUGGESTIONS = ["December money", "Birthday", "Rent", "Emergency fund", "New phone"];

export const FREQUENCIES = [
  { key: "daily", label: "Daily" },
  { key: "weekly", label: "Weekly" },
  { key: "monthly", label: "Monthly" },
];

export const freqAdverb = (f) => ({ daily: "daily", weekly: "weekly", monthly: "monthly" }[f] || f);
export const freqUnit = (f) => ({ daily: "day", weekly: "week", monthly: "month" }[f] || f);

/* "2026-12-15" or a full ISO time -> "15 Dec 2026" */
export const dateLabel = (value) => {
  if (!value) return "";
  const d = parse(value);
  if (!d) return "";
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

/* "Today", "Tomorrow", "In 3 days", then "15 Dec" */
export const whenLabel = (value) => {
  const d = parse(value);
  if (!d) return "";
  const days = Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 7) return `In ${days} days`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/* a "2026-12-15" text is read as a local day (not shifted by the time zone) */
export const parse = (value) => {
  if (!value) return null;
  if (value instanceof Date) return value;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

export const ymd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/* how many deposits fit between two days */
export const countDeposits = (start, end, frequency) => {
  if (!start || !end || end <= start) return 0;
  const days = Math.round((startOfDay(end) - startOfDay(start)) / 86400000);
  if (frequency === "daily") return days + 1;
  if (frequency === "weekly") return Math.floor(days / 7) + 1;
  const months = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
  return Math.max(1, months + (end.getDate() >= start.getDate() ? 1 : 0));
};

/* "₦5,000 monthly" */
export const everyLabel = (amount, frequency, fmt) => `${fmt(amount)} ${freqAdverb(frequency)}`;

export const STATUS_LOOK = {
  active: { label: "Active", color: MINT },
  paused: { label: "Paused", color: AMBER },
  completed: { label: "Completed", color: "#6fd0ff" },
  cancelled: { label: "Cancelled", color: "rgba(255,255,255,0.55)" },
};