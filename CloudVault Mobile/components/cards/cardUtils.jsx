// ₦1,250,000
export const naira = (n) =>
  "₦" + String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// "5399123412344321" -> "5399 1234 1234 4321"
export const groupNumber = (num) =>
  String(num || "")
    .replace(/\s+/g, "")
    .replace(/(.{4})/g, "$1 ")
    .trim();