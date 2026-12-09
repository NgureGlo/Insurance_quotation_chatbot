import { createStore } from "./store";

export const STATUS = {
  PENDING: "Pending",
  QUOTED: "Quoted",
  REFERRED: "Referred",
  DECLINED: "Declined",
};

const store = createStore("quoteease.quotations", []);

export const useQuotations = () => store.use();

const toNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isNaN(number) ? null : number;
};

const toText = (value) =>
  typeof value === "string" && value.trim() ? value.trim() : "";

// Rasa slot names -> quotation fields.
export function slotsToFields(slots = {}) {
  return {
    insured: toText(slots.name_insured),
    reinsured: toText(slots.name_reinsured),
    broker: toText(slots.name_broker),
    profession: toText(slots.business_profession),
    partners: toNumber(slots.number_partners_principal),
    qualified: toNumber(slots.number_qualified_assistants),
    unqualified: toNumber(slots.number_unqualified_assistants),
    other: toNumber(slots.number_other_staff),
    annualFees: toNumber(slots.annual_fees),
    indemnity: toNumber(slots.indemnity_amount),
  };
}

const hasContent = (fields) =>
  Boolean(fields.insured || fields.profession || fields.reinsured || fields.broker);

function nextReference(list, now = new Date()) {
  const year = now.getFullYear();
  const pattern = new RegExp(`^QE-${year}-(\\d+)$`);

  const highest = list.reduce((max, item) => {
    const match = pattern.exec(item.reference);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);

  return `QE-${year}-${String(highest + 1).padStart(3, "0")}`;
}

function write(id, changes) {
  store.set((list) => {
    const index = list.findIndex((item) => item.id === id);
    const now = new Date().toISOString();

    if (index === -1) {
      return [
        {
          id,
          reference: nextReference(list),
          createdAt: now,
          updatedAt: now,
          status: STATUS.PENDING,
          quote: null,
          totalPremium: null,
          reason: null,
          ...changes,
        },
        ...list,
      ];
    }

    const next = [...list];
    next[index] = { ...list[index], ...changes, updatedAt: now };
    return next;
  });
}

// Saves a work-in-progress quotation; finished quotations are never overwritten.
export function upsertDraft(id, fields) {
  if (!hasContent(fields)) return;

  const existing = store.get().find((item) => item.id === id);
  if (existing && existing.status !== STATUS.PENDING) return;

  write(id, fields);
}

export function completeQuotation(id, inputs, quote) {
  const fields = slotsToFields(inputs);
  const total = quote.breakdown ? toNumber(quote.breakdown.total_premium) : null;

  write(id, {
    ...fields,
    profession: quote.profession || fields.profession,
    status: quote.status,
    quote,
    totalPremium: total,
    reason: quote.reason || null,
  });
}

export function deleteQuotation(id) {
  store.set((list) => list.filter((item) => item.id !== id));
}

export function clearQuotations() {
  store.set([]);
}

export function getStats(list) {
  const count = (status) => list.filter((item) => item.status === status).length;
  const quoted = list.filter((item) => item.status === STATUS.QUOTED);
  const totalPremium = quoted.reduce(
    (sum, item) => sum + (item.totalPremium || 0),
    0
  );

  return {
    total: list.length,
    pending: count(STATUS.PENDING) + count(STATUS.REFERRED),
    completed: quoted.length,
    declined: count(STATUS.DECLINED),
    totalPremium,
    averagePremium: quoted.length ? totalPremium / quoted.length : 0,
  };
}
