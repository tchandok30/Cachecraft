
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  Database,
  Activity,
  RefreshCw,
  Wifi,
  WifiOff,
  Clock3,
  FlaskConical,
  Zap,
  Server
} from "lucide-react";

import {
  getCacheStats,
  getBenchmarkHistory,
  checkBackend
} from "../services/api";

function Metric({ label, value, detail, accent = false, icon: Icon }) {
  return (
    <div className={`metric ${accent ? "metric-accent" : ""}`}>
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        {Icon && <Icon size={17} />}
      </div>
      <strong>{value ?? "—"}</strong>
      <span className="metric-detail">{detail}</span>
    </div>
  );
}

function formatNumber(value) {
  return Number(value ?? 0).toLocaleString("en-IN");
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [online, setOnline] = useState(false);
  const [updated, setUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState([]);

  const refresh = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);

    const [cacheResult, historyResult, healthResult] =
      await Promise.allSettled([
        getCacheStats(),
        getBenchmarkHistory(),
        checkBackend()
      ]);

    const nextErrors = [];

    if (cacheResult.status === "fulfilled") {
      setStats(cacheResult.value);
    } else {
      nextErrors.push("Cache statistics unavailable");
    }

    if (historyResult.status === "fulfilled") {
      setHistory(
        Array.isArray(historyResult.value)
          ? historyResult.value
          : []
      );
    } else {
      nextErrors.push("Benchmark history unavailable");
    }

    const isOnline =
      healthResult.status === "fulfilled" &&
      healthResult.value === true;

    setOnline(isOnline);

    if (!isOnline) {
      nextErrors.push("Backend connection unavailable");
    }

    setErrors(nextErrors);
    setUpdated(new Date());
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    refresh();

    const timer = setInterval(() => refresh(), 5000);

    return () => clearInterval(timer);
  }, [refresh]);

  const metrics = useMemo(() => {
    const hits = stats?.cacheHits ?? 0;
    const misses = stats?.cacheMisses ?? 0;
    const total = hits + misses;

    const capacity = stats?.cache?.capacity ?? 0;
    const size = stats?.cache?.size ?? 0;

    return {
      hits,
      misses,
      total,
      ratio: total ? (hits / total) * 100 : 0,
      capacity,
      size,
      occupancy: capacity
        ? Math.min(100, (size / capacity) * 100)
        : 0,
      loaderCalls: stats?.loaderCalls ?? 0,
      evictions: stats?.cache?.evictions ?? 0,
      activeRequests:
        stats?.singleFlight?.activeRequests ?? 0
    };
  }, [stats]);

  const latestExperiment = history[0];

  return (
    <div className="dashboard">

      {/* HERO */}
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span>01</span> / PERFORMANCE WORKSPACE
          </div>

          <h1>
            Cache is<br />
            <em>a strategy.</em>
          </h1>

          <p>
            Explore how caching decisions shape application
            performance. Test policies. Study workloads. Find trade-offs.
          </p>

          <div className="dashboard-meta">
            <span><Activity size={13} /> ENGINEERING CONSOLE</span>
            <span><Server size={13} /> IN-PROCESS CACHE</span>
          </div>
        </div>

        <div className="hero-aside">
          <div className="hero-aside-top">
            SYSTEM STATUS / 001
          </div>

          <div className={`status-word ${online ? "is-online" : ""}`}>
            {loading ? "CONNECTING" : online ? "ONLINE" : "OFFLINE"}
            <span>●</span>
          </div>

          <div className="hero-aside-bottom">
            <span>API / LOCALHOST:5000</span>
            <span>
              UPDATED / {updated ? updated.toLocaleTimeString() : "—"}
            </span>
          </div>

          <button
            type="button"
            className="dashboard-refresh"
            onClick={() => refresh(true)}
            disabled={refreshing}
          >
            <RefreshCw
              size={14}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "REFRESHING" : "REFRESH DATA"}
          </button>
        </div>
      </section>

      {/* ERROR STATUS */}
      {errors.length > 0 && (
        <div className="dashboard-alert">
          <WifiOff size={16} />
          <div>
            <strong>Some services need attention</strong>
            <p>{errors.join(" · ")}</p>
          </div>
        </div>
      )}

      {/* RUNTIME TELEMETRY */}
      <section className="metrics-area">
        <div className="section-heading">
          <span>01.1 — RUNTIME TELEMETRY</span>
          <span>LIVE / 05 SEC REFRESH</span>
        </div>

        <div className="metric-layout">

          <div className="primary-metric">
            <div className="primary-top">
              <span>CACHE HIT RATIO</span>
              <Activity size={18} />
            </div>

            <div className="primary-value">
              {loading ? "—" : metrics.ratio.toFixed(1)}
              <sup>%</sup>
            </div>

            <div className="ratio-track">
              <div
                style={{
                  width: `${metrics.ratio}%`,
                  transition: "width 500ms ease"
                }}
              />
            </div>

            <div className="primary-bottom">
              <span>{formatNumber(metrics.hits)} HITS</span>
              <span>{formatNumber(metrics.misses)} MISSES</span>
              <span>{formatNumber(metrics.total)} REQUESTS</span>
            </div>
          </div>

          <div className="secondary-metrics">
            <Metric
              label="CACHE HITS"
              value={loading ? "—" : formatNumber(metrics.hits)}
              detail="Served from memory"
              icon={Zap}
            />

            <Metric
              label="CACHE MISSES"
              value={loading ? "—" : formatNumber(metrics.misses)}
              detail="Required data loading"
              icon={ArrowDownRight}
            />

            <Metric
              label="LOADER CALLS"
              value={loading ? "—" : formatNumber(metrics.loaderCalls)}
              detail="Actual loader executions"
              icon={Database}
            />
          </div>
        </div>
      </section>

      {/* OVERVIEW */}
      <section className="overview-strip">
        <div className="section-heading">
          <span>01.2 — WORKSPACE OVERVIEW</span>
          <span>PROJECT SNAPSHOT</span>
        </div>

        <div className="overview-grid">
          <div className="overview-item">
            <FlaskConical size={18} />
            <span>TOTAL EXPERIMENTS</span>
            <strong>{loading ? "—" : formatNumber(history.length)}</strong>
          </div>

          <div className="overview-item">
            <Database size={18} />
            <span>MEMORY UTILIZATION</span>
            <strong>
              {loading
                ? "—"
                : `${metrics.occupancy.toFixed(1)}%`}
            </strong>
          </div>

          <div className="overview-item">
            <Activity size={18} />
            <span>ACTIVE LOADS</span>
            <strong>
              {loading ? "—" : formatNumber(metrics.activeRequests)}
            </strong>
          </div>

          <div className="overview-item">
            <Clock3 size={18} />
            <span>LATEST EXPERIMENT</span>
            <strong className="overview-date">
              {latestExperiment
                ? formatDate(latestExperiment.created_at)
                : "—"}
            </strong>
          </div>
        </div>
      </section>

      {/* EXPERIMENTS + INSPECTOR */}
      <section className="analysis-layout">

        <div className="experiments">
          <div className="section-heading">
            <span>01.3 — EXPERIMENT REGISTER</span>
            <span>{history.length} RECORDS</span>
          </div>

          <div className="experiment-title">
            <h2>
              Measure.<br />
              <em>Understand.</em>
            </h2>

            <div className="experiment-mark">
              EX<br />01
            </div>
          </div>

          <div className="experiment-table">
            <div className="table-head">
              <span>REF</span>
              <span>WORKLOAD</span>
              <span>REQUESTS</span>
              <span>CAPACITY</span>
              <span>DATE</span>
            </div>

            {loading ? (
              <div className="no-records">
                Loading experiment records...
              </div>
            ) : history.length === 0 ? (
              <div className="no-records">
                No experiments recorded. Run your first benchmark.
              </div>
            ) : (
              history.slice(0, 6).map((item, index) => (
                <div className="table-row" key={item.id ?? index}>
                  <span>
                    #{String(item.id ?? index + 1).padStart(3, "0")}
                  </span>

                  <strong>
                    {item.workload ?? "—"}
                  </strong>

                  <span>
                    {formatNumber(item.request_count)}
                  </span>

                  <span>{item.capacity ?? "—"}</span>

                  <span>{formatDate(item.created_at)}</span>
                </div>
              ))
            )}
          </div>

          <div className="table-footer">
            <span>
              SHOWING LATEST {Math.min(history.length, 6)} RECORDS
            </span>
            <span>CONFIGURATION HISTORY</span>
          </div>
        </div>

        {/* MEMORY INSPECTOR */}
        <aside className="inspector">
          <div className="section-heading">
            <span>01.4 — MEMORY INSPECTOR</span>
          </div>

          <div className="inspector-icon">
            <Database size={20} />
          </div>

          <h3>
            Cache<br />
            occupancy.
          </h3>

          <p>Current in-process cache allocation.</p>

          <div className="occupancy-number">
            {loading ? "—" : metrics.size}
            <span> / {metrics.capacity}</span>
          </div>

          <div className="occupancy-track">
            <div
              style={{
                width: `${metrics.occupancy}%`,
                transition: "width 500ms ease"
              }}
            />
          </div>

          <div className="inspector-stats">
            <div>
              <span>ENTRIES</span>
              <strong>{metrics.size}</strong>
            </div>

            <div>
              <span>EVICTIONS</span>
              <strong>{metrics.evictions}</strong>
            </div>

            <div>
              <span>ACTIVE LOADS</span>
              <strong>{metrics.activeRequests}</strong>
            </div>
          </div>

          <div className="inspector-foot">
            <span>ENGINE / IN-PROCESS</span>
            <ArrowUpRight size={15} />
          </div>
        </aside>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <span>CACHECRAFT — AN EXPERIMENTAL ENGINEERING TOOL</span>
        <span>BUILT TO UNDERSTAND PERFORMANCE.</span>
      </footer>
    </div>
  );
}
