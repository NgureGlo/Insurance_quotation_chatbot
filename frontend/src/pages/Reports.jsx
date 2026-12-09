import { useMemo, useState } from "react";
import Header from "../components/Header";
import StatCard from "../components/StatCard";
import { STATUS, getStats, useQuotations } from "../services/quotations";
import { quotationsToCsv } from "../utils/export";
import { downloadFile, formatMoney } from "../utils/format";

const PERIODS = [
  ["all", "All time"],
  ["30", "Last 30 days"],
  ["90", "Last 90 days"],
  ["365", "Last 12 months"],
];

function BarList({ rows, format }) {
  const max = Math.max(...rows.map((row) => row.value), 0);

  if (rows.length === 0) return <p className="empty-state">No data for this period.</p>;

  return (
    <ul className="bar-list">
      {rows.map((row) => (
        <li key={row.label}>
          <div className="bar-label">
            <span>{row.label}</span>
            <strong>{format(row.value)}</strong>
          </div>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{ width: `${max ? (row.value / max) * 100 : 0}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function groupSum(items, keyOf, valueOf) {
  const map = new Map();
  items.forEach((item) => {
    const key = keyOf(item) || "Unspecified";
    map.set(key, (map.get(key) || 0) + valueOf(item));
  });
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

function Reports() {
  const all = useQuotations();
  const [period, setPeriod] = useState("all");
  const [now] = useState(Date.now);

  const quotations = useMemo(() => {
    if (period === "all") return all;
    const cutoff = now - Number(period) * 86400000;
    return all.filter((item) => new Date(item.createdAt).getTime() >= cutoff);
  }, [all, period, now]);

  const stats = getStats(quotations);
  const quoted = quotations.filter((item) => item.status === STATUS.QUOTED);
  const premium = (item) => item.totalPremium || 0;

  const byStatus = Object.values(STATUS).map((label) => ({
    label,
    value: quotations.filter((item) => item.status === label).length,
  }));

  const byProfession = groupSum(quoted, (item) => item.profession, premium);
  const byBroker = groupSum(quoted, (item) => item.broker, premium);
  const byMonth = groupSum(
    quoted,
    (item) => item.createdAt.slice(0, 7),
    premium
  ).sort((a, b) => a.label.localeCompare(b.label));

  const exportCsv = () =>
    downloadFile("quotation-report.csv", quotationsToCsv(quotations), "text/csv;charset=utf-8");

  return (
    <>
      <Header
        title="Reports"
        subtitle="Quotation and premium analytics."
      >
        <select
          value={period}
          onChange={(event) => setPeriod(event.target.value)}
          aria-label="Report period"
        >
          {PERIODS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <button className="secondary-btn" onClick={exportCsv} disabled={quotations.length === 0}>
          Export CSV
        </button>
      </Header>

      <div className="stats-grid">
        <StatCard label="Quotations" value={stats.total} note="In period" />
        <StatCard label="Quoted" value={stats.completed} note="Completed" />
        <StatCard label="Total Premium" value={formatMoney(stats.totalPremium)} note="Quoted business" />
        <StatCard label="Average Premium" value={formatMoney(stats.averagePremium)} note="Per quoted quotation" />
        <StatCard
          label="Conversion"
          value={stats.total ? `${Math.round((stats.completed / stats.total) * 100)}%` : "—"}
          note="Quoted / total"
        />
      </div>

      <div className="report-grid">
        <section className="panel">
          <h2>Quotations by status</h2>
          <BarList rows={byStatus} format={(v) => v} />
        </section>
        <section className="panel">
          <h2>Premium by profession</h2>
          <BarList rows={byProfession} format={formatMoney} />
        </section>
        <section className="panel">
          <h2>Premium by month</h2>
          <BarList rows={byMonth} format={formatMoney} />
        </section>
        <section className="panel">
          <h2>Premium by broker</h2>
          <BarList rows={byBroker} format={formatMoney} />
        </section>
      </div>
    </>
  );
}

export default Reports;
