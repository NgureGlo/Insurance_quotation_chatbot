import { useCallback, useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import ErrorBoundary from "./components/ErrorBoundary";
import Dashboard from "./pages/Dashboard";
import NewQuotation from "./pages/NewQuotation";
import QuoteHistory from "./pages/QuoteHistory";
import Clients from "./pages/Clients";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import { useQuotationSession } from "./hooks/useQuotationSession";
import "./App.css";

const PAGES = ["dashboard", "quotation", "history", "clients", "reports", "settings"];

const readHash = () => {
  const page = window.location.hash.replace("#/", "");
  return PAGES.includes(page) ? page : "dashboard";
};

function App() {
  const [activePage, setPage] = useState(readHash);
  const [selectedId, setSelectedId] = useState(null);
  const sessionApi = useQuotationSession();

  useEffect(() => {
    const onHashChange = () => setPage(readHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const setActivePage = useCallback((page) => {
    window.location.hash = `#/${page}`;
  }, []);

  const openQuotation = useCallback(
    (id) => {
      setSelectedId(id);
      setActivePage("history");
    },
    [setActivePage]
  );

  const renderPage = () => {
    switch (activePage) {
      case "quotation":
        return <NewQuotation sessionApi={sessionApi} />;
      case "history":
        return <QuoteHistory selectedId={selectedId} setSelectedId={setSelectedId} />;
      case "clients":
        return <Clients />;
      case "reports":
        return <Reports />;
      case "settings":
        return <Settings />;
      default:
        return <Dashboard setActivePage={setActivePage} openQuotation={openQuotation} />;
    }
  };

  return (
    <div className="app-layout">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />

      <main className="main-content">
        <ErrorBoundary key={activePage}>{renderPage()}</ErrorBoundary>
      </main>
    </div>
  );
}

export default App;
