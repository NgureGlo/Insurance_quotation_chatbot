const PURPLE = [39, 26, 98];
const GREY = [110, 114, 133];

const money = (value) =>
  `KSh ${Number(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

// jsPDF is large, so it is only loaded when a PDF is requested.
export async function downloadQuotationPdf(quotation, companyName = "QuoteEase") {
  const breakdown = quotation.quote?.breakdown;

  if (!breakdown) {
    throw new Error("Only quoted quotations can be exported to PDF.");
  }

  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const left = 18;
  const right = 192;
  let y = 20;

  const line = (label, value, options = {}) => {
    doc.setFont("helvetica", options.bold ? "bold" : "normal");
    doc.setFontSize(options.size || 10);
    doc.setTextColor(...(options.muted ? GREY : [32, 36, 58]));
    doc.text(label, left, y);
    if (value !== undefined) doc.text(String(value), right, y, { align: "right" });
    y += options.gap || 6.5;
  };

  const section = (title) => {
    y += 3;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...PURPLE);
    doc.text(title, left, y);
    y += 2;
    doc.setDrawColor(220, 220, 232);
    doc.line(left, y, right, y);
    y += 7;
  };

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...PURPLE);
  doc.text(companyName, left, y);
  doc.setFontSize(9);
  doc.setTextColor(...GREY);
  doc.text("Professional Indemnity Quotation", right, y, { align: "right" });
  y += 12;

  line("Reference", quotation.reference);
  line("Date", new Date(quotation.createdAt).toLocaleDateString("en-GB"));
  line("Reinsured", quotation.reinsured);
  line("Broker", quotation.broker);
  line("Insured", quotation.insured);
  line("Profession", quotation.profession);

  section("Risk details");
  line("Partners / principals", quotation.partners);
  line("Qualified assistants", quotation.qualified);
  line("Unqualified assistants", quotation.unqualified);
  line("Other staff", quotation.other);
  line("Annual fees", money(quotation.annualFees));
  line("Limit of indemnity", money(quotation.indemnity));

  section("Premium");
  line("Staff fee", money(breakdown.staff_fee));
  line(
    `Annual fee (${Number(breakdown.annual_fee_rate)}% of annual fees)`,
    money(breakdown.annual_fee)
  );
  line("A - staff fee plus annual fee", money(breakdown.A), { bold: true });
  line(
    `B - limit of indemnity loading (${Number(breakdown.limit_loading)}% of A)`,
    money(breakdown.B)
  );
  line(
    `C - profession category (${Number(breakdown.profession_factor)}% of B)`,
    money(breakdown.C)
  );
  line("Basic premium (A + B + C)", money(breakdown.basic_premium), { bold: true });
  line("Levies (0.45%)", money(breakdown.levies));
  line("Stamp duty", money(breakdown.stamp_duty));
  y += 1;
  line("TOTAL PREMIUM PAYABLE", money(breakdown.total_premium), {
    bold: true,
    size: 12,
    gap: 9,
  });

  section("Conditions");
  const conditions = quotation.quote.conditions || {};
  [
    `Basis: ${conditions.basis || "Claims made"}; policy period ${
      conditions.policy_period || "12 months"
    }`,
    `Excess: 1% of the limit of indemnity (minimum KSh 12,000); ${money(
      conditions.excess || 12000
    )} applies`,
    "Costs and expenses are inclusive of the limit of indemnity",
    "Annual aggregate limit equals the limit of indemnity",
  ].forEach((text) => line(text, undefined, { muted: true, size: 9, gap: 5.5 }));

  y += 4;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9);
  doc.setTextColor(...GREY);
  doc.text(
    doc.splitTextToSize(
      "This is a draft quotation only. No cover is given and terms are " +
        "subject to underwriter review and the insured's audited accounts.",
      right - left
    ),
    left,
    y
  );

  doc.save(`${quotation.reference}.pdf`);
}
