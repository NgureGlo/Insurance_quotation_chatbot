import { useState } from "react";
import Icon from "./Icon";
import StatusPill from "./StatusPill";
import { downloadQuotationPdf } from "../utils/pdf";
import { formatMoney, formatNumber } from "../utils/format";
import { useSettings } from "../services/settings";
import { useQuotations } from "../services/quotations";

function Row({ label, value }) {
  return (
    <div className="summary-row">
      <span>{label}</span>
      <strong>{value || value === 0 ? value : "—"}</strong>
    </div>
  );
}

function QuoteSummary({ session, onReset }) {
  const settings = useSettings();
  const quotations = useQuotations();
  const [pdfError, setPdfError] = useState("");

  const saved = quotations.find((item) => item.id === session.quoteId);
  const result = session.result;
  const breakdown = result?.quote?.breakdown;

  const status = result
    ? result.quote.status
    : saved
    ? "In Progress"
    : "Not Started";

  const download = async () => {
    setPdfError("");
    try {
      await downloadQuotationPdf(saved, settings.companyName);
    } catch (error) {
      setPdfError(error.message || "Could not generate the PDF.");
    }
  };

  const inProgress = Boolean(saved) && !result;

  const confirmReset = () => {
    if (
      inProgress &&
      !window.confirm("Discard the quotation in progress and start again?")
    ) {
      return;
    }
    onReset();
  };

  const view = saved || {};

  return (
    <aside className="quote-summary">
      <div className="quote-summary-header">
        <h2>Quote Summary</h2>
        <StatusPill status={status} />
      </div>

      <div className="summary-card">
        <Row label="Insured" value={view.insured} />
        <Row label="Reinsured" value={view.reinsured} />
        <Row label="Broker" value={view.broker} />
        <Row label="Profession" value={view.profession} />
        <Row label="Partners" value={formatNumber(view.partners)} />
        <Row label="Qualified assistants" value={formatNumber(view.qualified)} />
        <Row label="Unqualified assistants" value={formatNumber(view.unqualified)} />
        <Row label="Other staff" value={formatNumber(view.other)} />
        <Row label="Annual fees" value={view.annualFees != null ? formatMoney(view.annualFees) : null} />
        <Row label="Limit of indemnity" value={view.indemnity != null ? formatMoney(view.indemnity) : null} />
      </div>

      <div className="premium-card">
        <p>Total Premium</p>
        <h3>{breakdown ? formatMoney(breakdown.total_premium) : "—"}</h3>

        {breakdown && (
          <div className="premium-breakdown">
            <Row label="Basic premium" value={formatMoney(breakdown.basic_premium)} />
            <Row label="Levies (0.45%)" value={formatMoney(breakdown.levies)} />
            <Row label="Stamp duty" value={formatMoney(breakdown.stamp_duty)} />
          </div>
        )}

        {result && result.quote.status !== "Quoted" && (
          <p className="premium-note">{result.quote.reason}</p>
        )}

        {!result && (
          <p className="premium-note">
            The premium appears once all details have been provided.
          </p>
        )}
      </div>

      {pdfError && <p className="form-error">{pdfError}</p>}

      <div className="summary-actions">
        {result?.quote.status === "Quoted" && saved && (
          <button className="primary-btn" onClick={download}>
            <Icon name="download" size={16} /> Download PDF
          </button>
        )}
        <button className="secondary-btn" onClick={confirmReset}>
          <Icon name="refresh" size={16} /> New Quotation
        </button>
      </div>
    </aside>
  );
}

export default QuoteSummary;
