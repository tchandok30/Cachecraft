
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
  Clock3
} from "lucide-react";

import api, { getCacheStats } from "../services/api";

const concurrencyOptions = [10, 50, 100, 500];

export default function StampedeLab() {
  const [concurrency, setConcurrency] = useState(100);
  const [productId, setProductId] = useState("1");
  const [stats, setStats] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadStats = async () => {
    try {
      const data = await getCacheStats();
      setStats(data);
    } catch {
      setError("Unable to fetch cache statistics.");
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const runExperiment = async () => {
    if (!productId.trim()) {
      setError("Enter a valid product ID.");
      return;
    }

    setLoading(true);
    setError("");
    setResults(null);

    try {
      // Send concurrent requests for the same product.
      const start = performance.now();

      const responses = await Promise.all(
        Array.from({ length: concurrency }, () =>
          api.get(`/cache-aside/products/${encodeURIComponent(productId)}`)
        )
      );

      const duration = performance.now() - start;

      await loadStats();

      setResults({
        totalRequests: responses.length,
        duration: duration.toFixed(2),
        successful: responses.length,
        failed: 0
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Experiment failed. Check the backend and product ID."
      );
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      label: "Cache Hits",
      value: stats?.cacheHits ?? 0,
      icon: Zap
    },
    {
      label: "Cache Misses",
      value: stats?.cacheMisses ?? 0,
      icon: Database
    },
    {
      label: "Loader Calls",
      value: stats?.loaderCalls ?? 0,
      icon: Activity
    },
    {
      label: "Active Requests",
      value: stats?.activeRequests ?? 0,
      icon: Layers
    }
  ];

  return (
    <div className="min-h-screen bg-[#0b0d12] text-[#e8e9ed] px-6 py-8 md:px-10">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[#ed795f] text-xs font-semibold tracking-[0.2em] uppercase mb-3">
              <span className="w-2 h-2 rounded-full bg-[#ed795f]" />
              CacheCraft / Reliability Lab
            </div>

            <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">
              Stampede <span className="text-[#ed795f]">Lab.</span>
            </h1>

            <p className="text-[#858b98] mt-2 max-w-xl text-sm leading-6">
              Explore what happens when multiple requests miss the cache
              simultaneously — and how request coalescing prevents duplicate
              database work.
            </p>
          </div>

          <button
            type="button"
            onClick={loadStats}
            className="flex items-center justify-center gap-2 border border-[#303746] bg-[#141a25] hover:bg-[#1b2330] px-4 py-2.5 rounded-lg text-sm transition"
          >
            <RefreshCw size={15} />
            Refresh stats
          </button>
        </div>

        {/* Explanation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#141a25] border border-[#303746] rounded-xl p-5">
            <div className="flex items-center gap-2 text-[#ed795f] mb-3">
              <AlertTriangle size={18} />
              <span className="text-sm font-semibold">Without protection</span>
            </div>
            <p className="text-sm text-[#a1a6b1] leading-6">
              When a popular cache key expires or is missing, many requests
              can reach the database at once. This creates duplicate work.
            </p>
          </div>

          <div className="bg-[#141a25] border border-[#303746] rounded-xl p-5">
            <div className="flex items-center gap-2 text-emerald-400 mb-3">
              <ShieldCheck size={18} />
              <span className="text-sm font-semibold">With SingleFlight</span>
            </div>
            <p className="text-sm text-[#a1a6b1] leading-6">
              Concurrent requests for the same key share one in-flight
              operation. Other requests wait for its result instead of
              repeating the database query.
            </p>
          </div>
        </div>

        {/* Experiment controls */}
        <section className="bg-[#141a25] border border-[#303746] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Activity size={18} className="text-[#ed795f]" />
            <h2 className="font-semibold text-lg">Run experiment</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs text-[#858b98] mb-2">
                Concurrent requests
              </label>
              <div className="grid grid-cols-4 gap-2">
                {concurrencyOptions.map((option) => (
                  <button
                    type="button"
                    key={option}
                    onClick={() => setConcurrency(option)}
                    className={`py-2 rounded-lg text-sm border transition ${
                      concurrency === option
                        ? "bg-[#ed795f] border-[#ed795f] text-[#171311] font-semibold"
                        : "bg-[#0e121a] border-[#303746] text-[#a1a6b1] hover:border-[#ed795f]"
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#858b98] mb-2">
                Product ID
              </label>
              <input
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                placeholder="Enter product ID"
                className="w-full bg-[#0e121a] border border-[#303746] rounded-lg px-4 py-2.5 text-sm outline-none focus:border-[#ed795f]"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                disabled={loading}
                onClick={runExperiment}
                className="w-full bg-[#ed795f] hover:bg-[#f1846b] disabled:opacity-50 text-[#171311] font-semibold rounded-lg py-2.5 text-sm flex items-center justify-center gap-2 transition"
              >
                {loading ? (
                  <RefreshCw size={16} className="animate-spin" />
                ) : (
                  <Zap size={16} />
                )}
                {loading ? "Running..." : "Fire concurrent requests"}
              </button>
            </div>
          </div>

          {error && (
            <p className="mt-4 text-sm text-red-400">{error}</p>
          )}
        </section>

        {/* Result */}
        {results && (
          <section className="bg-[#141a25] border border-[#303746] rounded-xl p-6">
            <div className="flex items-center gap-2 mb-6">
              <ShieldCheck size={18} className="text-emerald-400" />
              <h2 className="font-semibold text-lg">Experiment result</h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-[#0e121a] rounded-lg p-4">
                <p className="text-xs text-[#858b98]">Requests sent</p>
                <p className="text-2xl font-semibold mt-2 tabular-nums">
                  {results.totalRequests}
                </p>
              </div>

              <div className="bg-[#0e121a] rounded-lg p-4">
                <p className="text-xs text-[#858b98]">Successful</p>
                <p className="text-2xl font-semibold text-emerald-400 mt-2 tabular-nums">
                  {results.successful}
                </p>
              </div>

              <div className="bg-[#0e121a] rounded-lg p-4">
                <p className="text-xs text-[#858b98]">Failed</p>
                <p className="text-2xl font-semibold text-red-400 mt-2 tabular-nums">
                  {results.failed}
                </p>
              </div>

              <div className="bg-[#0e121a] rounded-lg p-4">
                <p className="text-xs text-[#858b98]">Elapsed time</p>
                <p className="text-2xl font-semibold mt-2 tabular-nums">
                  {results.duration}
                  <span className="text-xs text-[#858b98] ml-1">ms</span>
                </p>
              </div>
            </div>

            <p className="text-xs text-[#858b98] mt-4 leading-5">
              These measurements cover requests from the browser to the
              backend. They are not a direct measurement of cache algorithm
              latency or database query time.
            </p>
          </section>
        )}

        {/* Live stats */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-semibold">Cache statistics</h2>
              <p className="text-xs text-[#858b98] mt-1">
                Values reported by the backend cache-aside service
              </p>
            </div>
            <span className="text-xs text-[#858b98]">Live snapshot</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map(({ label, value, icon: Icon }) => (
              <div
                key={label}
                className="bg-[#141a25] border border-[#303746] rounded-xl p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#858b98]">{label}</p>
                  <Icon size={17} className="text-[#ed795f]" />
                </div>
                <p className="text-3xl font-semibold mt-4 tabular-nums">
                  {value}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Flow */}
        <section className="bg-[#141a25] border border-[#303746] rounded-xl p-6">
          <h2 className="font-semibold mb-2">How request coalescing works</h2>
          <p className="text-sm text-[#858b98] mb-6">
            Multiple requests for one missing key share a single loader call.
          </p>

          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="w-full md:flex-1 bg-[#0e121a] border border-[#303746] rounded-lg p-4 text-center">
              <Activity className="mx-auto text-[#ed795f] mb-2" size={20} />
              <p className="text-sm font-semibold">Concurrent requests</p>
              <p className="text-xs text-[#858b98] mt-1">Same product key</p>
            </div>

            <ArrowDown className="text-[#ed795f] rotate-[-90deg] hidden md:block" size={20} />

            <div className="w-full md:flex-1 bg-[#0e121a] border border-[#ed795f]/50 rounded-lg p-4 text-center">
              <Layers className="mx-auto text-[#ed795f] mb-2" size={20} />
              <p className="text-sm font-semibold">SingleFlight</p>
              <p className="text-xs text-[#858b98] mt-1">One in-flight promise</p>
            </div>

            <ArrowDown className="text-[#ed795f] rotate-[-90deg] hidden md:block" size={20} />

            <div className="w-full md:flex-1 bg-[#0e121a] border border-[#303746] rounded-lg p-4 text-center">
              <Database className="mx-auto text-emerald-400 mb-2" size={20} />
              <p className="text-sm font-semibold">Database loader</p>
              <p className="text-xs text-[#858b98] mt-1">One shared operation</p>
            </div>

            <ArrowDown className="text-[#ed795f] rotate-[-90deg] hidden md:block" size={20} />

            <div className="w-full md:flex-1 bg-[#0e121a] border border-[#303746] rounded-lg p-4 text-center">
              <Clock3 className="mx-auto text-emerald-400 mb-2" size={20} />
              <p className="text-sm font-semibold">Shared result</p>
              <p className="text-xs text-[#858b98] mt-1">Returned to all callers</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
