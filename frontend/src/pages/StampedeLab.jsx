
import { useEffect, useState } from "react";
import {
  Activity,
  Zap,
  Database,
  RefreshCw,
  ShieldCheck,
  AlertTriangle,
  ArrowDown,
  Layers,
  Clock3,
  ArrowRight,
  Radio,
  CheckCircle2
} from "lucide-react";

import api, { getCacheStats } from "../services/api";

const concurrencyOptions = [10, 50, 100, 500];

function StatCard({ label, value, icon: Icon, index }) {
  return (
    <div className="min-w-0 border border-[#202A3A] bg-[#111827] p-4 transition-colors hover:border-[#354764] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-medium uppercase tracking-[1.1px] text-[#8793AA]">
          {label}
        </p>
        <div className="flex h-8 w-8 items-center justify-center border border-[#28354B] bg-[#0B1120]">
          <Icon size={15} className="text-[#638CFF]" />
        </div>
      </div>

      <p className="mt-4 text-2xl font-semibold tracking-tight tabular-nums text-[#E5EAF5] sm:text-3xl">
        {Number(value).toLocaleString("en-IN")}
      </p>

      <div className="mt-4 h-[2px] w-full bg-[#202A3A]">
        <div
          className="h-full bg-[#638CFF]"
          style={{ width: `${Math.max(12, 35 - index * 5)}%` }}
        />
      </div>
    </div>
  );
}

function FlowStep({ icon: Icon, title, description, accent = false }) {
  return (
    <div
      className={`min-w-0 flex-1 border p-4 text-left ${
        accent
          ? "border-[#405B91] bg-[#111D35]"
          : "border-[#202A3A] bg-[#0B1120]"
      }`}
    >
      <div
        className={`mb-4 flex h-9 w-9 items-center justify-center border ${
          accent
            ? "border-[#405B91] bg-[#172849]"
            : "border-[#28354B] bg-[#111827]"
        }`}
      >
        <Icon size={17} className="text-[#638CFF]" />
      </div>

      <p className="text-sm font-semibold text-[#E5EAF5]">{title}</p>
      <p className="mt-1 text-xs leading-5 text-[#8793AA]">
        {description}
      </p>
    </div>
  );
}

function SectionHeading({ number, label, description, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 font-mono text-[11px] text-[#638CFF]">
          {number}
        </span>
        <div>
          <h2 className="text-base font-semibold tracking-tight text-[#E5EAF5] sm:text-lg">
            {label}
          </h2>
          {description && (
            <p className="mt-1 text-xs leading-5 text-[#8793AA]">
              {description}
            </p>
          )}
        </div>
      </div>
      {action}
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
      return data;
    } catch {
      setError("Unable to fetch cache statistics.");
      return null;
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const runExperiment = async () => {
    if (loading) return;

    const trimmedProductId = productId.trim();

    if (!trimmedProductId) {
      setError("Enter a valid product ID.");
      return;
    }

    setLoading(true);
    setError("");
    setResults(null);

    try {
      const start = performance.now();

      const responses = await Promise.allSettled(
        Array.from({ length: concurrency }, () =>
          api.get(
            `/cache-aside/products/${encodeURIComponent(trimmedProductId)}`
          )
        )
      );

      const duration = performance.now() - start;

      const successful = responses.filter(
        (response) => response.status === "fulfilled"
      ).length;

      const failed = responses.length - successful;

      setResults({
        totalRequests: responses.length,
        duration: duration.toFixed(2),
        successful,
        failed
      });

      await loadStats();

      if (failed > 0) {
        setError(
          `${failed} of ${responses.length} requests failed. Check the product ID or backend logs.`
        );
      }
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        "Experiment failed. Check the backend and product ID."
      );
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    { label: "Cache Hits", value: stats?.cacheHits ?? 0, icon: Zap },
    { label: "Cache Misses", value: stats?.cacheMisses ?? 0, icon: Database },
    { label: "Loader Calls", value: stats?.loaderCalls ?? 0, icon: Activity },
    { label: "Active Requests", value: stats?.activeRequests ?? 0, icon: Layers }
  ];

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#080B14] px-3 py-6 text-[#E5EAF5] sm:px-5 sm:py-8 lg:px-8">
      <div className="mx-auto w-full max-w-[1350px] min-w-0 space-y-7 sm:space-y-9">

        {/* HEADER */}
        <header className="flex min-w-0 flex-col justify-between gap-5 border-b border-[#202A3A] pb-6 sm:flex-row sm:items-end sm:pb-7">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[1.7px] text-[#638CFF]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#638CFF]" />
              CACHECRAFT / RELIABILITY LAB
            </div>

            <h1 className="text-3xl font-semibold tracking-[-1.5px] text-[#E5EAF5] sm:text-5xl">
              Stampede Lab<span className="text-[#638CFF]">.</span>
            </h1>

            <p className="mt-3 max-w-xl text-xs leading-6 text-[#8793AA] sm:text-sm">
              Investigate cache stampedes under concurrent traffic and measure
              how request coalescing prevents duplicate loader operations.
            </p>
          </div>

          <button
            type="button"
            onClick={loadStats}
            disabled={statsLoading || loading}
            className="flex w-full shrink-0 items-center justify-center gap-2 border border-[#28354B] bg-[#111827] px-4 py-2.5 text-xs font-medium text-[#C7D2E5] transition hover:border-[#638CFF] hover:bg-[#152039] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:text-sm"
          >
            <RefreshCw
              size={14}
              className={statsLoading ? "animate-spin" : ""}
            />
            {statsLoading ? "Refreshing..." : "Refresh stats"}
          </button>
        </header>

        {/* OVERVIEW */}
        <section className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 sm:gap-4">
          <div className="min-w-0 border border-[#493342] bg-[#171321] p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2 text-[#D58AA5]">
              <AlertTriangle size={16} />
              <span className="text-sm font-semibold">
                Without protection
              </span>
            </div>

            <p className="text-xs leading-6 text-[#A3A6B6] sm:text-sm">
              When a popular cache key expires or is missing, concurrent
              requests can reach the database simultaneously, triggering
              duplicate loader operations.
            </p>
          </div>

          <div className="min-w-0 border border-[#29445A] bg-[#101B2B] p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2 text-[#36D9E8]">
              <ShieldCheck size={16} />
              <span className="text-sm font-semibold">
                With SingleFlight
              </span>
            </div>

            <p className="text-xs leading-6 text-[#A0B3C7] sm:text-sm">
              Concurrent requests for the same key share one in-flight
              operation. Other callers wait for the shared result instead
              of repeating the loader work.
            </p>
          </div>
        </section>

        {/* EXPERIMENT CONTROLS */}
        <section className="min-w-0 border border-[#202A3A] bg-[#111827] p-4 sm:p-5 lg:p-6">
          <SectionHeading
            number="01 /"
            label="Experiment configuration"
            description="Configure concurrent traffic and choose the cache key to test."
          />

          <div className="grid min-w-0 grid-cols-1 items-end gap-5 lg:grid-cols-[1fr_1fr_1.1fr]">

            {/* CONCURRENCY */}
            <div className="min-w-0">
              <label className="mb-3 block text-[11px] font-medium uppercase tracking-[1px] text-[#8793AA]">
                Concurrent requests
              </label>

              <div className="grid grid-cols-4 gap-2">
                {concurrencyOptions.map((option) => (
                  <button
                    type="button"
                    key={option}
                    disabled={loading}
                    onClick={() => setConcurrency(option)}
                    className={`min-w-0 border py-2.5 font-mono text-xs transition sm:text-sm ${
                      concurrency === option
                        ? "border-[#638CFF] bg-[#1B2D50] font-semibold text-[#E5EAF5]"
                        : "border-[#28354B] bg-[#0B1120] text-[#8793AA] hover:border-[#638CFF] hover:text-[#E5EAF5]"
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {/* PRODUCT ID */}
            <div className="min-w-0">
              <label
                htmlFor="product-id"
                className="mb-3 block text-[11px] font-medium uppercase tracking-[1px] text-[#8793AA]"
              >
                Product ID
              </label>

              <input
                id="product-id"
                value={productId}
                disabled={loading}
                onChange={(e) => setProductId(e.target.value)}
                placeholder="Enter product ID"
                className="w-full min-w-0 border border-[#28354B] bg-[#0B1120] px-3 py-2.5 text-sm text-[#E5EAF5] outline-none transition placeholder:text-[#536078] focus:border-[#638CFF] disabled:opacity-50"
              />
            </div>

            {/* RUN */}
            <button
              type="button"
              disabled={loading}
              onClick={runExperiment}
              className="flex w-full min-w-0 items-center justify-center gap-2 bg-[#638CFF] px-4 py-3 text-sm font-semibold text-[#080B14] transition hover:bg-[#82A3FF] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Zap size={16} />
              )}
              {loading ? "Running experiment..." : "Fire concurrent requests"}
              {!loading && <ArrowRight size={15} />}
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#202A3A] pt-4 font-mono text-[9px] tracking-wide text-[#718099]">
            <span>REQUESTS: {concurrency}</span>
            <span>PRODUCT: {productId.trim() || "—"}</span>
            <span>MODE: PARALLEL</span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#36D9E8]" />
              SINGLEFLIGHT ENABLED
            </span>
          </div>

          {error && (
            <div className="mt-4 flex min-w-0 items-start gap-2 border border-[#653B4C] bg-[#1B1420] p-3 text-xs leading-5 text-[#E3A0B3]">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span className="break-words">{error}</span>
            </div>
          )}
        </section>

        {/* RUNNING STATE */}
        {loading && (
          <section className="border border-[#29445A] bg-[#101B2B] p-6 sm:p-8">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center border border-[#405B91] bg-[#172849]">
                <RefreshCw size={21} className="animate-spin text-[#638CFF]" />
              </div>

              <h3 className="mt-4 text-sm font-semibold text-[#E5EAF5]">
                Sending concurrent requests
              </h3>

              <p className="mt-2 text-xs leading-5 text-[#8793AA]">
                Waiting for {concurrency} responses from the backend.
              </p>

              <div className="mt-5 h-[2px] w-full max-w-xs overflow-hidden bg-[#202A3A]">
                <div className="h-full w-1/3 animate-pulse bg-[#638CFF]" />
              </div>
            </div>
          </section>
        )}

        {/* RESULTS */}
        {results && (
          <section className="min-w-0 border border-[#202A3A] bg-[#111827] p-4 sm:p-5 lg:p-6">
            <SectionHeading
              number="02 /"
              label="Experiment results"
              description="Browser-to-backend request execution summary."
              action={
                <span
                  className={`flex items-center gap-1.5 font-mono text-[9px] tracking-wide ${
                    results.failed === 0 ? "text-[#36D9A0]" : "text-[#E3A0B3]"
                  }`}
                >
                  {results.failed === 0 ? (
                    <CheckCircle2 size={13} />
                  ) : (
                    <AlertTriangle size={13} />
                  )}
                  {results.failed === 0
                    ? "ALL REQUESTS COMPLETED"
                    : "PARTIAL FAILURE"}
                </span>
              }
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
              <div className="min-w-0 border border-[#28354B] bg-[#0B1120] p-3 sm:p-4">
                <p className="text-[10px] uppercase tracking-wide text-[#8793AA] sm:text-xs">
                  Requests sent
                </p>
                <p className="mt-3 text-2xl font-semibold tabular-nums text-[#E5EAF5] sm:text-3xl">
                  {results.totalRequests}
                </p>
              </div>

              <div className="min-w-0 border border-[#245044] bg-[#0D1C1B] p-3 sm:p-4">
                <p className="text-[10px] uppercase tracking-wide text-[#8793AA] sm:text-xs">
                  Successful
                </p>
                <p className="mt-3 text-2xl font-semibold tabular-nums text-[#36D9A0] sm:text-3xl">
                  {results.successful}
                </p>
              </div>

              <div className="min-w-0 border border-[#653B4C] bg-[#1B1420] p-3 sm:p-4">
                <p className="text-[10px] uppercase tracking-wide text-[#8793AA] sm:text-xs">
                  Failed
                </p>
                <p className="mt-3 text-2xl font-semibold tabular-nums text-[#E3A0B3] sm:text-3xl">
                  {results.failed}
                </p>
              </div>

              <div className="min-w-0 border border-[#28354B] bg-[#0B1120] p-3 sm:p-4">
                <p className="text-[10px] uppercase tracking-wide text-[#8793AA] sm:text-xs">
                  Elapsed time
                </p>
                <p className="mt-3 text-2xl font-semibold tabular-nums text-[#E5EAF5] sm:text-3xl">
                  {results.duration}
                  <span className="ml-1 text-xs font-normal text-[#8793AA]">
                    ms
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-5 border-t border-[#202A3A] pt-4">
              <p className="text-[10px] leading-5 text-[#718099] sm:text-xs">
                Measurement scope: browser-to-backend request duration.
                These values are not a direct measurement of cache algorithm
                latency or database query execution time.
              </p>
            </div>
          </section>
        )}

        {/* LIVE STATS */}
        <section className="min-w-0">
          <SectionHeading
            number="03 /"
            label="Cache statistics"
            description="Live counters reported by the backend cache-aside service."
            action={
              <span className="flex items-center gap-2 font-mono text-[9px] tracking-wide text-[#8793AA]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    statsLoading
                      ? "animate-pulse bg-[#638CFF]"
                      : "bg-[#36D9A0]"
                  }`}
                />
                {statsLoading ? "UPDATING" : "LATEST SNAPSHOT"}
              </span>
            }
          />

          <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
            {statCards.map(({ label, value, icon }, index) => (
              <StatCard
                key={label}
                label={label}
                value={value}
                icon={icon}
                index={index}
              />
            ))}
          </div>
        </section>

        {/* REQUEST FLOW */}
        <section className="min-w-0 border border-[#202A3A] bg-[#111827] p-4 sm:p-5 lg:p-6">
          <SectionHeading
            number="04 /"
            label="Request coalescing"
            description="How SingleFlight coordinates concurrent requests for the same cache key."
          />

          <div className="flex min-w-0 flex-col items-stretch gap-2 md:flex-row md:items-center md:gap-3">
            <FlowStep
              icon={Activity}
              title="Concurrent requests"
              description="Multiple callers, same product key."
            />

            <ArrowDown
              size={16}
              className="mx-auto shrink-0 text-[#638CFF] md:hidden"
            />
            <ArrowRight
              size={16}
              className="hidden shrink-0 text-[#638CFF] md:block"
            />

            <FlowStep
              icon={Layers}
              title="SingleFlight"
              description="One shared in-flight promise."
              accent
            />

            <ArrowDown
              size={16}
              className="mx-auto shrink-0 text-[#638CFF] md:hidden"
            />
            <ArrowRight
              size={16}
              className="hidden shrink-0 text-[#638CFF] md:block"
            />

            <FlowStep
              icon={Database}
              title="Database loader"
              description="One shared loader operation."
            />

            <ArrowDown
              size={16}
              className="mx-auto shrink-0 text-[#638CFF] md:hidden"
            />
            <ArrowRight
              size={16}
              className="hidden shrink-0 text-[#638CFF] md:block"
            />

            <FlowStep
              icon={Clock3}
              title="Shared result"
              description="Result returned to all callers."
            />
          </div>

          <div className="mt-5 flex items-start gap-2 border-t border-[#202A3A] pt-4">
            <Radio size={14} className="mt-0.5 shrink-0 text-[#36D9E8]" />
            <p className="text-[10px] leading-5 text-[#8793AA] sm:text-xs">
              Requests are coalesced by key while the loader operation is
              in progress. Once the result is available, waiting callers
              receive the shared result.
            </p>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="flex flex-col gap-2 border-t border-[#202A3A] pt-4 font-mono text-[9px] tracking-[1.2px] text-[#65738B] sm:flex-row sm:justify-between">
          <span>CACHECRAFT / STAMPEDE LAB</span>
          <span>COALESCE · PROTECT · MEASURE</span>
        </footer>
      </div>
    </main>
  );
}
