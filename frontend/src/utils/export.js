import { escapeCsv } from "./format";

const COLUMNS = [
  ["Reference", (q) => q.reference],
  ["Date", (q) => q.createdAt],
  ["Status", (q) => q.status],
  ["Insured", (q) => q.insured],
  ["Reinsured", (q) => q.reinsured],
  ["Broker", (q) => q.broker],
  ["Profession", (q) => q.profession],
  ["Partners", (q) => q.partners],
  ["Qualified assistants", (q) => q.qualified],
  ["Unqualified assistants", (q) => q.unqualified],
  ["Other staff", (q) => q.other],
  ["Annual fees", (q) => q.annualFees],
  ["Limit of indemnity", (q) => q.indemnity],
  ["Basic premium", (q) => q.quote?.breakdown?.basic_premium],
  ["Levies", (q) => q.quote?.breakdown?.levies],
  ["Stamp duty", (q) => q.quote?.breakdown?.stamp_duty],
  ["Total premium", (q) => q.totalPremium],
  ["Note", (q) => q.reason],
];

export function quotationsToCsv(quotations) {
  const header = COLUMNS.map(([label]) => escapeCsv(label)).join(",");
  const rows = quotations.map((quotation) =>
    COLUMNS.map(([, read]) => escapeCsv(read(quotation))).join(",")
  );

  return [header, ...rows].join("\r\n");
}
