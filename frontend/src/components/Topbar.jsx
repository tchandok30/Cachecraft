
import { useState } from "react";
import {
  Bell,
  Search,
  ChevronRight,
  Command,
  X,
  Wifi,
  WifiOff
} from "lucide-react";

export default function Topbar({
  page = "Overview",
  backendConnected = true,
  onSearch,
  onNotifications
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");

  const handleSearch = (event) => {
    event.preventDefault();
    onSearch?.(searchValue);
  };

  return (
    <header className="flex min-h-[68px] w-full items-center justify-between gap-4 border-b border-[#202A3A] bg-[#0D1220] px-4 sm:px-6 lg:px-8">

      {/* BREADCRUMB */}
      <div className="flex min-w-0 items-center gap-2">
        <span className="hidden text-xs text-[#64748B] sm:inline">
          Workspace
        </span>

        <ChevronRight
          size={13}
          className="hidden shrink-0 text-[#526176] sm:block"
        />

        <span className="truncate text-sm font-semibold text-[#E5ECF7]">
          {page}
        </span>
      </div>

      {/* RIGHT SIDE */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">

        {/* BACKEND STATUS */}
        <div
          className={`hidden items-center gap-2 border px-3 py-2 sm:flex ${
            backendConnected
              ? "border-[#36D9A0]/15 bg-[#36D9A0]/[0.05]"
              : "border-[#F08080]/20 bg-[#F08080]/[0.05]"
          }`}
        >
          {backendConnected ? (
            <Wifi size={13} className="text-[#36D9A0]" />
          ) : (
            <WifiOff size={13} className="text-[#F08080]" />
          )}

          <span
            className={`font-mono text-[9px] font-semibold tracking-wider ${
              backendConnected ? "text-[#36D9A0]" : "text-[#F08080]"
            }`}
          >
            {backendConnected ? "API CONNECTED" : "API OFFLINE"}
          </span>
        </div>

        {/* SEARCH */}
        {searchOpen ? (
          <form
            onSubmit={handleSearch}
            className="flex items-center gap-2 border border-[#638CFF]/40 bg-[#111827] px-3 py-2"
          >
            <Search size={15} className="shrink-0 text-[#638CFF]" />

            <input
              autoFocus
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Search workspace..."
              className="w-28 bg-transparent text-xs text-[#E5ECF7] outline-none placeholder:text-[#64748B] sm:w-44"
            />

            <button
              type="button"
              onClick={() => {
                setSearchOpen(false);
                setSearchValue("");
              }}
              aria-label="Close search"
              className="text-[#8290A5] transition hover:text-[#E5ECF7]"
            >
              <X size={14} />
            </button>
          </form>
        ) : (
          <button
            onClick={() => setSearchOpen(true)}
            aria-label="Open search"
            className="flex h-9 w-9 items-center justify-center border border-[#202A3A] bg-[#111827] text-[#8290A5] transition hover:border-[#638CFF]/50 hover:text-[#638CFF]"
          >
            <Search size={16} />
          </button>
        )}

        {/* NOTIFICATIONS */}
        <button
          onClick={() => onNotifications?.()}
          aria-label="Notifications"
          className="relative flex h-9 w-9 items-center justify-center border border-[#202A3A] bg-[#111827] text-[#8290A5] transition hover:border-[#638CFF]/50 hover:text-[#638CFF]"
        >
          <Bell size={16} />
        </button>

        {/* WORKSPACE MARK */}
        <div className="hidden h-9 w-9 items-center justify-center border border-[#30415B] bg-[#162238] sm:flex">
          <Command size={15} className="text-[#83A5FF]" />
        </div>
      </div>
    </header>
  );
}
