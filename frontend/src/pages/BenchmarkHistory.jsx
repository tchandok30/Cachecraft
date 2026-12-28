
import { useEffect, useState } from "react";
import {
  History,
  RefreshCw,
  Database,
  Activity,
  ChevronRight,
  AlertCircle,
  Clock3,
  BarChart3,
  X,
  ArrowUpRight,
  CheckCircle2
} from "lucide-react";

import api from "../services/api";

const POLICIES = ["LRU", "LFU", "FIFO"];

function StatCard({ label, value, icon: Icon }) {
  return (
    <div className="border border-[#202A3A] bg-[#111827] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[9px] tracking-wider text-[#8793AA]">
          {label}
        </p>
        <div className="flex h-8 w-8 items-center justify-center border border-[#28354B] bg-[#0B1120]">
          <Icon size={15} className="text-[#638CFF]" />
        </div>
      </div>

      <p className="mt-4 text-2xl font-semibold tabular-nums text-[#E5EAF5] sm:text-3xl">
        {value}
      </p>
    </div>
  );
}

function EmptyState({ title, description, icon: Icon = Database }) {
  return (
    <div className="flex min-h-[230px] flex-col items-center justify-center px-5 py-10 text-center">
      <div className="grid h-12 w-12 place-items-center border border-[#30415F] bg-[#17243B] text-[#638CFF]">
        <Icon size={21} />
      </div>
      <h3 className="mt-4 text-sm font-semibold text-[#E5EAF5]">{title}</h3>
      <p className="mt-2 max-w-sm text-xs leading-5 text-[#8793AA]">
        {description}
      </p>
    </div>
  );
}

function getDate(item) {
  const value = item.createdAt || item.created_at || item.timestamp;

  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString();
}

function getResults(item) {
  return item?.results || item?.result || {};
}

function getPolicies(item) {
  const results = getResults(item);

  return POLICIES.map((policy) => ({
    policy,
    data: results[policy] || null
  }));
}

function formatHitRatio(value) {
  if (value === undefined || value === null || !Number.isFinite(Number(value))) {
    return "—";
  }

  const numeric = Number(value);
  return `${(numeric <= 1 ? numeric * 100 : numeric).toFixed(2)}%`;
}

function formatNumber(value, digits = 2) {
  if (value === undefined || value === null || !Number.isFinite(Number(value))) {
    return "—";
  }

  return Number(value).toLocaleString("en-IN", {
    maximumFractionDigits: digits
  });
}

function getWinner(policies) {
  const valid = policies.filter(
    ({ data }) =>
      data?.hitRatio !== undefined &&
      data?.hitRatio !== null &&
      Number.isFinite(Number(data.hitRatio))
  );

  if (!valid.length) return null;

  return valid.reduce((best, current) => {
    const bestRatio = Number(best.data.hitRatio);
    const currentRatio = Number(current.data.hitRatio);

    return currentRatio > bestRatio ? current : best;
  });
}

export default function BenchmarkHistory() {
  const [experiments, setExperiments] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/benchmarks/history");
      setExperiments(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load benchmark history."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchExperiment = async (id) => {
    if (id === undefined || id === null) return;

    try {
      setDetailsLoading(true);
      setError("");

      const response = await api.get(`/benchmarks/${id}`);
      setSelected(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load experiment details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const storedResults = experiments.reduce(
    (total, item) =>
      total + getPolicies(item).filter(({ data }) => data).length,
    0
  );

  const selectedPolicies = selected ? getPolicies(selected) : [];
  const winner = getWinner(selectedPolicies);

  const config = selected?.configuration || selected?.config || {};

  return (
    <main className="min-h-screen w-full overflow-x-hidden bg-[#080B14] px-3 py-6 text-[#E5EAF5] sm:px-5 sm:py-8 lg:px-8">
      <div className="mx-auto w-full max-w-[1350px] space-y-7 sm:space-y-9">

        {/* HEADER */}
        <header className="flex min-w-0 flex-col justify-between gap-5 border-b border-[#202A3A] pb-6 sm:flex-row sm:items-end sm:pb-7">
          <div>
            <div className="mb-3 flex items-center gap-2 font-mono text-[10px] tracking-[1.7px] text-[#638CFF]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#638CFF]" />
              CACHECRAFT / EXPERIMENT ARCHIVE
            </div>

            <h1 className="text-3xl font-semibold tracking-[-1.5px] sm:text-5xl">
              Benchmark History<span className="text-[#638CFF]">.</span>
            </h1>

            <p className="mt-3 max-w-xl text-xs leading-6 text-[#8793AA] sm:text-sm">
              Explore previous benchmark executions, inspect policy
              performance, and revisit your recorded experiments.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchHistory}
            disabled={loading}
            className="flex w-full shrink-0 items-center justify-center gap-2 border border-[#28354B] bg-[#111827] px-4 py-2.5 text-xs font-medium text-[#C7D2E5] transition hover:border-[#638CFF] hover:bg-[#152039] disabled:opacity-50 sm:w-auto sm:text-sm"
          >
            <RefreshCw
              size={14}
              className={loading ? "animate-spin" : ""}
            />
            {loading ? "Refreshing..." : "Refresh archive"}
          </button>
        </header>

        {/* ERROR */}
        {error && (
          <div className="flex items-start gap-3 border border-[#653D4B] bg-[#20131D] p-4 text-xs text-[#E3A0B3]">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <p className="leading-5">{error}</p>
          </div>
        )}

        {/* OVERVIEW */}
        <section>
          <div className="mb-4">
            <p className="font-mono text-[9px] tracking-[1.7px] text-[#8290A9]">
              01 / ARCHIVE OVERVIEW
            </p>
            <h2 className="mt-2 text-base font-semibold">Stored experiments</h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
            <StatCard
              label="TOTAL EXPERIMENTS"
              value={experiments.length}
              icon={Database}
            />
            <StatCard
              label="AVAILABLE POLICIES"
              value="03"
              icon={BarChart3}
            />
            <StatCard
              label="STORED POLICY RESULTS"
              value={storedResults}
              icon={Activity}
            />
          </div>
        </section>

        {/* ARCHIVE LIST */}
        <section className="min-w-0 border border-[#202A3A] bg-[#0D1220]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#202A3A] p-4 sm:p-5">
            <div>
              <div className="flex items-center gap-2">
                <History size={16} className="text-[#638CFF]" />
                <h2 className="text-sm font-semibold">Saved experiments</h2>
              </div>
              <p className="mt-1 text-xs text-[#8793AA]">
                Select a record to inspect its benchmark results.
              </p>
            </div>

            <span className="font-mono text-[9px] tracking-wider text-[#8290A9]">
              {experiments.length} RECORDS
            </span>
          </div>

          {loading ? (
            <div className="flex min-h-[250px] flex-col items-center justify-center">
              <RefreshCw size={22} className="animate-spin text-[#638CFF]" />
              <p className="mt-4 text-xs text-[#8793AA]">
                Loading benchmark archive...
              </p>
            </div>
          ) : experiments.length === 0 ? (
            <EmptyState
              title="No experiments found"
              description="Run a benchmark in Policy Lab. Completed experiments will appear here."
              icon={Database}
            />
          ) : (
            <div className="divide-y divide-[#202A3A]">
              {experiments.map((item, index) => {
                const id = item.id ?? item.experimentId;
                const itemConfig = item.configuration || item.config || {};
                const isSelected =
                  selected &&
                  String(selected.id ?? selected.experimentId) === String(id);

                return (
                  <button
                    type="button"
                    key={id ?? index}
                    onClick={() => fetchExperiment(id)}
                    className={`group flex w-full min-w-0 flex-col justify-between gap-4 p-4 text-left transition sm:flex-row sm:items-center sm:p-5 ${
                      isSelected
                        ? "bg-[#172440]"
                        : "hover:bg-[#111D33]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#E5EAF5]">
                          Experiment #{id ?? index + 1}
                        </span>
                        {isSelected && (
                          <span className="font-mono text-[8px] tracking-wider text-[#36D9E8]">
                            SELECTED
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[10px] text-[#8793AA]">
                        <span className="flex items-center gap-1.5">
                          <Clock3 size={12} />
                          {getDate(item)}
                        </span>
                        <span>
                          WORKLOAD: {itemConfig.workload || "N/A"}
                        </span>
                        <span>
                          CAPACITY: {itemConfig.capacity ?? "N/A"}
                        </span>
                        <span>
                          REQUESTS: {itemConfig.requestCount ?? "N/A"}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                      <span className="font-mono text-[9px] text-[#65748E]">
                        VIEW RESULTS
                      </span>
                      <div className="flex h-8 w-8 items-center justify-center border border-[#28354B] bg-[#0B1120] text-[#638CFF] transition group-hover:border-[#638CFF]">
                        <ChevronRight size={16} />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* DETAILS */}
        {selected && (
          <section className="min-w-0 border border-[#30415F] bg-[#0D1220]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#202A3A] p-4 sm:p-5">
              <div>
                <p className="font-mono text-[9px] tracking-[1.7px] text-[#638CFF]">
                  02 / EXPERIMENT INSPECTOR
                </p>
                <h2 className="mt-2 text-lg font-semibold">
                  Experiment #{selected.id ?? selected.experimentId}
                </h2>
                <p className="mt-1 text-[10px] text-[#8793AA]">
                  {getDate(selected)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex items-center gap-2 border border-[#28354B] px-3 py-2 text-xs text-[#A6B1C5] transition hover:border-[#638CFF] hover:text-[#E5EAF5]"
              >
                <X size={14} />
                Close details
              </button>
            </div>

            {detailsLoading ? (
              <div className="p-10 text-center">
                <RefreshCw size={20} className="mx-auto animate-spin text-[#638CFF]" />
                <p className="mt-3 text-xs text-[#8793AA]">
                  Loading experiment details...
                </p>
              </div>
            ) : (
              <div className="space-y-5 p-4 sm:p-5">

                {/* CONFIGURATION */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ["WORKLOAD", config.workload || "N/A"],
                    ["CAPACITY", config.capacity ?? "N/A"],
                    ["REQUESTS", config.requestCount ?? "N/A"],
                    ["KEY RANGE", config.keyRange ?? "N/A"]
                  ].map(([label, value]) => (
                    <div key={label} className="border border-[#28354B] bg-[#111827] p-3">
                      <p className="font-mono text-[9px] tracking-wider text-[#65748E]">
                        {label}
                      </p>
                      <p className="mt-2 break-words text-sm font-semibold text-[#D0D9E9]">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* WINNER */}
                {winner && (
                  <div className="flex flex-wrap items-center justify-between gap-4 border border-[#30415F] bg-[#111D33] p-4">
                    <div className="flex items-center gap-3">
                      <div className="grid h-10 w-10 place-items-center border border-[#405B91] bg-[#172849] text-[#638CFF]">
                        <CheckCircle2 size={19} />
                      </div>
                      <div>
                        <p className="font-mono text-[9px] tracking-wider text-[#8290A9]">
                          BEST HIT RATIO
                        </p>
                        <p className="mt-1 text-lg font-semibold">
                          {winner.policy}
                        </p>
                      </div>
                    </div>

                    <p className="font-mono text-2xl text-[#36D9E8]">
                      {formatHitRatio(winner.data.hitRatio)}
                    </p>
                  </div>
                )}

                {/* POLICY TABLE */}
                <div>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold">Policy comparison</h3>
                    <span className="font-mono text-[9px] text-[#65748E]">
                      RECORDED METRICS
                    </span>
                  </div>

                  <div className="overflow-x-auto border border-[#202A3A]">
                    <table className="w-full min-w-[650px] text-left text-xs">
                      <thead className="bg-[#111827] font-mono text-[9px] tracking-wider text-[#8290A9]">
                        <tr>
                          <th className="px-4 py-4 font-normal">POLICY</th>
                          <th className="px-4 py-4 font-normal">HIT RATIO</th>
                          <th className="px-4 py-4 font-normal">THROUGHPUT</th>
                          <th className="px-4 py-4 font-normal">AVG LATENCY</th>
                          <th className="px-4 py-4 font-normal">EVICTIONS</th>
                        </tr>
                      </thead>

                      <tbody>
                        {selectedPolicies.map(({ policy, data }) => (
                          <tr
                            key={policy}
                            className="border-t border-[#202A3A] transition hover:bg-[#141E31]"
                          >
                            <td className="px-4 py-4 font-semibold">
                              <div className="flex items-center gap-2">
                                {policy}
                                {winner?.policy === policy && (
                                  <CheckCircle2 size={13} className="text-[#36D9E8]" />
                                )}
                              </div>
                            </td>

                            <td className="px-4 py-4 font-mono text-[#36D9E8]">
                              {data
                                ? formatHitRatio(data.hitRatio ?? data.hitRate)
                                : "—"}
                            </td>

                            <td className="px-4 py-4 font-mono text-[#D0D9E9]">
                              {data
                                ? formatNumber(data.throughput, 0)
                                : "—"}
                            </td>

                            <td className="px-4 py-4 font-mono text-[#D0D9E9]">
                              {data
                                ? formatNumber(data.avgLatencyUs ?? data.avgLatency)
                                : "—"}
                            </td>

                            <td className="px-4 py-4 font-mono text-[#D0D9E9]">
                              {data
                                ? formatNumber(data.evictions, 0)
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* DETAILS FOOTNOTE */}
                <div className="flex items-start gap-2 border-t border-[#202A3A] pt-4 text-[10px] leading-5 text-[#8793AA]">
                  <ArrowUpRight size={13} className="mt-0.5 shrink-0 text-[#638CFF]" />
                  <p>
                    These are stored benchmark results from the selected
                    experiment. Performance values depend on the workload
                    and execution environment.
                  </p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* FOOTER */}
        <footer className="flex flex-col gap-2 border-t border-[#202A3A] pt-4 font-mono text-[9px] tracking-[1.2px] text-[#65738B] sm:flex-row sm:justify-between">
          <span>CACHECRAFT / BENCHMARK HISTORY</span>
          <span>RECORD · INSPECT · COMPARE</span>
        </footer>
      </div>
    </main>
  );
}
