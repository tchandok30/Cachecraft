
import { useEffect, useState } from "react";
import {
  Activity,
  GitCompareArrows,
  Database,
  Zap,
  Archive,
  ArrowUpRight,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Wifi,
  WifiOff
} from "lucide-react";

import Dashboard from "./pages/Dashboard";
import PolicyLab from "./pages/PolicyLab";
import CacheSimulator from "./pages/CacheSimulator";
import StampedeLab from "./pages/StampedeLab";
import BenchmarkHistory from "./pages/BenchmarkHistory";

import { checkBackend } from "./services/api";

const items = [
  { name: "Overview", icon: Activity, number: "01" },
  { name: "Policy Lab", icon: GitCompareArrows, number: "02" },
  { name: "Cache Simulator", icon: Database, number: "03" },
  { name: "Stampede Lab", icon: Zap, number: "04" },
  { name: "Benchmark History", icon: Archive, number: "05" }
];

export default function App() {
  const [active, setActive] = useState("Overview");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [online, setOnline] = useState(false);

  useEffect(() => {
    let mounted = true;

    const checkConnection = async () => {
      const status = await checkBackend();

      if (mounted) {
        setOnline(status);
      }
    };

    checkConnection();

    const interval = setInterval(checkConnection, 10000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const navigate = (page) => {
    setActive(page);
    setMobileOpen(false);
  };

  const renderPage = () => {
    switch (active) {
      case "Overview":
        return <Dashboard />;

      case "Policy Lab":
        return <PolicyLab />;

      case "Cache Simulator":
        return <CacheSimulator />;

      case "Stampede Lab":
        return <StampedeLab />;

      case "Benchmark History":
        return <BenchmarkHistory />;

      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="app">

      {/* Mobile overlay */}
      {mobileOpen && (
        <button
          type="button"
          className="sidebar-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`sidebar ${
          collapsed ? "sidebar-collapsed" : ""
        } ${mobileOpen ? "sidebar-mobile-open" : ""}`}
      >
        <div className="brand">
          <div className="brand-symbol">
            C<span>.</span>
          </div>

          {!collapsed && (
            <div className="brand-copy">
              <strong>cachecraft</strong>
              <small>ENGINEERING / 001</small>
            </div>
          )}

          <button
            type="button"
            className="mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        {!collapsed && (
          <div className="nav-caption">
            YOUR WORKSPACE
          </div>
        )}

        <nav className="sidebar-nav">
          {items.map((item) => {
            const Icon = item.icon;
            const selected = active === item.name;

            return (
              <button
                type="button"
                key={item.name}
                title={collapsed ? item.name : undefined}
                aria-current={selected ? "page" : undefined}
                className={`nav-link ${
                  selected ? "active" : ""
                }`}
                onClick={() => navigate(item.name)}
              >
                {!collapsed && (
                  <span className="nav-index">
                    {item.number}
                  </span>
                )}

                <Icon size={17} />

                {!collapsed && (
                  <span className="nav-text">
                    {item.name}
                  </span>
                )}

                {selected && !collapsed && (
                  <ArrowUpRight size={14} className="nav-arrow" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">

          <div className="sidebar-connection">
            <span className={`connection-dot ${
              online ? "connected" : "disconnected"
            }`} />

            {!collapsed && (
              <div>
                <strong>
                  {online ? "Backend connected" : "Backend offline"}
                </strong>
                <small>LOCAL API / PORT 5000</small>
              </div>
            )}
          </div>

          {!collapsed && (
            <div className="sidebar-note">
              <span>BUILT FOR CURIOSITY.</span>
              <strong>Measure what matters.</strong>
              <small>VERSION 0.1.0</small>
            </div>
          )}

          <button
            type="button"
            className="collapse-button"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}

            {!collapsed && <span>Collapse sidebar</span>}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className={`main ${collapsed ? "main-expanded" : ""}`}>

        <header className="topbar">

          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>

            <span className="topbar-label">WORKSPACE</span>
            <span className="topbar-separator">/</span>
            <strong>{active.toUpperCase()}</strong>
          </div>

          <div className="topbar-right">

            <span className={`top-dot ${
              online ? "online" : "offline"
            }`} />

            <span className="connection-label">
              {online ? "SYSTEM ONLINE" : "SYSTEM OFFLINE"}
            </span>

            <span className="top-divider" />

            <span className="topbar-product">
              CACHECRAFT LAB
            </span>
          </div>
        </header>

        <div className="page-content" key={active}>
          {renderPage()}
        </div>

      </main>
    </div>
  );
}
