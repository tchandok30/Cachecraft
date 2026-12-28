
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, CheckCircle2,
  Database, FlaskConical, HardDrive, RefreshCw, Server,
  WifiOff, Zap, Clock3, ArrowUpRight as ExternalLink
} from "lucide-react";

import {
  getCacheStats,
  getBenchmarkHistory,
  checkBackend
} from "../services/api";

const panel = "border border-[#202A3A] bg-[#111827]";
const muted = "text-[#8996AA]";
const blue = "#638CFF";
const cyan = "#36D9E8";

function Metric({ label, value, foot, icon: Icon, accent = "blue" }) {
  const accentClass = {
    blue: "text-[#638CFF] bg-[#638CFF]/10",
    cyan: "text-[#36D9E8] bg-[#36D9E8]/10",
    green: "text-[#36D9A0] bg-[#36D9A0]/10",
    red: "text-[#F07886] bg-[#F07886]/10"
  }[accent];

  return (
    <div className={`${panel} min-w-0 p-4 transition-colors hover:border-[#34445F]`}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8996AA]">
          {label}
        </span>
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-md ${accentClass}`}>
          <Icon size={16} />
        </span>
      </div>
      <div className="mt-4 break-words text-[27px] font-semibold tracking-tight text-[#E8EDF7]">
        {value}
      </div>
      <p className="mt-1 text-[10px] uppercase tracking-[0.1em] text-[#68768C]">
        {foot}
      </p>
    </div>
  );
}

function SectionHeading({ title, detail, right }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold text-[#E8EDF7]">{title}</h2>
        <p className="mt-1 text-xs text-[#78869B]">{detail}</p>
      </div>
      {right}
    </div>
  );
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString([], {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [online, setOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState(null);
  const inFlightRef = useRef(false);

  const refresh = useCallback(async (manual = false) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    if (manual) setRefreshing(true);

    try {
      const [statsResult, historyResult, healthResult] =
        await Promise.allSettled([
          getCacheStats(),
          getBenchmarkHistory(),
          checkBackend()
        ]);

      if (statsResult.status === "fulfilled") {
        setStats(statsResult.value?.data ?? statsResult.value);
      }

      if (historyResult.status === "fulfilled") {
        const result = historyResult.value?.data ?? historyResult.value;
        const records = Array.isArray(result)
          ? result
          : result?.history ?? result?.experiments ?? [];
        setHistory(Array.isArray(records) ? records : []);
      }

      const backendOnline = healthResult.status === "fulfilled";
      setOnline(backendOnline);

      const failures = [];
      if (statsResult.status === "rejected") failures.push("Cache statistics unavailable");
      if (historyResult.status === "rejected") failures.push("Benchmark history unavailable");
      if (!backendOnline) failures.push("Backend connection unavailable");

      setError(failures.join(" · "));
      setUpdated(new Date());
    } finally {
      setLoading(false);
      setRefreshing(false);
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    refresh();
    const interval = setInterval(() => refresh(), 5000);
    return () => clearInterval(interval);
  }, [refresh]);

  const hits = Number(stats?.cacheHits ?? 0);
  const misses = Number(stats?.cacheMisses ?? 0);
  const total = hits + misses;
  const hitRatio = total ? (hits / total) * 100 : 0;
  const missRatio = total ? (misses / total) * 100 : 0;

  const capacity = Number(stats?.cache?.capacity ?? 0);
  const size = Number(stats?.cache?.size ?? 0);
  const occupancy = capacity ? Math.min(100, (size / capacity) * 100) : 0;

  const evictions = Number(stats?.cache?.evictions ?? 0);
  const loaderCalls = Number(stats?.loaderCalls ?? 0);
  const activeRequests = Number(stats?.singleFlight?.activeRequests ?? 0);

  return (
    <main className="min-w-0 space-y-7 bg-[#080B14] pb-10 text-[#E8EDF7]">
      {/* Page heading */}
      <header className="flex flex-col justify-between gap-4 border-b border-[#202A3A] pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-[#638CFF]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#638CFF]" />
            CacheCraft / Overview
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-[36px]">
            System overview<span className="text-[#638CFF]">.</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[#8996AA]">
            A live view of cache activity, memory occupancy and benchmark runs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 border border-[#202A3A] bg-[#111827] px-3 py-2">
            <span className={`h-2 w-2 rounded-full ${online ? "bg-[#36D9A0]" : "bg-[#F07886]"}`} />
            <span className="font-mono text-[10px] tracking-wider text-[#AAB6C8]">
              {online ? "API CONNECTED" : "API OFFLINE"}
            </span>
          </div>
          <button
            onClick={() => refresh(true)}
            disabled={refreshing}
            className="flex items-center gap-2 border border-[#34445F] bg-[#111827] px-3 py-2 text-xs font-medium text-[#DCE5F5] transition hover:border-[#638CFF] hover:text-white disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            {refreshing ? "Refreshing" : "Refresh data"}
          </button>
        </div>
      </header>

      {error && (
        <div className="border border-[#F07886]/25 bg-[#F07886]/[0.06] px-4 py-3 text-xs text-[#F3A0A8]">
          {error}
        </div>
      )}

      {/* Intro strip */}
      <section className="relative overflow-hidden border border-[#263957] bg-[#0D1627]">
        <div className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-l from-[#19345B]/35 to-transparent" />
        <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="max-w-2xl">
            <div className="font-mono text-[10px] tracking-[0.18em] text-[#36D9E8]">
              PERFORMANCE WORKBENCH
            </div>
            <h2 className="mt-3 text-2xl font-semibold leading-tight tracking-tight sm:text-[30px]">
              Understand your cache.
              <br />
              <span className="text-[#789EFF]">Measure every decision.</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#94A2B8]">
              Inspect access patterns, track cache behaviour and compare
              eviction strategies under controlled workloads.
            </p>
          </div>

          <div className="hidden h-28 w-28 items-center justify-center border border-[#38517A] bg-[#101E34] lg:flex">
            <div className="flex h-16 w-16 items-center justify-center border border-[#638CFF]/50 bg-[#638CFF]/10 font-mono text-3xl font-semibold text-[#8EAEFF]">
              C
            </div>
          </div>
        </div>
        <div className="h-[2px] bg-gradient-to-r from-[#638CFF] via-[#36D9E8] to-transparent" />
      </section>

      {/* Runtime metrics */}
      <section>
        <SectionHeading title="Runtime snapshot" detail="LIVE ENGINE METRICS" />
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Metric label="Cache hits" value={hits.toLocaleString()} foot="Successful lookups" icon={ArrowUpRight} accent="green" />
          <Metric label="Cache misses" value={misses.toLocaleString()} foot="Unresolved lookups" icon={ArrowDownRight} accent="blue" />
          <Metric label="Evictions" value={evictions.toLocaleString()} foot="Removed entries" icon={Database} accent="red" />
          <Metric label="Loader calls" value={loaderCalls.toLocaleString()} foot="Data source fetches" icon={Zap} accent="cyan" />
        </div>
      </section>

      {/* Distribution + memory */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className={`${panel} min-w-0 p-5`}>
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-semibold">Request distribution</h3>
              <p className="mt-1 text-xs text-[#78869B]">Hit and miss ratio across observed requests</p>
            </div>
            <Activity size={17} className="text-[#638CFF]" />
          </div>

          <div className="mt-7 flex items-end gap-2">
            <span className="text-5xl font-semibold tracking-tight">{hitRatio.toFixed(1)}</span>
            <span className="mb-1 text-xl text-[#638CFF]">%</span>
          </div>
          <p className="mt-1 text-xs text-[#8996AA]">Overall cache hit ratio</p>

          <div className="mt-6 flex h-2 overflow-hidden bg-[#202A3A]">
            <div className="bg-[#36D9A0] transition-all" style={{ width: `${hitRatio}%` }} />
            <div className="bg-[#F07886] transition-all" style={{ width: `${missRatio}%` }} />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#8996AA]">
                <span className="h-2 w-2 bg-[#36D9A0]" /> Hits
              </div>
              <p className="mt-1 text-lg font-semibold">{hitRatio.toFixed(1)}%</p>
            </div>
            <div>
              <div className="flex items-center gap-2 text-xs text-[#8996AA]">
                <span className="h-2 w-2 bg-[#F07886]" /> Misses
              </div>
              <p className="mt-1 text-lg font-semibold">{missRatio.toFixed(1)}%</p>
            </div>
          </div>
          <p className="mt-5 border-t border-[#202A3A] pt-3 font-mono text-[10px] tracking-wider text-[#68768C]">
            {total.toLocaleString()} TOTAL REQUESTS OBSERVED
          </p>
        </div>

        <div className={`${panel} min-w-0 p-5`}>
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-sm font-semibold">Cache memory</h3>
              <p className="mt-1 text-xs text-[#78869B]">Current entry occupancy</p>
            </div>
            <HardDrive size={17} className="text-[#36D9E8]" />
          </div>

          <div className="mt-7 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-4xl font-semibold tracking-tight">
                {size}<span className="text-xl text-[#78869B]"> / {capacity || "—"}</span>
              </p>
              <p className="mt-1 text-xs text-[#8996AA]">Entries currently stored</p>
            </div>
            <span className="border border-[#36D9E8]/25 bg-[#36D9E8]/[0.07] px-2.5 py-1.5 font-mono text-xs text-[#36D9E8]">
              {occupancy.toFixed(0)}% USED
            </span>
          </div>

          <div className="mt-6 h-2 bg-[#202A3A]">
            <div className="h-full bg-[#36D9E8] transition-all" style={{ width: `${occupancy}%` }} />
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="border-l-2 border-[#638CFF] pl-3">
              <p className="text-[10px] uppercase tracking-wider text-[#78869B]">Capacity</p>
              <p className="mt-1 text-xl font-semibold">{capacity || "—"}</p>
            </div>
            <div className="border-l-2 border-[#36D9E8] pl-3">
              <p className="text-[10px] uppercase tracking-wider text-[#78869B]">Free slots</p>
              <p className="mt-1 text-xl font-semibold">
                {capacity > 0 ? Math.max(0, capacity - size) : "—"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Service status */}
      <section>
        <SectionHeading title="Engine status" detail="SERVICE HEALTH & ACTIVITY" />
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Metric label="Backend" value={online ? "Online" : "Offline"} foot={online ? "API responding" : "Connection failed"} icon={online ? CheckCircle2 : WifiOff} accent={online ? "green" : "red"} />
          <Metric label="Active requests" value={activeRequests.toLocaleString()} foot="SingleFlight in-flight" icon={Server} accent="cyan" />
          <Metric label="Experiments" value={history.length.toLocaleString()} foot="Saved benchmark runs" icon={FlaskConical} accent="blue" />
          <Metric label="Total lookups" value={total.toLocaleString()} foot="Hits + misses" icon={Database} accent="green" />
        </div>
      </section>

      {/* Recent experiments */}
      <section className={`${panel} min-w-0`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#202A3A] px-5 py-4">
          <div>
            <h3 className="text-sm font-semibold">Recent experiments</h3>
            <p className="mt-1 text-xs text-[#78869B]">Latest benchmark executions</p>
          </div>
          <span className="flex items-center gap-2 font-mono text-[10px] tracking-wider text-[#8996AA]">
            <FlaskConical size={13} className="text-[#638CFF]" />
            BENCHMARK LOG
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead className="bg-[#0D1422]">
              <tr className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#78869B]">
                <th className="px-5 py-3 font-medium">Experiment</th>
                <th className="px-5 py-3 font-medium">Workload</th>
                <th className="px-5 py-3 font-medium">Requests</th>
                <th className="px-5 py-3 font-medium">Capacity</th>
                <th className="px-5 py-3 font-medium">Executed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#202A3A]">
              {history.length ? history.slice(0, 6).map((item, index) => (
                <tr key={item.id ?? index} className="transition hover:bg-[#638CFF]/[0.035]">
                  <td className="px-5 py-3.5 font-mono text-xs text-[#AFC4F5]">
                    #{item.id ?? index + 1}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="border border-[#34445F] bg-[#0D1422] px-2 py-1 font-mono text-[10px] text-[#AAB6C8]">
                      {item.workload ?? "Unknown"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-[#C5D0E0]">
                    {Number(item.request_count ?? item.requestCount ?? 0).toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-[#C5D0E0]">
                    {item.capacity ?? "—"}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#8996AA]">
                    {formatDate(item.created_at ?? item.createdAt)}
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="5" className="px-5 py-12 text-center">
                    <Database size={20} className="mx-auto mb-3 text-[#52627A]" />
                    <p className="text-sm text-[#AAB6C8]">
                      {loading ? "Loading benchmark history..." : "No experiments recorded yet."}
                    </p>
                    <p className="mt-1 text-xs text-[#68768C]">
                      Run a benchmark to populate your experiment history.
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[#202A3A] pt-4 font-mono text-[9px] tracking-[0.12em] text-[#64738A]">
        <span>CACHECRAFT / SYSTEMS ENGINEERING WORKBENCH</span>
        <span>
          {updated ? `LAST SYNC · ${updated.toLocaleTimeString()}` : "WAITING FOR FIRST SYNC"}
        </span>
      </footer>
    </main>
  );
}
