
import { Bell, Search, ChevronRight } from "lucide-react";

export default function Topbar() {
  return (
    <header className="topbar">
      <div className="breadcrumb">
        Workspace <ChevronRight size={14} />
        <strong>Overview</strong>
      </div>

      <div className="topbar-right">
        <div className="system-status">
          <span />
          Backend connected
        </div>

        <button className="icon-button">
          <Search size={18} />
        </button>

        <button className="icon-button">
          <Bell size={18} />
        </button>
      </div>
    </header>
  );
}
