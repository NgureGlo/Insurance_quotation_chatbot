import { useSettings } from "../services/settings";

function Header({ title, subtitle, children }) {
  const settings = useSettings();

  return (
    <header className="top-header">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="header-actions">
        {children}

        <div className="header-user">
          <div className="user-avatar">
            {settings.userName.trim().charAt(0).toUpperCase() || "U"}
          </div>
          <span>{settings.userName}</span>
        </div>
      </div>
    </header>
  );
}

export default Header;
