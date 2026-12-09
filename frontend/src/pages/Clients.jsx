import { useState } from "react";
import Header from "../components/Header";
import {
  CLIENT_TYPES,
  deleteClient,
  saveClient,
  useClients,
  validateClient,
} from "../services/clients";
import { useQuotations } from "../services/quotations";
import { formatDate } from "../utils/format";

const EMPTY = { name: "", type: CLIENT_TYPES[0], email: "", phone: "", notes: "" };

function Clients() {
  const clients = useClients();
  const quotations = useQuotations();
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [search, setSearch] = useState("");

  const countFor = (name) =>
    quotations.filter(
      (q) =>
        [q.insured, q.reinsured, q.broker].some(
          (value) => value && value.toLowerCase() === name.toLowerCase()
        )
    ).length;

  const change = (field) => (event) =>
    setForm({ ...form, [field]: event.target.value });

  const cancel = () => {
    setForm(EMPTY);
    setEditingId(null);
    setErrors({});
  };

  const submit = (event) => {
    event.preventDefault();
    const found = validateClient(form, clients, editingId);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    saveClient(form, editingId);
    cancel();
  };

  const edit = (client) => {
    setEditingId(client.id);
    setErrors({});
    setForm({ ...EMPTY, ...client });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = (client) => {
    if (window.confirm(`Delete client "${client.name}"?`)) {
      deleteClient(client.id);
      if (editingId === client.id) cancel();
    }
  };

  const term = search.trim().toLowerCase();
  const visible = clients.filter((client) =>
    [client.name, client.email, client.phone, client.type]
      .join(" ")
      .toLowerCase()
      .includes(term)
  );

  return (
    <>
      <Header
        title="Clients"
        subtitle="Register and manage insureds, brokers and reinsured parties."
      />

      <section className="panel">
        <h2>{editingId ? "Edit client" : "Register client"}</h2>

        <form className="form-grid" onSubmit={submit} noValidate>
          <label>
            Name *
            <input value={form.name} onChange={change("name")} maxLength={120} />
            {errors.name && <span className="form-error">{errors.name}</span>}
          </label>
          <label>
            Type
            <select value={form.type} onChange={change("type")}>
              {CLIENT_TYPES.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          <label>
            Email
            <input type="email" value={form.email} onChange={change("email")} maxLength={120} />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </label>
          <label>
            Phone
            <input value={form.phone} onChange={change("phone")} maxLength={20} />
            {errors.phone && <span className="form-error">{errors.phone}</span>}
          </label>
          <label className="full">
            Notes
            <textarea rows={2} value={form.notes} onChange={change("notes")} maxLength={300} />
          </label>

          <div className="form-actions full">
            <button type="submit" className="primary-btn">
              {editingId ? "Save changes" : "Add client"}
            </button>
            {editingId && (
              <button type="button" className="secondary-btn" onClick={cancel}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="panel">
        <div className="panel-header">
          <h2>All clients ({clients.length})</h2>
          <input
            type="search"
            placeholder="Search clients..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search clients"
          />
        </div>

        {visible.length === 0 ? (
          <p className="empty-state">
            {clients.length === 0 ? "No clients registered yet." : "No clients match your search."}
          </p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Quotations</th>
                  <th>Added</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((client) => (
                  <tr key={client.id}>
                    <td>{client.name}</td>
                    <td>{client.type}</td>
                    <td>{client.email || "—"}</td>
                    <td>{client.phone || "—"}</td>
                    <td>{countFor(client.name)}</td>
                    <td>{formatDate(client.createdAt)}</td>
                    <td className="row-actions">
                      <button className="link-btn" onClick={() => edit(client)}>Edit</button>
                      <button className="link-btn danger" onClick={() => remove(client)}>Delete</button>
                    </td>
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

export default Clients;
