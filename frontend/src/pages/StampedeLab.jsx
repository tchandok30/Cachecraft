
import { useEffect, useState } from "react";
import {
  Activity,
  Zap,
  Database,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  Layers,
  Clock3,
  ArrowRight,
  CheckCircle2,
  GitCompareArrows
} from "lucide-react";

import api, { getCacheStats } from "../services/api";

const concurrencyOptions = [10, 50, 100, 500];

function Metric({ label, value, suffix = "", tone = "normal" }) {
  const colors = {
    normal: "text-[#E5EAF5]",
    success: "text-[#36D9A0]",
    danger: "text-[#E3A0B3]",
    accent: "text-[#83A5FF]"
  };

  return (
    <div className="border border-[#28354B] bg-[#0B1120] p-4">
      <p className="text-[10px] uppercase tracking-wider text-[#8793AA]">
        {label}
      </p>
      <p className={`mt-3 text-2xl font-semibold tabular-nums ${colors[tone]}`}>
        {value ?? "—"}
        {suffix && <span className="ml-1 text-xs font-normal text-[#8793AA]">{suffix}</span>}
      </p>
    </div>
  );
}

function ExperimentPanel({ title, data, protectedMode }) {
  if (!data) return null;

  const successful = data.successful ?? 0;
  const failed = data.failed ?? 0;
  const loaderCalls = data.loaderCalls ?? 0;

  return (
    <div className="min-w-0 border border-[#202A3A] bg-[#111827] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 border-b border-[#202A3A] pb-4">
        <div className="flex items-center gap-2">
          {protectedMode
            ? <ShieldCheck size={17} className="text-[#36D9E8]" />
            : <AlertTriangle size={17} className="text-[#D58AA5]" />}
          <h3 className="text-sm font-semibold text-[#E5EAF5]">{title}</h3>
        </div>
        <span className="font-mono text-[9px] text-[#8793AA]">
          {failed === 0 ? "COMPLETED" : "PARTIAL FAILURE"}
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Metric label="Loader calls" value={loaderCalls} tone="accent" />
        <Metric label="Successful" value={successful} tone="success" />
        <Metric label="Failed" value={failed} tone={failed ? "danger" : "normal"} />
        <Metric label="Duration" value={data.durationMs} suffix="ms" />
      </div>

      <div className="mt-4">
        <div className="mb-2 flex justify-between text-[10px] text-[#8793AA]">
          <span>Request completion</span>
          <span>{data.requests ? ((successful / data.requests) * 100).toFixed(1) : 0}%</span>
        </div>
        <div className="h-1.5 overflow-hidden bg-[#202A3A]">
          <div
            className={`h-full ${failed === 0 ? "bg-[#36D9A0]" : "bg-[#638CFF]"}`}
            style={{ width: `${data.requests ? (successful / data.requests) * 100 : 0}%` }}
          />
        </div>
      </div>
    </div>
  );
}

export default function StampedeLab() {
  const [concurrency, setConcurrency] = useState(100);
  const [productId, setProductId] = useState("1");
  const [stats, setStats] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [error, setError] = useState("");

  const loadStats = async () => {
    setStatsLoading(true);
    try {
      const data = await getCacheStats();
      setStats(data);
    } catch {
      setError("Unable to fetch cache statistics.");
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const runExperiment = async () => {
    if (loading) return;

    const id = productId.trim();

    if (!id || !Number.isInteger(Number(id)) || Number(id) <= 0) {
      setError("Enter a valid positive product ID.");
      return;
    }

    setLoading(true);
    setError("");
    setResults(null);

    try {
      const response = await api.post("/cache-aside/experiment", {
        productId: Number(id),
        concurrency
      });

      const data = response.data?.data;

      if (!data?.withoutProtection || !data?.withSingleFlight) {
        throw new Error("Unexpected experiment response from backend.");
      }

      setResults(data);
      await loadStats();

      if (
        data.withoutProtection.failed > 0 ||
        data.withSingleFlight.failed > 0
      ) {
        setError("Some internal experiment requests failed. Check backend logs before interpreting these results.");
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err.message ||
        "Experiment failed. Check backend logs."
      );
    } finally {
      setLoading(false);
    }
  };

  const without = results?.withoutProtection;
  const withFlight = results?.withSingleFlight;

  const reduction = results?.reductionPercent ?? 0;

  const statCards = [
    { label: "Cache Hits", value: stats?.cacheHits ?? 0, icon: Zap },
    { label: "Cache Misses", value: stats?.cacheMisses ?? 0, icon: Database },
    { label: "Loader Calls", value: stats?.loaderCalls ?? 0, icon: Activity },
    { label: "Active Requests", value: stats?.activeRequests ?? 0, icon: Layers }
  ];

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#080B14] px-3 py-6 text-[#E5EAF5] sm:px-5 sm:py-8 lg:px-8">
      <div className="mx-auto max-w-[1350px] space-y-8">

        <header className="flex flex-col justify-between gap-5 border-b border-[#202A3A] pb-6 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[1.7px] text-[#638CFF]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#638CFF]" />
              CACHECRAFT / RELIABILITY LAB
            </div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
              Stampede Lab<span className="text-[#638CFF]">.</span>
            </h1>
            <p className="mt-3 max-w-xl text-xs leading-6 text-[#8793AA] sm:text-sm">
              Compare duplicate loader operations against request coalescing
              under concurrent traffic.
            </p>
          </div>

          <button
            onClick={loadStats}
            disabled={statsLoading || loading}
            className="flex items-center justify-center gap-2 border border-[#28354B] bg-[#111827] px-4 py-2.5 text-xs text-[#C7D2E5] hover:border-[#638CFF] disabled:opacity-50"
          >
            <RefreshCw size={14} className={statsLoading ? "animate-spin" : ""} />
            Refresh stats
          </button>
        </header>

        <section className="grid gap-3 md:grid-cols-2">
          <div className="border border-[#493342] bg-[#171321] p-5">
            <div className="mb-3 flex items-center gap-2 text-[#D58AA5]">
              <AlertTriangle size={16} />
              <span className="text-sm font-semibold">Without protection</span>
            </div>
            <p className="text-xs leading-6 text-[#A3A6B6]">
              Concurrent cache misses independently invoke the loader,
              potentially causing duplicate database work.
            </p>
          </div>

          <div className="border border-[#29445A] bg-[#101B2B] p-5">
            <div className="mb-3 flex items-center gap-2 text-[#36D9E8]">
              <ShieldCheck size={16} />
              <span className="text-sm font-semibold">With SingleFlight</span>
            </div>
            <p className="text-xs leading-6 text-[#A0B3C7]">
              Callers requesting the same key share one in-flight loader
              operation and receive its result.
            </p>
          </div>
        </section>

        <section className="border border-[#202A3A] bg-[#111827] p-5 sm:p-6">
          <div className="mb-5">
            <span className="font-mono text-[11px] text-[#638CFF]">01 /</span>
            <h2 className="mt-1 text-lg font-semibold">Experiment configuration</h2>
            <p className="mt-1 text-xs text-[#8793AA]">
              Configure concurrency and select the product to benchmark.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-[1fr_1fr_1fr] lg:items-end">
            <div>
              <label className="mb-3 block text-[11px] uppercase tracking-wider text-[#8793AA]">
                Concurrent requests
              </label>
              <div className="grid grid-cols-4 gap-2">
                {concurrencyOptions.map((option) => (
                  <button
                    key={option}
                    disabled={loading}
                    onClick={() => setConcurrency(option)}
                    className={`border py-2.5 font-mono text-xs ${
                      concurrency === option
                        ? "border-[#638CFF] bg-[#1B2D50] text-white"
                        : "border-[#28354B] bg-[#0B1120] text-[#8793AA] hover:border-[#638CFF]"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="product-id" className="mb-3 block text-[11px] uppercase tracking-wider text-[#8793AA]">
                Product ID
              </label>
              <input
                id="product-id"
                value={productId}
                disabled={loading}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full border border-[#28354B] bg-[#0B1120] px-3 py-2.5 text-sm outline-none focus:border-[#638CFF]"
              />
            </div>

            <button
              onClick={runExperiment}
              disabled={loading}
              className="flex items-center justify-center gap-2 bg-[#638CFF] px-4 py-3 text-sm font-semibold text-[#080B14] hover:bg-[#82A3FF] disabled:opacity-50"
            >
              {loading ? <RefreshCw size={16} className="animate-spin" /> : <Zap size={16} />}
              {loading ? "Running experiment..." : "Run comparison"}
              {!loading && <ArrowRight size={15} />}
            </button>
          </div>

          <div className="mt-5 flex flex-wrap gap-4 border-t border-[#202A3A] pt-4 font-mono text-[9px] text-[#718099]">
            <span>REQUESTS: {concurrency}</span>
            <span>PRODUCT: {productId || "—"}</span>
            <span>MODE: SERVER-SIDE COMPARISON</span>
          </div>

          {error && (
            <div className="mt-4 flex gap-2 border border-[#653B4C] bg-[#1B1420] p-3 text-xs leading-5 text-[#E3A0B3]">
              <AlertTriangle size={15} className="shrink-0" />
              {error}
            </div>
          )}
        </section>

        {loading && (
          <div className="flex items-center gap-3 border border-[#29445A] bg-[#101B2B] p-5 text-sm text-[#C7D2E5]">
            <RefreshCw size={17} className="animate-spin text-[#638CFF]" />
            Running both server-side experiments...
          </div>
        )}

        {results && (
          <>
            <section className="border border-[#202A3A] bg-[#111827] p-5 sm:p-6">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="font-mono text-[11px] text-[#638CFF]">02 /</span>
                  <h2 className="mt-1 text-lg font-semibold">Experiment comparison</h2>
                  <p className="mt-1 text-xs text-[#8793AA]">
                    Server-side loader execution results.
                  </p>
                </div>
                <div className="font-mono text-[10px] text-[#36D9A0]">
                  {without?.failed === 0 && withFlight?.failed === 0
                    ? "BOTH RUNS COMPLETED"
                    : "CHECK FAILED REQUESTS"}
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <ExperimentPanel
                  title="Without protection"
                  data={without}
                  protectedMode={false}
                />
                <ExperimentPanel
                  title="With SingleFlight"
                  data={withFlight}
                  protectedMode
                />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <Metric label="Loader calls avoided" value={results.callsAvoided} tone="success" />
                <Metric label="Loader reduction" value={reduction} suffix="%" tone="accent" />
                <Metric label="Simulated loader delay" value={results.simulatedLoaderDelayMs} suffix="ms" />
              </div>

              <p className="mt-4 border-t border-[#202A3A] pt-4 text-[10px] leading-5 text-[#718099]">
                Both experiments run sequentially on the backend. Duration
                includes the simulated loader delay and repository execution.
                SingleFlight is in-process and applies within one Node.js instance.
              </p>
            </section>
          </>
        )}

        <section>
          <div className="mb-5 flex items-end justify-between gap-3">
            <div>
              <span className="font-mono text-[11px] text-[#638CFF]">03 /</span>
              <h2 className="mt-1 text-lg font-semibold">Cache statistics</h2>
              <p className="mt-1 text-xs text-[#8793AA]">
                Live counters from the cache-aside service.
              </p>
            </div>
            <span className="font-mono text-[9px] text-[#8793AA]">
              {statsLoading ? "UPDATING" : "LATEST SNAPSHOT"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {statCards.map(({ label, value, icon: Icon }) => (
              <div key={label} className="border border-[#202A3A] bg-[#111827] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] uppercase tracking-wider text-[#8793AA]">{label}</p>
                  <Icon size={15} className="text-[#638CFF]" />
                </div>
                <p className="mt-4 text-2xl font-semibold tabular-nums">{Number(value).toLocaleString("en-IN")}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-[#202A3A] bg-[#111827] p-5">
          <div className="mb-5">
            <span className="font-mono text-[11px] text-[#638CFF]">04 /</span>
            <h2 className="mt-1 text-lg font-semibold">Request coalescing</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            {[
              ["Concurrent callers", "Multiple requests for one key"],
              ["SingleFlight", "One shared in-flight promise"],
              ["Database loader", "One loader execution"],
              ["Shared result", "Result returned to all callers"]
            ].map(([title, description], index) => (
              <div key={title} className="border border-[#28354B] bg-[#0B1120] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[10px] text-[#638CFF]">0{index + 1}</span>
                  {index !== 3 && <ArrowRight size={14} className="text-[#638CFF]" />}
                </div>
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="mt-1 text-xs leading-5 text-[#8793AA]">{description}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="flex flex-col gap-2 border-t border-[#202A3A] pt-4 font-mono text-[9px] tracking-wider text-[#65738B] sm:flex-row sm:justify-between">
          <span>CACHECRAFT / STAMPEDE LAB</span>
          <span>COALESCE · PROTECT · MEASURE</span>
        </footer>
      </div>
    </main>
  );
}
