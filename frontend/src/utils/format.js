export const CURRENCY = "KSh";

const isEmpty = (value) =>
  value === null ||
  value === undefined ||
  value === "" ||
  Number.isNaN(Number(value));

export function formatMoney(value, currency = CURRENCY) {
  if (isEmpty(value)) return "—";

  return `${currency} ${Number(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumber(value) {
  if (isEmpty(value)) return "—";
  return Number(value).toLocaleString("en-US");
}

export function formatDate(iso) {
  if (!iso) return "—";

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatPercent(value) {
  if (isEmpty(value)) return "—";
  return `${Number(value)}%`;
}

export function escapeCsv(value) {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
