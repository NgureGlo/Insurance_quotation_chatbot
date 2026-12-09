import Header from "../components/Header";
import StatCard from "../components/StatCard";
import StatusPill from "../components/StatusPill";
import { getStats, useQuotations } from "../services/quotations";
import { formatDate, formatMoney } from "../utils/format";

function Dashboard({ setActivePage, openQuotation }) {
  const quotations = useQuotations();
  const stats = getStats(quotations);
  const recent = quotations.slice(0, 5);

  return (
    <>
      <Header
        title="Overview"
        subtitle="A summary of your quotation activity."
      >
        <button className="primary-btn" onClick={() => setActivePage("quotation")}>
          New Quotation
        </button>
      </Header>

      <div className="stats-grid">
        <StatCard label="Total Quotations" value={stats.total} note="All time" />
        <StatCard label="Pending" value={stats.pending} note="In progress or referred" />
        <StatCard label="Completed" value={stats.completed} note="Quoted" />
        <StatCard label="Declined" value={stats.declined} note="Outside appetite" />
        <StatCard
          label="Total Premium"
          value={formatMoney(stats.totalPremium)}
          note="Quoted business"
        />
      </div>

      <section className="panel">
        <div className="panel-header">
          <h2>Recent Quotations</h2>
          <button className="link-btn" onClick={() => setActivePage("history")}>
            View all
          </button>
        </div>

        {recent.length === 0 ? (
          <p className="empty-state">
            No quotations yet. Start a new quotation to see it here.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Insured</th>
                  <th>Profession</th>
                  <th>Date</th>
                  <th>Premium</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((item) => (
                  <tr
                    key={item.id}
                    className="clickable"
                    onClick={() => openQuotation(item.id)}
                  >
                    <td>{item.reference}</td>
                    <td>{item.insured || "—"}</td>
                    <td>{item.profession || "—"}</td>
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
    </>
  );
}

export default Dashboard;
