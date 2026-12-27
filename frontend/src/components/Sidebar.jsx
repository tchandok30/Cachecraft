
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  GitCompareArrows,
  Activity,
  Zap,
  History,
  Settings,
  Database
} from "lucide-react";

const navigation = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Policy Lab", icon: GitCompareArrows },
  { label: "Cache Simulator", icon: Activity },
  { label: "Stampede Lab", icon: Zap },
  { label: "Experiments", icon: History }
];

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Database size={21} />
        </div>
        <div>
          <h1>cachecraft</h1>
          <span>PERFORMANCE LAB</span>
        </div>
      </div>

      <div className="nav-label">WORKSPACE</div>

      <nav>
        {navigation.map((item, index) => {
          const Icon = item.icon;

          return (
            <motion.button
              key={item.label}
              whileHover={{ x: 3 }}
              className={`nav-item ${index === 0 ? "active" : ""}`}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{item.label}</span>
              {index === 0 && <div className="active-dot" />}
            </motion.button>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <button className="nav-item">
          <Settings size={18} />
          <span>Settings</span>
        </button>

        <div className="profile">
          <div className="profile-avatar">CC</div>
          <div>
            <strong>CacheCraft</strong>
            <span>Engineering workspace</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
