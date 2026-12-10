const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// "08:12 PM"
export const timeLabel = (iso) => {
  const d = new Date(iso);
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, "0");
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${String(h).padStart(2, "0")}:${m} ${ap}`;
};

// "Dec 8, 2026 • 08:12 PM"
export const dateTimeLabel = (iso) => {
  const d = new Date(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()} • ${timeLabel(iso)}`;
};

// "Today", "Yesterday" or "Dec 6, 2026"
export const dayLabel = (iso) => {
  const d = new Date(iso);
  const now = new Date();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);

  if (sameDay(d, now)) return "Today";
  if (sameDay(d, yesterday)) return "Yesterday";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};

// groups a flat list (newest first) into [{ title, data }]
export const groupByDay = (list) => {
  const sections = [];
  list.forEach((n) => {
    const title = dayLabel(n.created_at);
    const last = sections[sections.length - 1];
    if (last && last.title === title) last.data.push(n);
    else sections.push({ title, data: [n] });
  });
  return sections;
};

// icon and colour for each kind of notification
export const ICONS = {
  airtime: { name: "cellphone", color: "#34e6a0" },
  data: { name: "wifi", color: "#4aa8ff" },
  credit: { name: "arrow-down-left", color: "#34e6a0" },
  debit: { name: "arrow-up-right", color: "#ffb36b" },
  security: { name: "shield-check-outline", color: "#f5c84c" },
  default: { name: "bell-outline", color: "#ffffff" },
};