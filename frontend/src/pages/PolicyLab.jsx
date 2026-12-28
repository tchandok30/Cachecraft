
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
  ArrowUpRight,
  BarChart3,
  Layers3,
  Zap,
  Target,
  Cpu,
  ChevronRight
} from "lucide-react";

import { runBenchmark } from "../services/api";

const workloads = [
  {
    value: "hotspot",
    label: "Hotspot",
    code: "01",
    description: "A small set of keys receives most requests.",
    pattern: "Concentrated access"
  },
  {
    value: "uniform",
    label: "Uniform",
    code: "02",
    description: "Every key has an equal probability of access.",
    pattern: "Even distribution"
  },
  {
    value: "sequential",
    label: "Sequential",
    code: "03",
    description: "Keys are accessed in an increasing sequence.",
    pattern: "Linear traversal"
  },
  {
    value: "looping",
    label: "Looping",
    code: "04",
    description: "A fixed range of keys is repeatedly accessed.",
    pattern: "Repeated cycle"
  },
  {
    value: "temporal-shift",
    label: "Temporal shift",
    code: "05",
    description: "Frequently accessed keys change over time.",
    pattern: "Changing popularity"
  },
  {
    value: "scan-pollution",
    label: "Scan pollution",
    code: "06",
    description: "Large scans compete with frequently used keys.",
    pattern: "Mixed access"
  }
];

const policies = ["LRU", "LFU", "FIFO"];

const metricDefinitions = [
  { key: "hitRatio", label: "Hit ratio", type: "percentage" },
  { key: "missRatio", label: "Miss ratio", type: "percentage" },
  { key: "throughput", label: "Throughput", type: "throughput" },
  { key: "avgLatencyUs", label: "Avg latency", type: "latency" },
  { key: "p95LatencyUs", label: "P95 latency", type: "latency" },
  { key: "p99LatencyUs", label: "P99 latency", type: "latency" },
  { key: "evictions", label: "Evictions", type: "number" }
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

function SectionHeading({ index, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <span className="pt-0.5 font-mono text-[10px] text-[#638CFF]">
        {index}
      </span>
      <div>
        <h2 className="text-sm font-semibold text-[#E5EAF5]">{title}</h2>
        {description && (
          <p className="mt-1 text-xs leading-5 text-[#8793AA]">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, min, max, step = 1, suffix, disabled }) {
  return (
    <div className="min-w-0">
      <label className="mb-2 block text-[11px] font-medium text-[#A6B1C5]">
        {label}
      </label>

      <div className="flex items-center border border-[#28354B] bg-[#0B1120] transition focus-within:border-[#638CFF]">
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 bg-transparent px-3 py-3 text-sm font-mono text-[#E5EAF5] outline-none disabled:opacity-50"
        />
        {suffix && (
          <span className="shrink-0 px-3 text-[9px] tracking-wider text-[#65748E]">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, accent = false }) {
  return (
    <div className="min-w-0 border border-[#28354B] bg-[#111827] p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2 text-[#8793AA]">
        <span className="font-mono text-[9px] tracking-wider">{label}</span>
        <Icon size={14} className="shrink-0 text-[#638CFF]" />
      </div>
      <div className={`mt-3 text-2xl font-semibold tracking-tight tabular-nums ${
        accent ? "text-[#638CFF]" : "text-[#E5EAF5]"
      }`}>
        {value}
      </div>
    </div>
  );
}

function EmptyState({ title, description, icon: Icon = Gauge }) {
  return (
    <div className="flex min-h-[250px] flex-col items-center justify-center border border-dashed border-[#34435D] bg-[#0D1422] px-6 py-10 text-center">
      <div className="grid h-12 w-12 place-items-center border border-[#30415F] bg-[#17243B] text-[#638CFF]">
        <Icon size={21} />
      </div>
      <h3 className="mt-5 text-sm font-semibold text-[#E5EAF5]">{title}</h3>
      <p className="mt-2 max-w-xs text-xs leading-5 text-[#8793AA]">
        {description}
      </p>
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

  const selectedWorkload = workloads.find((item) => item.value === workload);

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
      getHitRatio(current[1].hitRatio) > getHitRatio(best[1].hitRatio)
        ? current
        : best
    );
  }, [results]);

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
        throw new Error("The backend response did not contain valid benchmark results.");
      }

      if (Object.keys(data.results).length === 0) {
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

    await executeBenchmark({
      workload,
      capacity: Number(capacity),
      requestCount: Number(requestCount),
      keyRange: Number(keyRange),
      warmupRuns: 2,
      measuredRuns: 5
    });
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
    <main className="min-h-screen bg-[#080B14] px-4 py-6 text-[#E5EAF5] sm:px-6 sm:py-8 lg:px-10">
      <div className="mx-auto max-w-[1450px]">

        {/* HEADER */}
        <header className="border-b border-[#202A3A] pb-6 sm:pb-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <div className="flex items-center gap-2 font-mono text-[9px] tracking-[2px] text-[#8290A9]">
                <span>PERFORMANCE</span>
                <ChevronRight size={11} />
                <span>EXPERIMENT 02</span>
              </div>

              <h1 className="mt-4 text-4xl font-semibold tracking-[-2px] sm:text-5xl lg:text-[58px]">
                Policy <span className="text-[#638CFF]">Lab.</span>
              </h1>

              <p className="mt-3 max-w-lg text-xs leading-6 text-[#8793AA] sm:text-sm">
                Put cache eviction strategies under pressure. Compare their
                behaviour, measure performance, and find the policy that fits your workload.
              </p>
            </div>

            <div className="flex items-center gap-3 border border-[#28354B] bg-[#111827] px-4 py-3">
              <span className={`h-2 w-2 rounded-full ${
                loading ? "animate-pulse bg-[#36D9E8]" :
                experiment ? "bg-[#36D9E8]" : "bg-[#638CFF]"
              }`} />
              <div>
                <p className="font-mono text-[9px] tracking-widest text-[#8290A9]">
                  ENGINE STATUS
                </p>
                <p className="mt-1 text-xs font-medium text-[#D6DFEF]">
                  {loading ? "Experiment running" : experiment ? "Results available" : "Ready for experiment"}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* ERROR */}
        {error && (
          <div className="mt-5 flex flex-col justify-between gap-3 border border-[#653D4B] bg-[#20131D] p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertCircle size={17} className="mt-0.5 shrink-0 text-[#F08B9B]" />
              <div>
                <p className="text-xs font-semibold text-[#F08B9B]">Experiment failed</p>
                <p className="mt-1 break-words text-xs leading-5 text-[#C58F9D]">
                  {error}
                </p>
              </div>
            </div>
            <button
              onClick={retryBenchmark}
              disabled={loading}
              className="flex shrink-0 items-center justify-center gap-2 border border-[#653D4B] px-3 py-2 text-xs text-[#F08B9B] transition hover:bg-[#301B28] disabled:opacity-50"
            >
              <RefreshCw size={13} /> Retry
            </button>
          </div>
        )}

        {/* MAIN WORKSPACE */}
        <div className="mt-6 grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.05fr)_minmax(390px,0.95fr)]">

          {/* CONFIGURATION */}
          <section className="min-w-0">

            {/* WORKLOAD */}
            <div className="border border-[#202A3A] bg-[#0D1220] p-4 sm:p-6">
              <SectionHeading
                index="01"
                title="Choose a workload"
                description="Select the access pattern you want to simulate."
              />

              <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {workloads.map((item) => {
                  const active = workload === item.value;

                  return (
                    <button
                      key={item.value}
                      disabled={loading}
                      onClick={() => updateConfiguration(setWorkload, item.value)}
                      className={`group relative min-w-0 border p-3 text-left transition sm:p-4 ${
                        active
                          ? "border-[#638CFF] bg-[#172440]"
                          : "border-[#28354B] bg-[#111827] hover:border-[#435C88] hover:bg-[#141E31]"
                      } disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-mono text-[9px] tracking-wider ${
                          active ? "text-[#36D9E8]" : "text-[#65748E]"
                        }`}>
                          PATTERN / {item.code}
                        </span>
                        {active && <CheckCircle2 size={14} className="text-[#36D9E8]" />}
                      </div>

                      <h3 className={`mt-3 text-sm font-semibold ${
                        active ? "text-[#E5EAF5]" : "text-[#D0D9E9]"
                      }`}>
                        {item.label}
                      </h3>

                      <p className="mt-1 min-h-[34px] text-[10px] leading-[17px] text-[#8793AA]">
                        {item.description}
                      </p>

                      <div className="mt-3 border-t border-[#28354B] pt-2">
                        <span className={`text-[9px] ${
                          active ? "text-[#36D9E8]" : "text-[#65748E]"
                        }`}>
                          {item.pattern}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* PARAMETERS */}
            <div className="mt-5 border border-[#202A3A] bg-[#0D1220] p-4 sm:p-6">
              <SectionHeading
                index="02"
                title="Experiment parameters"
                description="Control the size and intensity of your simulation."
              />

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field
                  label="Cache capacity"
                  value={capacity}
                  onChange={(v) => updateConfiguration(setCapacity, v)}
                  min={1}
                  max={10000}
                  suffix="ENTRIES"
                  disabled={loading}
                />
                <Field
                  label="Key range"
                  value={keyRange}
                  onChange={(v) => updateConfiguration(setKeyRange, v)}
                  min={21}
                  max={100000}
                  suffix="KEYS"
                  disabled={loading}
                />
                <div className="sm:col-span-2">
                  <Field
                    label="Total requests"
                    value={requestCount}
                    onChange={(v) => updateConfiguration(setRequestCount, v)}
                    min={100}
                    max={100000}
                    step={100}
                    suffix="OPERATIONS"
                    disabled={loading}
                  />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#202A3A] pt-5">
                <div className="flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center border border-[#30415F] bg-[#17243B] text-[#638CFF]">
                    <RotateCcw size={15} />
                  </div>
                  <div>
                    <p className="font-mono text-[9px] text-[#8290A9]">WARM-UP</p>
                    <p className="mt-1 text-sm font-semibold">02 runs</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center border border-[#30415F] bg-[#17243B] text-[#36D9E8]">
                    <Activity size={15} />
                  </div>
                  <div>
                    <p className="font-mono text-[9px] text-[#8290A9]">MEASURED</p>
                    <p className="mt-1 text-sm font-semibold">05 runs</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <span className="font-mono text-[9px] tracking-wider text-[#8290A9]">
                  POLICIES
                </span>
                {policies.map((policy) => (
                  <span key={policy} className="border border-[#28354B] bg-[#111827] px-3 py-1.5 font-mono text-[10px] text-[#D0D9E9]">
                    {policy}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <button
                  onClick={handleRun}
                  disabled={loading}
                  className="flex flex-1 items-center justify-center gap-2 bg-[#638CFF] px-4 py-3.5 text-xs font-semibold text-[#07101F] transition hover:bg-[#7DA0FF] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <><RefreshCw size={15} className="animate-spin" /> Running benchmark</>
                  ) : (
                    <><Play size={15} /> Run comparison <ArrowUpRight size={14} /></>
                  )}
                </button>

                <button
                  onClick={resetExperiment}
                  disabled={loading}
                  className="flex items-center justify-center gap-2 border border-[#28354B] px-4 py-3.5 text-xs text-[#A6B1C5] transition hover:bg-[#17243B] disabled:opacity-50"
                >
                  <RotateCcw size={14} /> Reset
                </button>
              </div>
            </div>
          </section>

          {/* RESULTS COLUMN */}
          <section className="min-w-0">

            {/* OVERVIEW */}
            <div className="border border-[#202A3A] bg-[#0D1220] p-4 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <SectionHeading
                  index="03"
                  title="Execution overview"
                  description="Current experiment configuration."
                />
                <Layers3 size={19} className="shrink-0 text-[#638CFF]" />
              </div>

              <div className="mt-6 grid grid-cols-2 gap-y-5 sm:grid-cols-3">
                <MetricCard label="POLICIES" value="03" icon={Database} />
                <MetricCard label="WARM-UP" value="02" icon={RotateCcw} />
                <MetricCard label="MEASURED" value="05" icon={Gauge} />
              </div>

              <div className="mt-6 border-t border-[#202A3A] pt-4">
                <div className="flex flex-wrap gap-x-5 gap-y-3 text-[10px]">
                  <div>
                    <span className="text-[#65748E]">WORKLOAD</span>
                    <p className="mt-1 font-medium text-[#36D9E8]">{selectedWorkload?.label}</p>
                  </div>
                  <div>
                    <span className="text-[#65748E]">CAPACITY</span>
                    <p className="mt-1 font-mono text-[#D0D9E9]">{capacity || "—"}</p>
                  </div>
                  <div>
                    <span className="text-[#65748E]">KEY RANGE</span>
                    <p className="mt-1 font-mono text-[#D0D9E9]">{keyRange || "—"}</p>
                  </div>
                  <div>
                    <span className="text-[#65748E]">REQUESTS</span>
                    <p className="mt-1 font-mono text-[#D0D9E9]">
                      {Number(requestCount || 0).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* LOADING */}
            {loading && (
              <div className="mt-5 border border-[#202A3A] bg-[#0D1220] p-8 sm:p-10">
                <div className="mx-auto grid h-12 w-12 place-items-center border border-[#30415F] bg-[#17243B] text-[#638CFF]">
                  <RefreshCw size={21} className="animate-spin" />
                </div>
                <h3 className="mt-5 text-center text-sm font-semibold">Running policy comparison</h3>
                <p className="mt-2 text-center text-xs leading-5 text-[#8793AA]">
                  Processing warm-up and measured runs across all three policies.
                </p>
                <div className="mx-auto mt-6 h-[2px] max-w-xs overflow-hidden bg-[#28354B]">
                  <div className="h-full w-1/2 animate-pulse bg-[#638CFF]" />
                </div>
              </div>
            )}

            {/* EMPTY */}
            {!experiment && !loading && !error && (
              <div className="mt-5">
                <EmptyState
                  title="No experiment selected"
                  description="Your results will appear here once the benchmark engine completes a comparison."
                  icon={BarChart3}
                />
              </div>
            )}

            {/* RESULTS */}
            {experiment && !loading && (
              <div className="mt-5 border border-[#202A3A] bg-[#0D1220]">
                <div className="flex items-center justify-between gap-3 border-b border-[#202A3A] p-4 sm:p-5">
                  <div>
                    <p className="font-mono text-[9px] tracking-[1.5px] text-[#8290A9]">
                      BENCHMARK OUTPUT
                    </p>
                    <h3 className="mt-2 text-base font-semibold">Comparison results</h3>
                  </div>
                  <span className="flex items-center gap-1.5 text-[9px] font-mono text-[#36D9E8]">
                    <CheckCircle2 size={13} /> COMPLETE
                  </span>
                </div>

                {results.length === 0 ? (
                  <EmptyState
                    title="No policy results"
                    description="The benchmark response did not contain comparable policy results."
                  />
                ) : (
                  <div className="p-4 sm:p-5">
                    <div className="border border-[#30415F] bg-[#111D33] p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-[#638CFF]">
                          <Trophy size={17} />
                          <span className="font-mono text-[9px] tracking-wider">
                            TOP PERFORMER
                          </span>
                        </div>
                        <span className="text-[9px] text-[#8290A9]">BY HIT RATIO</span>
                      </div>

                      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                        <div>
                          <h4 className="text-3xl font-semibold tracking-tight text-[#E5EAF5]">
                            {winner?.[0] ?? "—"}
                          </h4>
                          <p className="mt-1 text-[10px] text-[#8793AA]">
                            Highest cache hit ratio
                          </p>
                        </div>
                        <p className="font-mono text-2xl text-[#36D9E8]">
                          {winner ? percentage(winner[1].hitRatio) : "—"}
                        </p>
                      </div>
                    </div>

                    <div className="mt-6">
                      <div className="mb-4 flex items-center justify-between">
                        <p className="font-mono text-[9px] tracking-wider text-[#8290A9]">
                          POLICY PERFORMANCE
                        </p>
                        <p className="text-[9px] text-[#65748E]">HIT RATIO</p>
                      </div>

                      <div className="space-y-5">
                        {results.map(([policy, result]) => {
                          const ratio = getHitRatio(result.hitRatio);
                          const isWinner = winner?.[0] === policy;

                          return (
                            <div key={policy}>
                              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-semibold">{policy}</span>
                                  {isWinner && (
                                    <span className="font-mono text-[8px] tracking-wider text-[#36D9E8]">
                                      BEST
                                    </span>
                                  )}
                                </div>
                                <span className="font-mono text-xs text-[#D0D9E9]">
                                  {percentage(result.hitRatio)}
                                </span>
                              </div>

                              <div className="h-[6px] overflow-hidden bg-[#202A3A]">
                                <div
                                  className={`h-full transition-all duration-700 ${
                                    isWinner ? "bg-[#36D9E8]" : "bg-[#638CFF]"
                                  }`}
                                  style={{ width: `${ratio}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* DETAILS */}
            {experiment && !loading && results.length > 0 && (
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="border border-[#202A3A] bg-[#0D1220] p-4">
                  <div className="flex items-center gap-2 text-[#8793AA]">
                    <Zap size={14} className="text-[#638CFF]" />
                    <span className="font-mono text-[9px] tracking-wider">WORKLOAD</span>
                  </div>
                  <p className="mt-3 text-sm font-semibold">{selectedWorkload?.label}</p>
                  <p className="mt-1 text-[10px] text-[#8793AA]">{selectedWorkload?.pattern}</p>
                </div>

                <div className="border border-[#202A3A] bg-[#0D1220] p-4">
                  <div className="flex items-center gap-2 text-[#8793AA]">
                    <Target size={14} className="text-[#36D9E8]" />
                    <span className="font-mono text-[9px] tracking-wider">EXPERIMENT ID</span>
                  </div>
                  <p className="mt-3 break-all font-mono text-sm text-[#D0D9E9]">
                    {experiment.experimentId ?? "—"}
                  </p>
                  <p className="mt-1 text-[10px] text-[#8793AA]">
                    Benchmark execution reference
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* DETAILED COMPARISON */}
        {experiment && !loading && results.length > 0 && (
          <section className="mt-6 border border-[#202A3A] bg-[#0D1220]">
            <div className="flex flex-col justify-between gap-3 border-b border-[#202A3A] p-4 sm:flex-row sm:items-center sm:p-5">
              <div>
                <p className="font-mono text-[9px] tracking-[1.7px] text-[#8290A9]">
                  04 / DETAILED BREAKDOWN
                </p>
                <h2 className="mt-2 text-lg font-semibold">Performance metrics</h2>
                <p className="mt-1 text-[10px] text-[#8793AA]">
                  Full comparison across all eviction policies.
                </p>
              </div>
              <div className="flex items-center gap-2 text-[9px] text-[#8793AA]">
                <Cpu size={13} className="text-[#638CFF]" />
                ENGINE REPORTED METRICS
              </div>
            </div>

            {/* MOBILE CARDS */}
            <div className="space-y-3 p-4 md:hidden">
              {results.map(([policy, result]) => (
                <div key={policy} className="border border-[#28354B] bg-[#111827] p-4">
                  <div className="flex items-center justify-between border-b border-[#28354B] pb-3">
                    <span className="text-sm font-semibold">{policy}</span>
                    {winner?.[0] === policy && (
                      <span className="flex items-center gap-1 text-[9px] text-[#36D9E8]">
                        <Trophy size={12} /> BEST HIT RATIO
                      </span>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4">
                    {metricDefinitions.map((metric) => (
                      <div key={metric.key} className="min-w-0">
                        <p className="text-[9px] uppercase tracking-wider text-[#65748E]">
                          {metric.label}
                        </p>
                        <p className={`mt-1 break-words font-mono text-xs ${
                          metric.key === "hitRatio" ? "text-[#36D9E8]" : "text-[#D0D9E9]"
                        }`}>
                          {formatMetric(result[metric.key], metric.type)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP TABLE */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[850px] text-left text-xs">
                <thead className="bg-[#111827] font-mono text-[9px] tracking-wider text-[#8290A9]">
                  <tr>
                    <th className="px-5 py-4 font-normal">POLICY</th>
                    {metricDefinitions.map((metric) => (
                      <th key={metric.key} className="whitespace-nowrap px-4 py-4 font-normal">
                        {metric.label.toUpperCase()}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {results.map(([policy, result]) => (
                    <tr
                      key={policy}
                      className="border-t border-[#202A3A] transition hover:bg-[#141E31]"
                    >
                      <td className="whitespace-nowrap px-5 py-4 font-semibold">
                        <div className="flex items-center gap-2">
                          {policy}
                          {winner?.[0] === policy && (
                            <Trophy size={13} className="text-[#36D9E8]" />
                          )}
                        </div>
                      </td>
                      {metricDefinitions.map((metric) => (
                        <td
                          key={metric.key}
                          className={`whitespace-nowrap px-4 py-4 font-mono ${
                            metric.key === "hitRatio" ? "text-[#36D9E8]" : "text-[#D0D9E9]"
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

            <div className="flex items-start gap-2 border-t border-[#202A3A] px-4 py-4 text-[10px] leading-5 text-[#8793AA] sm:px-5">
              <Clock3 size={13} className="mt-0.5 shrink-0 text-[#638CFF]" />
              <p>
                Values are returned by your benchmark engine. Timings are machine-dependent
                and should be interpreted in the context of the same workload and environment.
              </p>
            </div>
          </section>
        )}

        {/* FOOTER */}
        <footer className="mt-8 flex flex-col justify-between gap-2 border-t border-[#202A3A] pt-4 font-mono text-[9px] tracking-wider text-[#65748E] sm:flex-row">
          <span>CACHECRAFT / POLICY LAB</span>
          <span>MEASURE · COMPARE · UNDERSTAND</span>
        </footer>
      </div>
    </main>
  );
}
