
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  GitCompareArrows,
  Activity,
  Zap,
  History,
  Settings,
  Database,
  ChevronRight,
  Command
} from "lucide-react";

const navigation = [
  { label: "Overview", icon: LayoutDashboard, path: "overview" },
  { label: "Policy Lab", icon: GitCompareArrows, path: "policy-lab" },
  { label: "Cache Simulator", icon: Activity, path: "cache-simulator" },
  { label: "Stampede Lab", icon: Zap, path: "stampede-lab" },
  { label: "Experiments", icon: History, path: "experiments" }
];

export default function Sidebar({
  activePage = "overview",
  onNavigate,
  onSettings
}) {
  const handleNavigation = (path) => {
    onNavigate?.(path);
  };

  return (
    <aside className="cc-sidebar">
      {/* Brand */}
      <div className="cc-sidebar-brand">
        <div className="cc-brand-mark">
          <Database size={20} strokeWidth={1.8} />
          <span />
        </div>

        <div className="min-w-0">
          <h1>cachecraft<span>.</span></h1>
          <p>PERFORMANCE WORKBENCH</p>
        </div>
      </div>

      {/* Workspace label */}
      <div className="cc-nav-heading">
        <span>WORKSPACE</span>
        <span className="cc-nav-count">05</span>
      </div>

      {/* Navigation */}
      <nav className="cc-sidebar-nav">
        {navigation.map((item, index) => {
          const Icon = item.icon;
          const active = activePage === item.path;

          return (
            <motion.button
              key={item.path}
              type="button"
              whileTap={{ scale: 0.985 }}
              onClick={() => handleNavigation(item.path)}
              className={`cc-nav-item ${active ? "active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span className="cc-nav-icon">
                <Icon size={17} strokeWidth={1.8} />
              </span>

              <span className="cc-nav-text">{item.label}</span>

              {active && (
                <>
                  <span className="cc-nav-active-indicator" />
                  <ChevronRight size={14} className="cc-nav-chevron" />
                </>
              )}
            </motion.button>
          );
        })}
      </nav>

      {/* Bottom area */}
      <div className="cc-sidebar-bottom">
        <div className="cc-sidebar-divider" />

        <button
          type="button"
          onClick={onSettings}
          className={`cc-nav-item ${activePage === "settings" ? "active" : ""}`}
        >
          <span className="cc-nav-icon">
            <Settings size={17} strokeWidth={1.8} />
          </span>
          <span className="cc-nav-text">Settings</span>
        </button>

        {/* Workspace card */}
        <div className="cc-workspace-card">
          <div className="cc-workspace-top">
            <div className="cc-workspace-avatar">
              <Command size={17} />
            </div>

            <div className="min-w-0">
              <p>CacheCraft</p>
              <span>Engineering workspace</span>
            </div>
          </div>

          <div className="cc-workspace-status">
            <span />
            LOCAL DEVELOPMENT
          </div>
        </div>

        <div className="cc-sidebar-version">
          <span>BUILD / 01</span>
          <span>v1.0.0</span>
        </div>
      </div>
    </aside>
  );
}
