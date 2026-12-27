
import { useEffect, useMemo, useState } from "react";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Plus,
  Trash2,
  Database,
  AlertCircle,
  CheckCircle2,
  Clock,
  Activity,
  Layers,
  RefreshCw,
  ArrowDownToLine
} from "lucide-react";

import { runCacheSimulation } from "../services/api";

const INITIAL_OPERATIONS = [
  { type: "SET", key: "A", value: "100" },
  { type: "SET", key: "B", value: "200" },
  { type: "GET", key: "A", value: "" },
  { type: "SET", key: "C", value: "300" },
  { type: "GET", key: "B", value: "" },
  { type: "SET", key: "D", value: "400" }
];

const POLICIES = [
  {
    id: "LRU",
    name: "Least Recently Used",
    description:
      "Evicts the entry that has not been accessed for the longest time."
  },
  {
    id: "LFU",
    name: "Least Frequently Used",
    description:
      "Evicts the entry with the lowest access frequency."
  },
  {
    id: "FIFO",
    name: "First In First Out",
    description: "Evicts the oldest inserted entry."
  }
];

const EVENT_META = {
  INSERT: {
    label: "INSERT",
    color: "text-emerald-400",
    dot: "bg-emerald-400",
    description: "A new key was added to the cache."
  },
  HIT: {
    label: "CACHE HIT",
    color: "text-sky-400",
    dot: "bg-sky-400",
    description: "The requested key was found in the cache."
  },
  MISS: {
    label: "CACHE MISS",
    color: "text-amber-400",
    dot: "bg-amber-400",
    description: "The requested key was not present in the cache."
  },
  EVICTION: {
    label: "EVICTION",
    color: "text-rose-400",
    dot: "bg-rose-400",
    description: "An entry was removed to make room for another entry."
  },
  EXPIRATION: {
    label: "EXPIRATION",
    color: "text-orange-400",
    dot: "bg-orange-400",
    description: "An entry expired and was removed from the cache."
  },
  UPDATE: {
    label: "UPDATE",
    color: "text-violet-400",
    dot: "bg-violet-400",
    description: "An existing cache entry was updated."
  }
};

function Metric({ label, value, icon: Icon, color }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.07] bg-[#151719] p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider sm:tracking-[0.16em] text-zinc-500">
          {label}
        </span>
        <Icon size={15} className={`${color} shrink-0`} />
      </div>
      <div className="mt-2 sm:mt-3 break-words text-xl sm:text-2xl font-semibold tracking-tight text-zinc-100">
        {value}
      </div>
    </div>
  );
}

function SectionHeader({ number, title, subtitle, right }) {
  return (
    <div className="mb-4 sm:mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-[10px] font-bold tracking-[0.18em] text-[#f08b70]">
            {number}
          </span>
          <h2 className="text-sm font-semibold text-zinc-100">{title}</h2>
        </div>
        {subtitle && (
          <p className="mt-1 max-w-xl text-xs leading-5 text-zinc-500">
            {subtitle}
          </p>
        )}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

function EmptyState({ title, description, icon: Icon = Database }) {
  return (
    <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.015] px-4 py-6 text-center">
      <div className="mb-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
        <Icon size={20} className="text-zinc-500" />
      </div>
      <p className="text-sm font-medium text-zinc-300">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">
        {description}
      </p>
    </div>
  );
}

export default function CacheSimulator() {
  const [policy, setPolicy] = useState("LRU");
  const [capacity, setCapacity] = useState(3);

  const [operations, setOperations] = useState(INITIAL_OPERATIONS);
  const [opType, setOpType] = useState("GET");
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");

  const [simulation, setSimulation] = useState(null);
  const [lastPayload, setLastPayload] = useState(null);

  const [currentStep, setCurrentStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const history = simulation?.history ?? [];
  const currentEvent = history[currentStep] ?? null;
  const visibleState = currentEvent?.cacheState ?? [];
  const finalStats = simulation?.finalStats;

  const selectedPolicy = POLICIES.find((item) => item.id === policy);

  const progress = history.length
    ? ((currentStep + 1) / history.length) * 100
    : 0;

  useEffect(() => {
    if (!playing || history.length === 0) return;

    const timer = setInterval(() => {
      setCurrentStep((previous) => {
        if (previous >= history.length - 1) {
          setPlaying(false);
          return previous;
        }

        return previous + 1;
      });
    }, 900);

    return () => clearInterval(timer);
  }, [playing, history.length]);

  const eventCounts = useMemo(() => {
    const counts = {
      hits: 0,
      misses: 0,
      inserts: 0,
      evictions: 0,
      expirations: 0,
      updates: 0
    };

    history.slice(0, currentStep + 1).forEach((event) => {
      switch (event.event) {
        case "HIT":
          counts.hits++;
          break;
        case "MISS":
          counts.misses++;
          break;
        case "INSERT":
          counts.inserts++;
          break;
        case "EVICTION":
          counts.evictions++;
          break;
        case "EXPIRATION":
          counts.expirations++;
          break;
        case "UPDATE":
          counts.updates++;
          break;
        default:
          break;
      }
    });

    return counts;
  }, [history, currentStep]);

  const hitRatio =
    eventCounts.hits + eventCounts.misses > 0
      ? (
          (eventCounts.hits /
            (eventCounts.hits + eventCounts.misses)) *
          100
        ).toFixed(1)
      : "0.0";

  const resetPlayback = () => {
    setPlaying(false);
    setCurrentStep(0);
  };

  const resetAll = () => {
    resetPlayback();
    setSimulation(null);
    setLastPayload(null);
    setError("");
  };

  const addOperation = () => {
    const cleanKey = key.trim();
    const cleanValue = value.trim();

    if (!cleanKey) {
      setError("Please enter a cache key.");
      return;
    }

    if (opType === "SET" && !cleanValue) {
      setError("Please enter a value for the SET operation.");
      return;
    }

    const newOperation = {
      type: opType,
      key: cleanKey,
      value: opType === "SET" ? cleanValue : ""
    };

    setOperations((previous) => [...previous, newOperation]);
    setKey("");
    setValue("");
    setError("");
    resetAll();
  };

  const removeOperation = (index) => {
    setOperations((previous) =>
      previous.filter((_, i) => i !== index)
    );
    resetAll();
  };

  const clearSequence = () => {
    setOperations([]);
    resetAll();
  };

  const executeSimulation = async (payload) => {
    setLoading(true);
    setPlaying(false);
    setSimulation(null);
    setCurrentStep(0);
    setError("");

    try {
      const result = await runCacheSimulation(payload);

      if (!result || !Array.isArray(result.history)) {
        throw new Error(
          "Invalid response received from the simulation API."
        );
      }

      setSimulation(result);
      setLastPayload(payload);
      setCurrentStep(0);
    } catch (err) {
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Something went wrong while running the simulation.";

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleRun = async () => {
    const parsedCapacity = Number(capacity);

    if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
      setError("Cache capacity must be a positive integer.");
      return;
    }

    if (operations.length === 0) {
      setError(
        "Add at least one operation before running the simulation."
      );
      return;
    }

    const payload = {
      policy,
      capacity: parsedCapacity,
      operations: operations.map((operation) => ({
        type: operation.type.toLowerCase(),
        key: operation.key,
        ...(operation.type === "SET"
          ? { value: operation.value }
          : {})
      }))
    };

    await executeSimulation(payload);
  };

  const retrySimulation = async () => {
    if (!lastPayload) {
      await handleRun();
      return;
    }

    await executeSimulation(lastPayload);
  };

  const goToStep = (step) => {
    if (history.length === 0) return;

    const safeStep = Math.max(
      0,
      Math.min(step, history.length - 1)
    );

    setPlaying(false);
    setCurrentStep(safeStep);
  };

  const togglePlayback = () => {
    if (history.length === 0) return;

    if (currentStep >= history.length - 1 && !playing) {
      setCurrentStep(0);
    }

    setPlaying((previous) => !previous);
  };

  const getEventDescription = (event) => {
    if (!event) return "";

    const type = event.event;
    const eventKey = event.key ?? "unknown";

    if (type === "EVICTION") {
      return event.reason
        ? `Key ${eventKey} was removed. Reason: ${event.reason}.`
        : `Key ${eventKey} was evicted from the cache.`;
    }

    if (type === "HIT") {
      return `Key ${eventKey} was found in the cache. This request was served from memory.`;
    }

    if (type === "MISS") {
      return `Key ${eventKey} was not found in the cache.`;
    }

    if (type === "INSERT") {
      return `Key ${eventKey} was inserted into the cache.`;
    }

    if (type === "UPDATE") {
      return `Key ${eventKey} was updated in the cache.`;
    }

    if (type === "EXPIRATION") {
      return `Key ${eventKey} expired and was removed.`;
    }

    return EVENT_META[type]?.description ?? "Cache operation recorded.";
  };

  return (
    <div className="w-full min-w-0 space-y-5 sm:space-y-6 pb-8 sm:pb-10">
      {/* PAGE HEADER */}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-[#f08b70]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f08b70]" />
            PERFORMANCE / CACHE SIMULATOR
          </div>

          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">
            Cache Simulator
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-500">
            Execute cache operations step by step. Observe cache hits,
            misses, insertions and eviction decisions in real time.
          </p>
        </div>

        <div className="flex w-fit max-w-full items-center gap-2 rounded-lg border border-white/[0.08] bg-[#151719] px-3 py-2">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              loading
                ? "animate-pulse bg-amber-400"
                : simulation
                  ? "bg-emerald-400"
                  : "bg-zinc-600"
            }`}
          />
          <span className="text-[10px] font-semibold tracking-wider text-zinc-400">
            {loading
              ? "RUNNING"
              : simulation
                ? "SIMULATION READY"
                : "IDLE"}
          </span>
        </div>
      </div>

      {/* ERROR STATE */}
      {error && (
        <div className="flex min-w-0 flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-3 sm:p-4">
          <div className="flex min-w-0 items-start gap-3">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0 text-rose-400"
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-rose-300">
                Simulation error
              </p>
              <p className="mt-1 break-words text-xs leading-5 text-rose-300/70">
                {error}
              </p>
            </div>
          </div>

          <button
            onClick={retrySimulation}
            disabled={loading}
            className="flex w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-lg border border-rose-400/20 px-3 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-400/10 disabled:opacity-50"
          >
            <RefreshCw size={13} />
            Retry
          </button>
        </div>
      )}

      {/* METRICS */}
      <div className="grid min-w-0 grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        <Metric
          label="Cache Hits"
          value={eventCounts.hits}
          icon={CheckCircle2}
          color="text-sky-400"
        />
        <Metric
          label="Cache Misses"
          value={eventCounts.misses}
          icon={AlertCircle}
          color="text-amber-400"
        />
        <Metric
          label="Evictions"
          value={eventCounts.evictions}
          icon={ArrowDownToLine}
          color="text-rose-400"
        />
        <Metric
          label="Hit Ratio"
          value={`${hitRatio}%`}
          icon={Activity}
          color="text-emerald-400"
        />
      </div>

      {/* MAIN CONFIGURATION + CACHE STATE */}
      <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-[0.85fr_1.15fr]">
        {/* LEFT: CONFIGURATION */}
        <section className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#151719] p-3 sm:p-5">
          <SectionHeader
            number="01"
            title="Simulation Configuration"
            subtitle="Define the cache strategy and request sequence."
            right={
              <button
                onClick={resetAll}
                className="flex items-center gap-1.5 text-xs text-zinc-500 transition hover:text-zinc-200"
              >
                <RotateCcw size={13} />
                Reset
              </button>
            }
          />

          {/* POLICY */}
          <div className="min-w-0">
            <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Eviction Policy
            </label>

            <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-3">
              {POLICIES.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setPolicy(item.id);
                    resetAll();
                  }}
                  className={`min-w-0 rounded-xl border px-2 py-3 text-center transition ${
                    policy === item.id
                      ? "border-[#f08b70]/50 bg-[#f08b70]/[0.09] text-[#f08b70]"
                      : "border-white/[0.07] bg-white/[0.02] text-zinc-500 hover:border-white/20 hover:text-zinc-300"
                  }`}
                >
                  <span className="block text-sm font-semibold">
                    {item.id}
                  </span>
                  <span className="mt-1 block text-[10px] leading-4 sm:text-[9px]">
                    {item.name}
                  </span>
                </button>
              ))}
            </div>

            <p className="mt-2 min-h-8 text-xs leading-5 text-zinc-500">
              {selectedPolicy?.description}
            </p>
          </div>

          {/* CAPACITY */}
          <div className="mt-5">
            <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Cache Capacity
            </label>

            <input
              type="number"
              min="1"
              value={capacity}
              onChange={(event) => {
                setCapacity(event.target.value);
                resetAll();
              }}
              className="w-full min-w-0 rounded-lg border border-white/[0.08] bg-[#101214] px-3 py-3 text-sm text-zinc-200 outline-none transition focus:border-[#f08b70]/50"
            />

            <p className="mt-1.5 text-[10px] text-zinc-600">
              Maximum number of entries allowed in memory.
            </p>
          </div>

          {/* ADD OPERATION */}
          <div className="mt-6 border-t border-white/[0.07] pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-zinc-200">
                Add Operation
              </h3>
              <span className="text-[10px] text-zinc-600">
                REQUEST BUILDER
              </span>
            </div>

            <div className="grid min-w-0 grid-cols-[0.65fr_1fr] gap-2">
              <select
                value={opType}
                onChange={(event) => setOpType(event.target.value)}
                className="min-w-0 rounded-lg border border-white/[0.08] bg-[#101214] px-2 sm:px-3 py-2.5 text-xs text-zinc-300 outline-none focus:border-[#f08b70]/50"
              >
                <option value="GET">GET</option>
                <option value="SET">SET</option>
              </select>

              <input
                value={key}
                onChange={(event) => setKey(event.target.value)}
                placeholder="Cache key"
                className="min-w-0 w-full rounded-lg border border-white/[0.08] bg-[#101214] px-2 sm:px-3 py-2.5 text-xs text-zinc-300 outline-none placeholder:text-zinc-700 focus:border-[#f08b70]/50"
              />
            </div>

            {opType === "SET" && (
              <input
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="Value to store"
                className="mt-2 w-full min-w-0 rounded-lg border border-white/[0.08] bg-[#101214] px-3 py-2.5 text-xs text-zinc-300 outline-none placeholder:text-zinc-700 focus:border-[#f08b70]/50"
              />
            )}

            <button
              onClick={addOperation}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-[#f08b70]/40 hover:bg-[#f08b70]/[0.06] hover:text-[#f08b70]"
            >
              <Plus size={14} />
              Add to Sequence
            </button>
          </div>

          {/* OPERATION QUEUE */}
          <div className="mt-6 border-t border-white/[0.07] pt-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-xs font-semibold text-zinc-200">
                  Request Sequence
                </h3>
                <p className="mt-1 text-[10px] text-zinc-600">
                  {operations.length} operations queued
                </p>
              </div>

              <button
                onClick={clearSequence}
                disabled={operations.length === 0 || loading}
                className="flex shrink-0 items-center gap-1 text-[10px] text-zinc-600 transition hover:text-rose-400 disabled:opacity-30"
              >
                <Trash2 size={12} />
                Clear
              </button>
            </div>

            <div className="max-h-[260px] space-y-2 overflow-y-auto overscroll-contain pr-1">
              {operations.length === 0 ? (
                <EmptyState
                  title="No operations yet"
                  description="Add GET or SET operations to build your request sequence."
                  icon={Layers}
                />
              ) : (
                operations.map((operation, index) => (
                  <div
                    key={`${operation.type}-${operation.key}-${index}`}
                    className="group flex min-w-0 items-center gap-2 sm:gap-3 rounded-lg border border-white/[0.06] bg-[#101214] px-2 sm:px-3 py-2.5"
                  >
                    <span className="w-5 sm:w-6 shrink-0 text-[10px] tabular-nums text-zinc-600">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span
                      className={`shrink-0 rounded px-2 py-1 text-[9px] font-bold tracking-wider ${
                        operation.type === "GET"
                          ? "bg-sky-400/10 text-sky-400"
                          : "bg-emerald-400/10 text-emerald-400"
                      }`}
                    >
                      {operation.type}
                    </span>

                    <span className="min-w-0 flex-1 truncate font-mono text-xs text-zinc-300">
                      {operation.key}
                      {operation.type === "SET" && (
                        <span className="text-zinc-600">
                          {" "}
                          ← {operation.value}
                        </span>
                      )}
                    </span>

                    <button
                      onClick={() => removeOperation(index)}
                      disabled={loading}
                      aria-label={`Remove operation ${index + 1}`}
                      className="shrink-0 text-zinc-500 transition hover:text-rose-400 sm:opacity-0 sm:group-hover:opacity-100 disabled:opacity-30"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            onClick={handleRun}
            disabled={loading || operations.length === 0}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#f08b70] py-3 text-xs font-bold tracking-wide text-[#171311] transition hover:bg-[#f59b83] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <>
                <RefreshCw size={15} className="animate-spin" />
                Running Simulation...
              </>
            ) : (
              <>
                <Play size={15} fill="currentColor" />
                Run Simulation
              </>
            )}
          </button>

          <p className="mt-2 text-center text-[10px] leading-4 text-zinc-600">
            Executes the sequence against your backend cache engine.
          </p>
        </section>

        {/* RIGHT: CACHE INSPECTOR */}
        <section className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#151719] p-3 sm:p-5">
          <SectionHeader
            number="02"
            title="Live Cache Inspector"
            subtitle="Observe the cache contents at the selected step."
            right={
              simulation && (
                <span className="rounded-md border border-emerald-400/20 bg-emerald-400/[0.06] px-2 py-1 text-[9px] font-semibold tracking-wider text-emerald-400">
                  REPLAY ACTIVE
                </span>
              )
            }
          />

          <div className="mb-4 sm:mb-5 grid grid-cols-3 gap-2">
            <div className="min-w-0 rounded-lg bg-[#101214] p-2 sm:p-3">
              <p className="text-[8px] sm:text-[9px] uppercase tracking-wider text-zinc-600">
                Capacity
              </p>
              <p className="mt-1 text-base sm:text-lg font-semibold text-zinc-200">
                {capacity}
              </p>
            </div>

            <div className="min-w-0 rounded-lg bg-[#101214] p-2 sm:p-3">
              <p className="text-[8px] sm:text-[9px] uppercase tracking-wider text-zinc-600">
                Entries
              </p>
              <p className="mt-1 text-base sm:text-lg font-semibold text-zinc-200">
                {visibleState.length}
              </p>
            </div>

            <div className="min-w-0 rounded-lg bg-[#101214] p-2 sm:p-3">
              <p className="text-[8px] sm:text-[9px] uppercase tracking-wider text-zinc-600">
                Free Slots
              </p>
              <p className="mt-1 text-base sm:text-lg font-semibold text-zinc-200">
                {Math.max(0, capacity - visibleState.length)}
              </p>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-[250px] sm:min-h-[300px] flex-col items-center justify-center">
              <RefreshCw
                size={24}
                className="animate-spin text-[#f08b70]"
              />
              <p className="mt-4 text-sm text-zinc-300">
                Executing cache operations
              </p>
              <p className="mt-1 px-3 text-center text-xs text-zinc-600">
                Waiting for the backend simulation response...
              </p>
            </div>
          ) : !simulation ? (
            <EmptyState
              title="Cache is waiting for operations"
              description="Configure your cache, build a request sequence and run the simulation to inspect memory."
            />
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Memory Slots
                </span>
                <span className="font-mono text-[9px] sm:text-[10px] text-zinc-600">
                  {visibleState.length} / {capacity} OCCUPIED
                </span>
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                {Array.from({ length: capacity }).map((_, index) => {
                  const entry = visibleState[index];

                  return (
                    <div
                      key={index}
                      className={`relative min-w-0 min-h-[100px] rounded-xl border p-3 transition ${
                        entry
                          ? "border-[#f08b70]/20 bg-[#f08b70]/[0.035]"
                          : "border-dashed border-white/[0.08] bg-[#101214]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[9px] font-semibold tracking-wider text-zinc-600">
                          SLOT {String(index + 1).padStart(2, "0")}
                        </span>

                        {entry ? (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                        ) : (
                          <span className="text-[9px] text-zinc-700">
                            EMPTY
                          </span>
                        )}
                      </div>

                      {entry ? (
                        <div className="mt-3 min-w-0">
                          <p className="truncate font-mono text-base font-semibold text-zinc-100">
                            {entry.key}
                          </p>
                          <p className="mt-1 truncate font-mono text-xs text-zinc-500">
                            {String(entry.value ?? "—")}
                          </p>

                          {entry.frequency !== undefined && (
                            <p className="mt-2 text-[9px] text-zinc-600">
                              FREQUENCY: {entry.frequency}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="mt-4 text-xs text-zinc-700">
                          No entry
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-white/[0.06] pt-4">
                <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Occupied
                </div>
                <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                  <span className="h-2 w-2 rounded-full border border-zinc-600" />
                  Empty
                </div>
                <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                  <span className="h-2 w-2 rounded-full bg-[#f08b70]" />
                  Active cache
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* EVENT TIMELINE */}
      <section className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#151719] p-3 sm:p-5">
        <SectionHeader
          number="03"
          title="Event Replay"
          subtitle="Move through the execution timeline and understand every cache decision."
          right={
            simulation && (
              <span className="font-mono text-[9px] sm:text-[10px] text-zinc-500">
                STEP {String(currentStep + 1).padStart(2, "0")} /{" "}
                {String(history.length).padStart(2, "0")}
              </span>
            )
          }
        />

        {loading ? (
          <EmptyState
            title="Preparing event timeline"
            description="The event history will appear once the simulation completes."
            icon={Clock}
          />
        ) : !simulation || history.length === 0 ? (
          <EmptyState
            title="No events to replay"
            description="Run a simulation to generate an event-by-event execution timeline."
            icon={Activity}
          />
        ) : (
          <>
            {/* PLAYBACK CONTROLS */}
            <div className="mb-5 min-w-0 rounded-xl border border-white/[0.06] bg-[#101214] p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    onClick={() => goToStep(0)}
                    disabled={currentStep === 0}
                    aria-label="Go to first event"
                    className="rounded-lg border border-white/[0.08] p-2 text-zinc-400 transition hover:bg-white/[0.06] disabled:opacity-30"
                  >
                    <SkipBack size={15} />
                  </button>

                  <button
                    onClick={() => goToStep(currentStep - 1)}
                    disabled={currentStep === 0}
                    aria-label="Previous event"
                    className="rounded-lg border border-white/[0.08] p-2 text-zinc-400 transition hover:bg-white/[0.06] disabled:opacity-30"
                  >
                    <SkipBack size={15} />
                  </button>

                  <button
                    onClick={togglePlayback}
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f08b70] text-[#171311] transition hover:bg-[#f59b83]"
                    aria-label={playing ? "Pause replay" : "Play replay"}
                  >
                    {playing ? (
                      <Pause size={15} fill="currentColor" />
                    ) : (
                      <Play size={15} fill="currentColor" />
                    )}
                  </button>

                  <button
                    onClick={() => goToStep(currentStep + 1)}
                    disabled={currentStep >= history.length - 1}
                    aria-label="Next event"
                    className="rounded-lg border border-white/[0.08] p-2 text-zinc-400 transition hover:bg-white/[0.06] disabled:opacity-30"
                  >
                    <SkipForward size={15} />
                  </button>

                  <button
                    onClick={() => {
                      setPlaying(false);
                      setCurrentStep(0);
                    }}
                    aria-label="Restart replay"
                    className="rounded-lg border border-white/[0.08] p-2 text-zinc-400 transition hover:bg-white/[0.06]"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-[9px] uppercase tracking-wider text-zinc-600">
                    Replay progress
                  </p>
                  <p className="mt-1 font-mono text-sm text-zinc-300">
                    {Math.round(progress)}%
                  </p>
                </div>
              </div>

              <input
                type="range"
                min="0"
                max={Math.max(0, history.length - 1)}
                value={currentStep}
                onChange={(event) =>
                  goToStep(Number(event.target.value))
                }
                className="mt-5 w-full cursor-pointer accent-[#f08b70]"
              />

              <div className="mt-2 flex justify-between text-[9px] text-zinc-600">
                <span>START</span>
                <span>EVENT {currentStep + 1}</span>
                <span>END</span>
              </div>
            </div>

            {/* CURRENT EVENT */}
            <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="min-w-0 rounded-xl border border-white/[0.06] bg-[#101214] p-3 sm:p-4">
                <p className="mb-3 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Current Event
                </p>

                {currentEvent && (
                  <>
                    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                          EVENT_META[currentEvent.event]?.dot ??
                          "bg-zinc-500"
                        }`}
                      />

                      <span
                        className={`min-w-0 text-xs sm:text-sm font-bold tracking-wide ${
                          EVENT_META[currentEvent.event]?.color ??
                          "text-zinc-300"
                        }`}
                      >
                        {EVENT_META[currentEvent.event]?.label ??
                          currentEvent.event}
                      </span>

                      <span className="ml-auto shrink-0 rounded-md bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-zinc-500">
                        #{currentEvent.step ?? currentStep + 1}
                      </span>
                    </div>

                    <p className="mt-4 break-words text-sm leading-6 text-zinc-300">
                      {getEventDescription(currentEvent)}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="min-w-0 rounded-lg bg-white/[0.03] p-2.5 sm:p-3">
                        <p className="text-[9px] uppercase tracking-wider text-zinc-600">
                          Key
                        </p>
                        <p className="mt-1 truncate font-mono text-sm text-zinc-200">
                          {currentEvent.key ?? "—"}
                        </p>
                      </div>

                      <div className="min-w-0 rounded-lg bg-white/[0.03] p-2.5 sm:p-3">
                        <p className="text-[9px] uppercase tracking-wider text-zinc-600">
                          Policy
                        </p>
                        <p className="mt-1 truncate text-sm font-semibold text-zinc-200">
                          {currentEvent.policy ?? policy}
                        </p>
                      </div>
                    </div>

                    {currentEvent.reason && (
                      <div className="mt-3 rounded-lg border border-rose-400/10 bg-rose-400/[0.04] p-3">
                        <p className="text-[9px] font-semibold uppercase tracking-wider text-rose-400">
                          Decision Reason
                        </p>
                        <p className="mt-1 break-words text-xs leading-5 text-zinc-400">
                          {currentEvent.reason}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* EVENT COUNTS */}
              <div className="min-w-0 rounded-xl border border-white/[0.06] bg-[#101214] p-3 sm:p-4">
                <p className="mb-4 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  Execution Summary
                </p>

                <div className="space-y-4">
                  {[
                    {
                      label: "Hits",
                      value: eventCounts.hits,
                      color: "bg-sky-400"
                    },
                    {
                      label: "Misses",
                      value: eventCounts.misses,
                      color: "bg-amber-400"
                    },
                    {
                      label: "Insertions",
                      value: eventCounts.inserts,
                      color: "bg-emerald-400"
                    },
                    {
                      label: "Evictions",
                      value: eventCounts.evictions,
                      color: "bg-rose-400"
                    }
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="mb-1.5 flex justify-between text-xs">
                        <span className="text-zinc-500">
                          {item.label}
                        </span>
                        <span className="font-mono text-zinc-300">
                          {item.value}
                        </span>
                      </div>

                      <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                        <div
                          className={`h-full rounded-full ${item.color} transition-all duration-300`}
                          style={{
                            width: `${
                              currentStep >= 0
                                ? (item.value /
                                    Math.max(1, currentStep + 1)) *
                                  100
                                : 0
                            }%`
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* FULL EVENT LIST */}
            <div className="mt-5 min-w-0 border-t border-white/[0.06] pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-zinc-300">
                  Event Log
                </h3>
                <span className="text-[10px] text-zinc-600">
                  Select an event to inspect it
                </span>
              </div>

              <div className="max-h-[260px] space-y-1.5 overflow-y-auto overflow-x-hidden overscroll-contain pr-1">
                {history.map((event, index) => {
                  const meta = EVENT_META[event.event] ?? {};
                  const active = index === currentStep;

                  return (
                    <button
                      key={`${event.step ?? index}-${event.event}-${event.key}`}
                      onClick={() => goToStep(index)}
                      className={`flex w-full min-w-0 items-center gap-2 sm:gap-3 rounded-lg border px-2 sm:px-3 py-2.5 text-left transition ${
                        active
                          ? "border-[#f08b70]/30 bg-[#f08b70]/[0.07]"
                          : "border-transparent bg-white/[0.015] hover:border-white/[0.07] hover:bg-white/[0.035]"
                      }`}
                    >
                      <span className="w-5 sm:w-6 shrink-0 font-mono text-[10px] text-zinc-600">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          meta.dot ?? "bg-zinc-500"
                        }`}
                      />

                      <span
                        className={`w-[68px] sm:w-20 shrink-0 text-[9px] sm:text-[10px] font-bold ${
                          meta.color ?? "text-zinc-400"
                        }`}
                      >
                        {event.event}
                      </span>

                      <span className="min-w-0 flex-1 truncate font-mono text-xs text-zinc-400">
                        {event.key ?? "—"}
                      </span>

                      {active && (
                        <span className="shrink-0 text-[8px] sm:text-[9px] font-semibold tracking-wider text-[#f08b70]">
                          ACTIVE
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </section>

      {/* FINAL RESULT */}
      {simulation && finalStats && (
        <section className="min-w-0 rounded-2xl border border-white/[0.07] bg-[#151719] p-3 sm:p-5">
          <SectionHeader
            number="04"
            title="Simulation Results"
            subtitle="Final metrics returned by the cache engine."
            right={
              <span className="flex items-center gap-1.5 text-[10px] font-semibold text-emerald-400">
                <CheckCircle2 size={13} />
                COMPLETED
              </span>
            }
          />

          <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
            {[
              {
                label: "Total Requests",
                value:
                  finalStats.totalRequests ??
                  simulation.totalEvents ??
                  history.length
              },
              {
                label: "Hits",
                value: finalStats.hits ?? eventCounts.hits
              },
              {
                label: "Misses",
                value: finalStats.misses ?? eventCounts.misses
              },
              {
                label: "Evictions",
                value: finalStats.evictions ?? eventCounts.evictions
              }
            ].map((item) => (
              <div
                key={item.label}
                className="min-w-0 rounded-xl border border-white/[0.06] bg-[#101214] p-3 sm:p-4"
              >
                <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-600">
                  {item.label}
                </p>
                <p className="mt-2 break-words text-lg sm:text-xl font-semibold text-zinc-100">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-zinc-600">
                Strategy executed
              </p>
              <p className="mt-1 break-words text-sm font-semibold text-zinc-200">
                {simulation.policy ?? policy} · Capacity{" "}
                {simulation.capacity ?? capacity}
              </p>
            </div>

            <button
              onClick={retrySimulation}
              disabled={loading}
              className="flex w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-lg border border-white/[0.08] px-3 py-2 text-xs text-zinc-400 transition hover:border-[#f08b70]/30 hover:text-[#f08b70] disabled:opacity-40"
            >
              <RefreshCw size={13} />
              Run Again
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
