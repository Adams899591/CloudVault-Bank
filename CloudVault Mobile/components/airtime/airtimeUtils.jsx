const withCommas = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// 1296150 -> "₦1,296,150.00"
export const money = (n) => {
  const [whole, dec] = (Number(n) || 0).toFixed(2).split(".");
  return "₦" + withCommas(whole) + "." + dec;
};

// "2000" -> "2,000"
export const groupDigits = (digits) => (digits ? withCommas(Number(digits)) : "");

// keeps digits only, at most 11 ("0810 123-4567" -> "08101234567")
export const cleanPhone = (text) => String(text || "").replace(/\D/g, "").slice(0, 11);

// "08101234567" -> "0810 123 4567"
export const formatPhone = (digits) => {
  const d = String(digits || "");
  return [d.slice(0, 4), d.slice(4, 7), d.slice(7, 11)].filter(Boolean).join(" ");
};

// a new random key for every purchase attempt, so one tap can never be charged twice
export const makeKey = () =>
  "air-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);