import { useState } from "react";
import Header from "../components/Header";
import {
  getSettings,
  saveSettings,
  useSettings,
  validateSettings,
} from "../services/settings";
import { clearQuotations, useQuotations } from "../services/quotations";
import { clearClients, useClients } from "../services/clients";
import { checkConnection } from "../services/rasaAPI";
import { downloadFile } from "../utils/format";

function Settings() {
  const current = useSettings();
  const quotations = useQuotations();
  const clients = useClients();
  const [form, setForm] = useState(current);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [connection, setConnection] = useState("");

  const change = (field) => (event) => {
    setForm({ ...form, [field]: event.target.value });
    setMessage("");
  };

  const submit = (event) => {
    event.preventDefault();
    const found = validateSettings(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    saveSettings({
      ...form,
      userName: form.userName.trim(),
      userEmail: form.userEmail.trim(),
      companyName: form.companyName.trim(),
      rasaUrl: form.rasaUrl.trim().replace(/\/+$/, ""),
    });
    setMessage("Settings saved.");
  };

  const testConnection = async () => {
    const found = validateSettings(form);
    if (found.rasaUrl) {
      setErrors({ rasaUrl: found.rasaUrl });
      return;
    }
    // The connection check reads the saved URL, so save it first.
    saveSettings({ ...getSettings(), rasaUrl: form.rasaUrl.trim().replace(/\/+$/, "") });
    setConnection("Testing...");
    setConnection((await checkConnection()) ? "Connected to Rasa." : "Could not reach Rasa at this URL.");
  };

  const exportData = () =>
    downloadFile(
      "quoteease-data.json",
      JSON.stringify({ settings: getSettings(), quotations, clients }, null, 2),
      "application/json"
    );

  const clearAll = () => {
    if (
      window.confirm(
        "Delete ALL quotations and clients stored in this browser? This cannot be undone."
      )
    ) {
      clearQuotations();
      clearClients();
      setMessage("All quotation and client data cleared.");
    }
  };

  return (
    <>
      <Header
        title="Settings"
        subtitle="Application and account settings."
      />

      <form className="panel" onSubmit={submit} noValidate>
        <h2>Account</h2>
        <div className="form-grid">
          <label>
            Name *
            <input value={form.userName} onChange={change("userName")} maxLength={80} />
            {errors.userName && <span className="form-error">{errors.userName}</span>}
          </label>
          <label>
            Email
            <input type="email" value={form.userEmail} onChange={change("userEmail")} maxLength={120} />
            {errors.userEmail && <span className="form-error">{errors.userEmail}</span>}
          </label>
          <label>
            Role
            <input value={form.userRole} onChange={change("userRole")} maxLength={80} />
          </label>
          <label>
            Company name *
            <input value={form.companyName} onChange={change("companyName")} maxLength={80} />
            {errors.companyName && <span className="form-error">{errors.companyName}</span>}
          </label>
        </div>

        <h2>Chatbot connection</h2>
        <div className="form-grid">
          <label className="full">
            Rasa server URL
            <input value={form.rasaUrl} onChange={change("rasaUrl")} />
            {errors.rasaUrl && <span className="form-error">{errors.rasaUrl}</span>}
          </label>
        </div>
        <div className="form-actions">
          <button type="button" className="secondary-btn" onClick={testConnection}>
            Test connection
          </button>
          {connection && <span className="form-note">{connection}</span>}
        </div>

        <div className="form-actions">
          <button type="submit" className="primary-btn">Save settings</button>
          {message && <span className="form-note">{message}</span>}
        </div>
      </form>

      <section className="panel">
        <h2>Data</h2>
        <p className="form-note">
          Quotations and clients are stored in this browser only
          ({quotations.length} quotations, {clients.length} clients).
        </p>
        <div className="form-actions">
          <button className="secondary-btn" onClick={exportData}>Export all data</button>
          <button className="danger-btn" onClick={clearAll}>Clear all data</button>
        </div>
      </section>
    </>
  );
}

export default Settings;
