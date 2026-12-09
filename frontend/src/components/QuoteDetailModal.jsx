import { useState } from "react";
import Icon from "./Icon";
import StatusPill from "./StatusPill";
import { downloadQuotationPdf } from "../utils/pdf";
import { formatDate, formatMoney, formatNumber } from "../utils/format";
import { useSettings } from "../services/settings";

function Row({ label, value }) {
  return (
    <div className="summary-row">
      <span>{label}</span>
      <strong>{value || value === 0 ? value : "—"}</strong>
    </div>
  );
}

function QuoteDetailModal({ quotation, onClose, onDelete }) {
  const settings = useSettings();
  const [error, setError] = useState("");
  const breakdown = quotation.quote?.breakdown;

  const download = async () => {
    setError("");
    try {
      await downloadQuotationPdf(quotation, settings.companyName);
    } catch (err) {
      setError(err.message || "Could not generate the PDF.");
    }
  };

  const remove = () => {
    if (window.confirm(`Delete quotation ${quotation.reference}? This cannot be undone.`)) {
      onDelete(quotation.id);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Quotation ${quotation.reference}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>{quotation.reference}</h2>
            <p>Created {formatDate(quotation.createdAt)}</p>
          </div>
          <StatusPill status={quotation.status} />
        </div>

        <div className="modal-body">
          <div className="detail-grid">
            <Row label="Insured" value={quotation.insured} />
            <Row label="Reinsured" value={quotation.reinsured} />
            <Row label="Broker" value={quotation.broker} />
            <Row label="Profession" value={quotation.profession} />
            <Row label="Partners" value={formatNumber(quotation.partners)} />
            <Row label="Qualified assistants" value={formatNumber(quotation.qualified)} />
            <Row label="Unqualified assistants" value={formatNumber(quotation.unqualified)} />
            <Row label="Other staff" value={formatNumber(quotation.other)} />
            <Row label="Annual fees" value={quotation.annualFees != null ? formatMoney(quotation.annualFees) : null} />
            <Row label="Limit of indemnity" value={quotation.indemnity != null ? formatMoney(quotation.indemnity) : null} />
          </div>

          {breakdown ? (
            <div className="premium-card">
              <Row label="Staff fee" value={formatMoney(breakdown.staff_fee)} />
              <Row label="Annual fee" value={formatMoney(breakdown.annual_fee)} />
              <Row label="A" value={formatMoney(breakdown.A)} />
              <Row label="B (limit loading)" value={formatMoney(breakdown.B)} />
              <Row label="C (profession)" value={formatMoney(breakdown.C)} />
              <Row label="Basic premium" value={formatMoney(breakdown.basic_premium)} />
              <Row label="Levies" value={formatMoney(breakdown.levies)} />
              <Row label="Stamp duty" value={formatMoney(breakdown.stamp_duty)} />
              <Row label="Total premium" value={formatMoney(breakdown.total_premium)} />
            </div>
          ) : (
            <p className="premium-note">
              {quotation.reason || "This quotation has not been completed yet."}
            </p>
          )}

          {error && <p className="form-error">{error}</p>}
        </div>

        <div className="modal-footer">
          <button className="danger-btn" onClick={remove}>Delete</button>
          {breakdown && (
            <button className="primary-btn" onClick={download}>
              <Icon name="download" size={16} /> Download PDF
            </button>
          )}
          <button className="secondary-btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

export default QuoteDetailModal;
