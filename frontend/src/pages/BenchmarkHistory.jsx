
import { useEffect, useState } from "react";
import {
  History,
  RefreshCw,
  Database,
  Activity,
  ChevronRight,
  AlertCircle,
  Clock3,
  BarChart3
} from "lucide-react";
import api from "../services/api";

export default function BenchmarkHistory() {
  const [experiments, setExperiments] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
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
    try {
      const response = await api.get(`/benchmarks/${id}`);
      setSelected(response.data.data);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load experiment details."
      );
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const getDate = (item) => {
    const value = item.createdAt || item.created_at || item.timestamp;

    if (!value) return "Date unavailable";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "Date unavailable"
      : date.toLocaleString();
  };

  const getResults = (item) => {
    return item.results || item.result || {};
  };

  const getPolicies = (item) => {
    const results = getResults(item);

    return ["LRU", "LFU", "FIFO"].map((policy) => ({
      policy,
      data: results[policy] || null
    }));
  };

  const StatCard = ({ label, value, icon: Icon }) => (
    <div className="rounded-xl border border-[#303746] bg-[#141a25] p-5">
      <div className="flex justify-between">
        <span className="text-sm text-gray-400">{label}</span>
        <Icon size={18} className="text-[#ed7055]" />
      </div>
      <p className="mt-3 text-3xl font-semibold">{value}</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0b0d12] px-6 py-8 text-white">
      <div className="mx-auto max-w-7xl space-y-8">

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm text-[#ed7055]">
              <History size={16} />
              EXPERIMENT ARCHIVE
            </div>

            <h1 className="mt-3 text-3xl font-semibold">
              Benchmark History
            </h1>

            <p className="mt-2 text-sm text-gray-400">
              Explore and inspect your previously executed cache benchmarks.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchHistory}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-[#303746] px-4 py-2.5 text-sm hover:border-[#ed7055] disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* Overview */}
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Total experiments"
            value={experiments.length}
            icon={Database}
          />

          <StatCard
            label="Available strategies"
            value="3"
            icon={BarChart3}
          />

          <StatCard
            label="Stored results"
            value={experiments.reduce(
              (total, item) => total + getPolicies(item).filter(p => p.data).length,
              0
            )}
            icon={Activity}
          />
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-3 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {/* History list */}
        <div className="overflow-hidden rounded-xl border border-[#303746] bg-[#141a25]">
          <div className="border-b border-[#303746] p-5">
            <h2 className="font-medium">Saved experiments</h2>
            <p className="mt-1 text-xs text-gray-500">
              Select an experiment to inspect its results.
            </p>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-gray-400">
              Loading benchmark history...
            </div>
          ) : experiments.length === 0 ? (
            <div className="p-12 text-center">
              <Database className="mx-auto text-gray-600" size={30} />
              <p className="mt-4 text-gray-300">No experiments found</p>
              <p className="mt-2 text-sm text-gray-500">
                Run a benchmark in Policy Lab to populate this page.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#303746]">
              {experiments.map((item, index) => {
                const id = item.id ?? item.experimentId;
                const config = item.configuration || item.config || {};

                return (
                  <button
                    type="button"
                    key={id ?? index}
                    onClick={() => fetchExperiment(id)}
                    className="flex w-full flex-wrap items-center justify-between gap-4 p-5 text-left transition hover:bg-[#1b2331]"
                  >
                    <div>
                      <p className="font-medium">
                        Experiment #{id ?? index + 1}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock3 size={13} />
                          {getDate(item)}
                        </span>

                        <span>
                          Workload: {config.workload || "N/A"}
                        </span>

                        <span>
                          Capacity: {config.capacity ?? "N/A"}
                        </span>

                        <span>
                          Requests: {config.requestCount ?? "N/A"}
                        </span>
                      </div>
                    </div>

                    <ChevronRight size={18} className="text-gray-500" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected experiment */}
        {selected && (
          <div className="space-y-5 rounded-xl border border-[#ed7055]/30 bg-[#141a25] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#ed7055]">
                  EXPERIMENT DETAILS
                </p>
                <h2 className="mt-2 text-xl font-semibold">
                  Experiment #{selected.id ?? selected.experimentId}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-[#303746] px-3 py-2 text-sm text-gray-400 hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#303746] text-gray-500">
                    <th className="p-3">Policy</th>
                    <th className="p-3">Hit ratio</th>
                    <th className="p-3">Throughput</th>
                    <th className="p-3">Avg latency</th>
                    <th className="p-3">Evictions</th>
                  </tr>
                </thead>

                <tbody>
                  {getPolicies(selected).map(({ policy, data }) => (
                    <tr
                      key={policy}
                      className="border-b border-[#303746] last:border-0"
                    >
                      <td className="p-3 font-medium">{policy}</td>

                      <td className="p-3">
                        {data
                          ? `${(Number(data.hitRatio ?? data.hitRate ?? 0) * 100).toFixed(2)}%`
                          : "—"}
                      </td>

                      <td className="p-3">
                        {data?.throughput?.toLocaleString?.() ?? data?.throughput ?? "—"}
                      </td>

                      <td className="p-3">
                        {data?.avgLatencyUs ?? data?.avgLatency ?? "—"}
                      </td>

                      <td className="p-3">
                        {data?.evictions ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
