
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  GitCompareArrows,
  Database,
  Zap,
  History,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Activity,
  ChevronRight
} from "lucide-react";

import Dashboard from "./pages/Dashboard";
import PolicyLab from "./pages/PolicyLab";
import CacheSimulator from "./pages/CacheSimulator";
import StampedeLab from "./pages/StampedeLab";
import BenchmarkHistory from "./pages/BenchmarkHistory";

import { checkBackend } from "./services/api";

const navigation = [
  {
    section: "WORKSPACE",
    items: [
      { name: "Overview", icon: LayoutDashboard, number: "01" },
      { name: "Cache Simulator", icon: Database, number: "02" },
      { name: "Policy Lab", icon: GitCompareArrows, number: "03" },
      { name: "Stampede Lab", icon: Zap, number: "04" }
    ]
  },
  {
    section: "ANALYTICS",
    items: [
      { name: "Benchmark History", icon: History, number: "05" }
    ]
  }
];

const pageComponents = {
  Overview: Dashboard,
  "Cache Simulator": CacheSimulator,
  "Policy Lab": PolicyLab,
  "Stampede Lab": StampedeLab,
  "Benchmark History": BenchmarkHistory
};

export default function App() {
  const [active, setActive] = useState("Overview");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [online, setOnline] = useState(false);

  useEffect(() => {
    let mounted = true;

    const checkConnection = async () => {
      try {
        const status = await checkBackend();

        if (mounted) {
          setOnline(status);
        }
      } catch {
        if (mounted) {
          setOnline(false);
        }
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

  const Page = pageComponents[active] || Dashboard;

  return (
    <div className="cc-app">
      {mobileOpen && (
        <button
          className="cc-overlay"
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={[
          "cc-sidebar",
          collapsed ? "is-collapsed" : "",
          mobileOpen ? "is-mobile-open" : ""
        ].join(" ")}
      >
        <div className="cc-brand">
          <div className="cc-brand-icon">
            <Database size={20} strokeWidth={2.2} />
          </div>

          {!collapsed && (
            <div className="cc-brand-copy">
              <strong>cachecraft<span>.</span></strong>
              <small>PERFORMANCE ENGINEERING</small>
            </div>
          )}

          <button
            className="cc-mobile-close"
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        <div className="cc-navigation">
          {navigation.map((group) => (
            <div className="cc-nav-group" key={group.section}>
              {!collapsed && (
                <div className="cc-nav-heading">
                  {group.section}
                </div>
              )}

              {group.items.map((item) => {
                const Icon = item.icon;
                const selected = active === item.name;

                return (
                  <button
                    key={item.name}
                    type="button"
                    title={collapsed ? item.name : undefined}
                    aria-current={selected ? "page" : undefined}
                    className={`cc-nav-item ${
                      selected ? "is-active" : ""
                    }`}
                    onClick={() => navigate(item.name)}
                  >
                    <Icon size={17} strokeWidth={1.8} />

                    {!collapsed && (
                      <>
                        <span>{item.name}</span>
                        {selected && (
                          <ChevronRight
                            size={15}
                            className="cc-nav-chevron"
                          />
                        )}
                      </>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="cc-sidebar-bottom">
          <div className="cc-backend-status">
            <span
              className={`cc-status-indicator ${
                online ? "is-online" : "is-offline"
              }`}
            />

            {!collapsed && (
              <div>
                <strong>
                  {online ? "Backend connected" : "Backend disconnected"}
                </strong>
                <small>API · PORT 5000</small>
              </div>
            )}
          </div>

          {!collapsed && (
            <div className="cc-sidebar-footer">
              <span>UNDERSTAND. SIMULATE. BENCHMARK.</span>
              <strong>Built for performance.</strong>
              <small>VERSION 0.1.0</small>
            </div>
          )}

          <button
            type="button"
            className="cc-collapse"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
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

      <main className="cc-main">
        <header className="cc-topbar">
          <div className="cc-topbar-left">
            <button
              type="button"
              className="cc-mobile-menu"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={19} />
            </button>

            <span className="cc-breadcrumb-root">Workspace</span>
            <ChevronRight size={14} />
            <strong>{active}</strong>
          </div>

          <div className="cc-topbar-right">
            <div className="cc-system-status">
              <span
                className={`cc-status-indicator ${
                  online ? "is-online" : "is-offline"
                }`}
              />
              <span>{online ? "SYSTEM ONLINE" : "SYSTEM OFFLINE"}</span>
            </div>

            <div className="cc-topbar-divider" />

            <div className="cc-product-label">
              <Activity size={15} />
              <span>ENGINEERING LAB</span>
            </div>
          </div>
        </header>

        <div className="cc-page-content" key={active}>
          <Page />
        </div>
      </main>
    </div>
  );
}
