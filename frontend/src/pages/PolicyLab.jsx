
import { useMemo, useState } from "react";
import {
  Play,
  RotateCcw,
  Activity,
  Trophy,
  Clock3,
  Gauge,
  Database,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  BarChart3,
  Zap
} from "lucide-react";

import { runBenchmark } from "../services/api";

const workloads = [
  {
    value: "hotspot",
    label: "Hotspot",
    description: "Frequent access to a small group of keys."
  },
  {
    value: "uniform",
    label: "Uniform",
    description: "Keys accessed with equal probability."
  },
  {
    value: "sequential",
    label: "Sequential",
    description: "Sequential key access pattern."
  },
  {
    value: "looping",
    label: "Looping",
    description: "Repeated access to a fixed key range."
  },
  {
    value: "temporal-shift",
    label: "Temporal shift",
    description: "Hot keys change during execution."
  },
  {
    value: "scan-pollution",
    label: "Scan pollution",
    description: "Large scans mixed with frequently accessed keys."
  }
];

const policies = ["LRU", "LFU", "FIFO"];

const metricDefinitions = [
  { key: "hitRatio", label: "HIT RATIO", type: "percentage" },
  { key: "missRatio", label: "MISS RATIO", type: "percentage" },
  { key: "throughput", label: "THROUGHPUT", type: "throughput" },
  { key: "avgLatencyUs", label: "AVG LATENCY", type: "latency" },
  { key: "p95LatencyUs", label: "P95 LATENCY", type: "latency" },
  { key: "p99LatencyUs", label: "P99 LATENCY", type: "latency" },
  { key: "evictions", label: "EVICTIONS", type: "number" }
];

function percentage(value) {
  if (value === undefined || value === null || !Number.isFinite(Number(value))) {
    return "—";
  }

  const numericValue = Number(value);

  return `${(numericValue <= 1 ? numericValue * 100 : numericValue).toFixed(2)}%`;
}

function number(value, digits = 2) {
  if (value === undefined || value === null || !Number.isFinite(Number(value))) {
    return "—";
  }

  return Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: digits
  });
}

function formatMetric(value, type) {
  if (value === undefined || value === null || !Number.isFinite(Number(value))) {
    return "—";
  }

  if (type === "percentage") return percentage(value);
  if (type === "throughput") return `${number(value, 0)} ops/s`;
  if (type === "latency") return `${number(value)} µs`;

  return number(value, 0);
}

function getHitRatio(value) {
  if (value === undefined || value === null || !Number.isFinite(Number(value))) {
    return 0;
  }

  const numericValue = Number(value);
  return Math.min(100, Math.max(0, numericValue <= 1 ? numericValue * 100 : numericValue));
}

function Metric({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-[#303746] bg-[#141a25] p-4">
      <div className="flex items-center justify-between text-[#929aaa]">
        <span className="text-[10px] font-mono tracking-wider">{label}</span>
        <Icon size={16} />
      </div>

      <div className="mt-4 text-2xl font-semibold text-[#f1f1ed]">
        {value}
      </div>
    </div>
  );
}

function EmptyState({ title, description, icon: Icon = Gauge }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-[#3a4352] bg-[#111721] p-6 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#202936] text-[#ff795e]">
        <Icon size={22} />
      </div>

      <h3 className="mt-4 text-base font-semibold text-[#f1f1ed]">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-xs leading-5 text-[#929aaa]">
        {description}
      </p>
    </div>
  );
}

function SectionLabel({ children }) {
  return (
    <div className="font-mono text-[10px] tracking-widest text-[#929aaa]">
      {children}
    </div>
  );
}

export default function PolicyLab() {
  const [workload, setWorkload] = useState("hotspot");
  const [capacity, setCapacity] = useState("100");
  const [requestCount, setRequestCount] = useState("10000");
  const [keyRange, setKeyRange] = useState("1000");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [experiment, setExperiment] = useState(null);
  const [lastPayload, setLastPayload] = useState(null);

  const selectedWorkload = workloads.find(
    (item) => item.value === workload
  );

  const results = useMemo(() => {
    if (!experiment?.results) return [];

    return Object.entries(experiment.results).filter(
      ([, result]) => result && typeof result === "object"
    );
  }, [experiment]);

  const winner = useMemo(() => {
    const validResults = results.filter(
      ([, result]) =>
        result.hitRatio !== undefined &&
        result.hitRatio !== null &&
        Number.isFinite(Number(result.hitRatio))
    );

    if (!validResults.length) return null;

    return validResults.reduce((best, current) =>
      getHitRatio(current[1].hitRatio) >
      getHitRatio(best[1].hitRatio)
        ? current
        : best
    );
  }, [results]);

  const bestHitRatio = winner
    ? getHitRatio(winner[1].hitRatio)
    : 0;

  const validateInputs = () => {
    const capacityValue = Number(capacity);
    const requestValue = Number(requestCount);
    const keyRangeValue = Number(keyRange);

    if (!Number.isInteger(capacityValue) || capacityValue < 1 || capacityValue > 10000) {
      return "Cache capacity must be an integer between 1 and 10,000.";
    }

    if (!Number.isInteger(requestValue) || requestValue < 100 || requestValue > 100000) {
      return "Request count must be between 100 and 100,000.";
    }

    if (!Number.isInteger(keyRangeValue) || keyRangeValue < 21 || keyRangeValue > 100000) {
      return "Key range must be between 21 and 100,000.";
    }

    if (capacityValue >= keyRangeValue) {
      return "Key range must be greater than cache capacity for meaningful eviction comparisons.";
    }

    return null;
  };

  const executeBenchmark = async (payload) => {
    setLoading(true);
    setError("");
    setExperiment(null);

    try {
      const data = await runBenchmark(payload);

      if (!data?.results || typeof data.results !== "object") {
        throw new Error(
          "The backend response did not contain valid benchmark results."
        );
      }

      const returnedResults = Object.entries(data.results);

      if (returnedResults.length === 0) {
        throw new Error("The benchmark returned no policy results.");
      }

      setExperiment(data);
      setLastPayload(payload);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Unable to run benchmark. Check your backend."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRun = async () => {
    if (loading) return;

    const validationError = validateInputs();

    if (validationError) {
      setError(validationError);
      setExperiment(null);
      return;
    }

    const payload = {
      workload,
      capacity: Number(capacity),
      requestCount: Number(requestCount),
      keyRange: Number(keyRange),
      warmupRuns: 2,
      measuredRuns: 5
    };

    await executeBenchmark(payload);
  };

  const retryBenchmark = async () => {
    if (loading) return;

    if (lastPayload) {
      await executeBenchmark(lastPayload);
    } else {
      await handleRun();
    }
  };

  const resetExperiment = () => {
    setExperiment(null);
    setError("");
    setLastPayload(null);
  };

  const updateConfiguration = (setter, value) => {
    setter(value);
    setExperiment(null);
    setError("");
  };

  return (
    <div className="min-h-screen bg-[#0b0d12] px-5 py-8 text-[#f1f1ed] md:px-10">
      <div className="mx-auto max-w-[1450px]">

        {/* HEADER */}
        <div className="flex flex-wrap items-end justify-between gap-5 border-b border-[#303746] pb-7">
          <div>
            <div className="font-mono text-[10px] tracking-[2px] text-[#929aaa]">
              PERFORMANCE / EXPERIMENT 02
            </div>

            <h1 className="mt-4 text-4xl font-bold tracking-[-2px] md:text-6xl">
              Policy{" "}
              <span className="font-serif font-normal italic text-[#ff795e]">
                Lab.
              </span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-[#929aaa]">
              Compare eviction strategies under identical workloads.
              Understand the trade-offs behind every cache decision.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-[#303746] px-3 py-2 font-mono text-[10px] text-[#a5adbb]">
            <span className={`h-2 w-2 rounded-full ${
              loading ? "animate-pulse bg-amber-400" :
              experiment ? "bg-[#b8d78c]" : "bg-[#929aaa]"
            }`} />
            {loading ? "RUNNING BENCHMARK" : experiment ? "RESULTS READY" : "BENCHMARK ENGINE"}
          </div>
        </div>

        {/* ERROR STATE */}
        {error && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-red-900/70 bg-red-950/30 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle size={19} className="mt-0.5 shrink-0 text-red-400" />

              <div>
                <strong className="text-sm text-red-300">
                  Experiment failed
                </strong>
                <p className="mt-1 text-xs leading-5 text-red-300/80">
                  {error}
                </p>
              </div>
            </div>

            <button
              onClick={retryBenchmark}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-red-400/20 px-3 py-2 text-xs text-red-300 transition hover:bg-red-400/10 disabled:opacity-50"
            >
              <RefreshCw size={13} />
              Retry
            </button>
          </div>
        )}

        {/* CONFIGURATION */}
        <div className="mt-8 grid gap-6 lg:grid-cols-[.85fr_1.5fr]">

          <section className="rounded-xl border border-[#303746] bg-[#141a25] p-5 md:p-6">
            <SectionLabel>02.1 / EXPERIMENT CONFIGURATION</SectionLabel>

            <h2 className="mt-3 text-xl font-semibold">
              Set your parameters.
            </h2>

            <div className="mt-7 space-y-6">

              {/* WORKLOAD */}
              <div>
                <label className="mb-2 block text-xs text-[#aab1bd]">
                  Workload pattern
                </label>

                <select
                  value={workload}
                  disabled={loading}
                  onChange={(e) =>
                    updateConfiguration(setWorkload, e.target.value)
                  }
                  className="w-full rounded-lg border border-[#303746] bg-[#0d121b] px-3 py-3 text-sm text-white outline-none focus:border-[#ff795e] disabled:opacity-50"
                >
                  {workloads.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>

                <p className="mt-2 text-xs leading-5 text-[#7f8999]">
                  {selectedWorkload?.description}
                </p>
              </div>

              {/* NUMERIC PARAMETERS */}
              {[
                {
                  label: "Cache capacity",
                  value: capacity,
                  setter: setCapacity,
                  min: 1,
                  max: 10000,
                  step: 1
                },
                {
                  label: "Request count",
                  value: requestCount,
                  setter: setRequestCount,
                  min: 100,
                  max: 100000,
                  step: 100
                },
                {
                  label: "Key range",
                  value: keyRange,
                  setter: setKeyRange,
                  min: 21,
                  max: 100000,
                  step: 1
                }
              ].map((field) => (
                <div key={field.label}>
                  <div className="mb-2 flex justify-between text-xs">
                    <label className="text-[#aab1bd]">
                      {field.label}
                    </label>

                    <span className="font-mono text-[#ff927b]">
                      {Number(field.value || 0).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <input
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    value={field.value}
                    disabled={loading}
                    onChange={(e) =>
                      updateConfiguration(field.setter, e.target.value)
                    }
                    className="w-full rounded-lg border border-[#303746] bg-[#0d121b] px-3 py-3 text-sm text-white outline-none focus:border-[#ff795e] disabled:opacity-50"
                  />
                </div>
              ))}

              {/* POLICIES */}
              <div className="rounded-lg border border-[#303746] bg-[#0d121b] p-3">
                <div className="font-mono text-[9px] tracking-widest text-[#929aaa]">
                  COMPARISON POLICIES
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {policies.map((policy) => (
                    <span
                      key={policy}
                      className="rounded-md border border-[#485267] px-3 py-2 font-mono text-xs text-[#e6e9ed]"
                    >
                      {policy}
                    </span>
                  ))}
                </div>
              </div>

              <div className="text-[10px] leading-5 text-[#7f8999]">
                2 warm-up runs · 5 measured runs · Identical workload per policy
              </div>

              {/* RUN BUTTON */}
              <button
                onClick={handleRun}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#ed7055] px-4 py-3.5 text-sm font-semibold text-[#17191e] transition hover:bg-[#ff896d] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    Running experiment...
                  </>
                ) : (
                  <>
                    <Play size={16} />
                    Run comparison
                  </>
                )}
              </button>

              <button
                onClick={resetExperiment}
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#303746] px-4 py-3 text-xs text-[#aab1bd] transition hover:bg-[#202936] disabled:opacity-50"
              >
                <RotateCcw size={14} />
                Reset results
              </button>
            </div>
          </section>

          {/* RIGHT SIDE */}
          <div className="space-y-5">

            {/* EXECUTION SUMMARY */}
            <section className="rounded-xl border border-[#303746] bg-[#141a25] p-5 md:p-6">
              <div className="flex items-center justify-between">
                <SectionLabel>02.2 / EXECUTION SUMMARY</SectionLabel>
                <Activity size={17} className="text-[#ff795e]" />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
                <Metric label="POLICIES" value="03" icon={Database} />
                <Metric label="WARM-UP RUNS" value="02" icon={RotateCcw} />
                <Metric label="MEASURED RUNS" value="05" icon={Gauge} />
              </div>

              <div className="mt-5 flex flex-wrap gap-2 text-[10px] text-[#929aaa]">
                <span className="rounded-md bg-[#202936] px-3 py-2">
                  WORKLOAD: {workload.toUpperCase()}
                </span>

                <span className="rounded-md bg-[#202936] px-3 py-2">
                  CAPACITY: {capacity || "—"}
                </span>

                <span className="rounded-md bg-[#202936] px-3 py-2">
                  REQUESTS: {Number(requestCount || 0).toLocaleString("en-IN")}
                </span>
              </div>
            </section>

            {/* LOADING */}
            {loading && (
              <div className="rounded-xl border border-[#303746] bg-[#141a25] p-8 text-center">
                <RefreshCw
                  className="mx-auto animate-spin text-[#ff795e]"
                  size={28}
                />

                <p className="mt-4 text-sm font-semibold">
                  Analyzing cache policies
                </p>

                <p className="mt-2 text-xs text-[#929aaa]">
                  Running warm-ups and measured experiments. Please wait.
                </p>

                <div className="mx-auto mt-5 h-1 max-w-xs overflow-hidden rounded-full bg-[#303746]">
                  <div className="h-full w-1/2 animate-pulse rounded-full bg-[#ed7055]" />
                </div>
              </div>
            )}

            {/* EMPTY */}
            {!experiment && !loading && !error && (
              <EmptyState
                title="Awaiting experiment"
                description="Configure your workload and run a comparison. Results from your benchmark engine will appear here."
              />
            )}

            {/* RESULTS SUMMARY */}
            {experiment && !loading && (
              <section className="rounded-xl border border-[#303746] bg-[#141a25] p-5 md:p-6">
                <div className="flex items-center justify-between gap-3">
                  <SectionLabel>EXPERIMENT COMPLETE</SectionLabel>

                  <span className="flex items-center gap-1.5 rounded-md bg-[#263729] px-3 py-1.5 font-mono text-[9px] text-[#c4e59a]">
                    <CheckCircle2 size={12} />
                    RESULTS RECEIVED
                  </span>
                </div>

                {results.length === 0 ? (
                  <EmptyState
                    title="No policy results"
                    description="The benchmark response did not contain any comparable policy results."
                  />
                ) : (
                  <>
                    <div className="mt-5 flex items-center gap-3">
                      <Trophy className="text-[#ff795e]" size={22} />

                      <div>
                        <p className="text-xs text-[#929aaa]">
                          Highest hit ratio
                        </p>

                        <h3 className="text-xl font-bold">
                          {winner?.[0] ?? "—"}
                        </h3>
                      </div>

                      {winner && (
                        <span className="ml-auto font-mono text-lg text-[#c4e59a]">
                          {percentage(winner[1].hitRatio)}
                        </span>
                      )}
                    </div>

                    <div className="mt-6 space-y-5">
                      {results.map(([policy, result]) => {
                        const ratio = getHitRatio(result.hitRatio);
                        const isWinner = winner?.[0] === policy;

                        return (
                          <div key={policy}>
                            <div className="mb-2 flex justify-between text-xs">
                              <div className="flex items-center gap-2">
                                <strong>{policy}</strong>

                                {isWinner && (
                                  <span className="rounded bg-[#263729] px-2 py-0.5 text-[8px] text-[#c4e59a]">
                                    BEST HIT RATIO
                                  </span>
                                )}
                              </div>

                              <span className="font-mono text-[#ff927b]">
                                {percentage(result.hitRatio)}
                              </span>
                            </div>

                            <div className="h-2 overflow-hidden rounded-full bg-[#303746]">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  isWinner ? "bg-[#b8d78c]" : "bg-[#ed7055]"
                                }`}
                                style={{ width: `${ratio}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </section>
            )}
          </div>
        </div>

        {/* DETAILED RESULTS */}
        {experiment && !loading && results.length > 0 && (
          <section className="mt-7 overflow-hidden rounded-xl border border-[#303746] bg-[#141a25]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#303746] p-5">
              <div>
                <SectionLabel>02.3 / PERFORMANCE ANALYSIS</SectionLabel>
                <h2 className="mt-2 text-xl font-semibold">
                  Policy comparison
                </h2>
              </div>

              <span className="font-mono text-[10px] text-[#929aaa]">
                ID: {experiment.experimentId ?? "—"}
              </span>
            </div>

            {/* RESULTS TABLE */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-xs">
                <thead className="bg-[#101620] font-mono text-[9px] tracking-wider text-[#929aaa]">
                  <tr>
                    {[
                      "POLICY",
                      "HIT RATIO",
                      "MISS RATIO",
                      "THROUGHPUT",
                      "AVG LATENCY",
                      "P95 LATENCY",
                      "P99 LATENCY",
                      "EVICTIONS"
                    ].map((label) => (
                      <th
                        key={label}
                        className="px-4 py-4 font-normal"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {results.map(([policy, result]) => (
                    <tr
                      key={policy}
                      className="border-t border-[#303746] transition hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-4 font-bold">
                        <div className="flex items-center gap-2">
                          {policy}
                          {winner?.[0] === policy && (
                            <Trophy size={13} className="text-[#c4e59a]" />
                          )}
                        </div>
                      </td>

                      {metricDefinitions.map((metric) => (
                        <td
                          key={metric.key}
                          className={`px-4 py-4 ${
                            metric.key === "hitRatio"
                              ? "text-[#c4e59a]"
                              : "text-[#d2d6df]"
                          }`}
                        >
                          {formatMetric(result[metric.key], metric.type)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-[#303746] px-5 py-4 text-[10px] leading-5 text-[#929aaa]">
              <Clock3 size={13} className="mr-2 inline" />
              Values are returned by your benchmark engine. Timings are machine-dependent and should be interpreted in the context of the same workload and environment.
            </div>
          </section>
        )}

        {/* FOOTER */}
        <footer className="mt-8 flex flex-wrap justify-between gap-3 border-t border-[#303746] pt-4 font-mono text-[9px] tracking-wider text-[#778294]">
          <span>CACHECRAFT / POLICY LAB</span>
          <span>MEASURE · COMPARE · UNDERSTAND</span>
        </footer>
      </div>
    </div>
  );
}
