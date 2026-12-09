import { useMemo, useState } from "react";
import Header from "../components/Header";
import StatusPill from "../components/StatusPill";
import QuoteDetailModal from "../components/QuoteDetailModal";
import {
  STATUS,
  deleteQuotation,
  useQuotations,
} from "../services/quotations";
import { quotationsToCsv } from "../utils/export";
import { downloadFile, formatDate, formatMoney } from "../utils/format";

function QuoteHistory({ selectedId, setSelectedId }) {
  const quotations = useQuotations();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const start = from ? new Date(`${from}T00:00:00`) : null;
    const end = to ? new Date(`${to}T23:59:59.999`) : null;

    return quotations.filter((item) => {
      if (status !== "All" && item.status !== status) return false;

      const created = new Date(item.createdAt);
      if (start && created < start) return false;
      if (end && created > end) return false;

      if (!term) return true;

      return [item.reference, item.insured, item.reinsured, item.broker, item.profession]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [quotations, search, status, from, to]);

  const selected = quotations.find((item) => item.id === selectedId);
  const filtersActive = search || status !== "All" || from || to;

  const clearFilters = () => {
    setSearch("");
    setStatus("All");
    setFrom("");
    setTo("");
  };

  const exportCsv = () =>
    downloadFile("quotations.csv", quotationsToCsv(filtered), "text/csv;charset=utf-8");

  return (
    <>
      <Header
        title="Quotations"
        subtitle="Search, filter and review every quotation."
      >
        <button className="secondary-btn" onClick={exportCsv} disabled={filtered.length === 0}>
          Export CSV
        </button>
      </Header>

      <section className="panel">
        <div className="filters">
          <input
            type="search"
            placeholder="Search reference, insured, broker..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search quotations"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter by status"
          >
            <option>All</option>
            {Object.values(STATUS).map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <label>
            From
            <input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
          </label>
          <label>
            To
            <input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
          </label>
          {filtersActive && (
            <button className="link-btn" onClick={clearFilters}>Clear</button>
          )}
        </div>

        {filtered.length === 0 ? (
          <p className="empty-state">
            {quotations.length === 0
              ? "No quotations saved yet."
              : "No quotations match your filters."}
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Insured</th>
                  <th>Profession</th>
                  <th>Broker</th>
                  <th>Date</th>
                  <th>Premium</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    className="clickable"
                    tabIndex={0}
                    onClick={() => setSelectedId(item.id)}
                    onKeyDown={(event) => event.key === "Enter" && setSelectedId(item.id)}
                  >
                    <td>{item.reference}</td>
                    <td>{item.insured || "—"}</td>
                    <td>{item.profession || "—"}</td>
                    <td>{item.broker || "—"}</td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>{formatMoney(item.totalPremium)}</td>
                    <td><StatusPill status={item.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <QuoteDetailModal
          quotation={selected}
          onClose={() => setSelectedId(null)}
          onDelete={(id) => {
            deleteQuotation(id);
            setSelectedId(null);
          }}
        />
      )}
    </>
  );
}

export default QuoteHistory;
