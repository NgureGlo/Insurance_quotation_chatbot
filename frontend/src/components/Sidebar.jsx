import Icon from "./Icon";
import { useSettings } from "../services/settings";

const menuItems = [
  { label: "Overview", icon: "overview", page: "dashboard" },
  { label: "New Quotation", icon: "plus", page: "quotation" },
  { label: "Quotations", icon: "quotations", page: "history" },
  { label: "Clients", icon: "clients", page: "clients" },
  { label: "Reports", icon: "reports", page: "reports" },
];

function Sidebar({ activePage, setActivePage }) {
  const settings = useSettings();

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">Q</div>
        <div>
          <h2>{settings.companyName}</h2>
          <span>Insurance Management</span>
        </div>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">WORKSPACE</p>

        <nav aria-label="Main navigation">
          {menuItems.map((item) => (
            <button
              key={item.page}
              className={`nav-item ${activePage === item.page ? "active" : ""}`}
              onClick={() => setActivePage(item.page)}
              title={item.label}
              aria-current={activePage === item.page ? "page" : undefined}
            >
              <span className="nav-icon">
                <Icon name={item.icon} />
              </span>
              <span className="nav-label">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <button
          className={`nav-item ${activePage === "settings" ? "active" : ""}`}
          onClick={() => setActivePage("settings")}
          title="Settings"
          aria-current={activePage === "settings" ? "page" : undefined}
        >
          <span className="nav-icon">
            <Icon name="settings" />
          </span>
          <span className="nav-label">Settings</span>
        </button>

        <div className="user-profile">
          <div className="user-avatar">
            {settings.userName.trim().charAt(0).toUpperCase() || "U"}
          </div>
          <div>
            <strong>{settings.userName}</strong>
            <span>{settings.userRole}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
