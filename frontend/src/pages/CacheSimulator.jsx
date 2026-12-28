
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
  ArrowDownToLine,
  Cpu,
  Terminal,
  ChevronRight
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
    description: "Removes the entry that has been idle for the longest time."
  },
  {
    id: "LFU",
    name: "Least Frequently Used",
    description: "Removes the entry with the lowest access frequency."
  },
  {
    id: "FIFO",
    name: "First In First Out",
    description: "Removes the oldest inserted cache entry."
  }
];

const EVENT_META = {
  INSERT: {
    label: "INSERT",
    color: "text-[#36D9A0]",
    dot: "bg-[#36D9A0]",
    description: "A new key was added to the cache."
  },
  HIT: {
    label: "CACHE HIT",
    color: "text-[#638CFF]",
    dot: "bg-[#638CFF]",
    description: "The requested key was found in the cache."
  },
  MISS: {
    label: "CACHE MISS",
    color: "text-[#36D9E8]",
    dot: "bg-[#36D9E8]",
    description: "The requested key was not present in the cache."
  },
  EVICTION: {
    label: "EVICTION",
    color: "text-[#F08080]",
    dot: "bg-[#F08080]",
    description: "An entry was removed to make room for another entry."
  },
  EXPIRATION: {
    label: "EXPIRATION",
    color: "text-[#36D9E8]",
    dot: "bg-[#36D9E8]",
    description: "An entry expired and was removed from the cache."
  },
  UPDATE: {
    label: "UPDATE",
    color: "text-[#A78BFA]",
    dot: "bg-[#A78BFA]",
    description: "An existing cache entry was updated."
  }
};

function Metric({ label, value, icon: Icon, accent }) {
  return (
    <div className="min-w-0 border border-[#202A3A] bg-[#111827] p-4 transition-colors hover:border-[#638CFF]/40">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8290A5]">
          {label}
        </span>
        <Icon size={16} className={accent} />
      </div>
      <p className="mt-3 font-mono text-2xl font-semibold tracking-tight text-[#E5ECF7]">
        {value}
      </p>
    </div>
  );
}

function SectionHeader({ number, title, subtitle, right }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] font-bold tracking-widest text-[#638CFF]">
            {number}
          </span>
          <h2 className="text-sm font-semibold text-[#E5ECF7]">
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="mt-1.5 max-w-xl text-xs leading-5 text-[#8290A5]">
            {subtitle}
          </p>
        )}
      </div>
      {right}
    </div>
  );
}

function EmptyState({ title, description, icon: Icon = Database }) {
  return (
    <div className="flex min-h-[190px] flex-col items-center justify-center border border-dashed border-[#26344A] bg-[#0B1220] px-5 py-8 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center border border-[#26344A] bg-[#111827]">
        <Icon size={19} className="text-[#638CFF]" />
      </div>
      <p className="text-sm font-medium text-[#DCE5F3]">{title}</p>
      <p className="mt-1.5 max-w-sm text-xs leading-5 text-[#8290A5]">
        {description}
      </p>
    </div>
  );
}

function SmallLabel({ children }) {
  return (
    <label className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-[0.13em] text-[#8290A5]">
      {children}
    </label>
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

    setOperations((previous) => [
      ...previous,
      {
        type: opType,
        key: cleanKey,
        value: opType === "SET" ? cleanValue : ""
      }
    ]);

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
      setError("Add at least one operation before running the simulation.");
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
    <div className="w-full min-w-0 space-y-7 pb-10 text-[#E5ECF7]">

      {/* PAGE HEADER */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#638CFF]">
            <span>PERFORMANCE</span>
            <ChevronRight size={12} />
            <span className="text-[#8290A5]">CACHE SIMULATOR</span>
          </div>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#F0F5FC] sm:text-4xl">
            Cache Simulator
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-[#8290A5]">
            Step through cache operations, inspect memory and understand
            how eviction policies make decisions.
          </p>
        </div>

        <div className="flex w-fit items-center gap-2 border border-[#202A3A] bg-[#111827] px-3 py-2">
          <span
            className={`h-2 w-2 rounded-full ${
              loading
                ? "animate-pulse bg-[#638CFF]"
                : simulation
                  ? "bg-[#36D9A0]"
                  : "bg-[#64748B]"
            }`}
          />
          <span className="font-mono text-[10px] font-semibold tracking-wider text-[#A7B4C8]">
            {loading
              ? "EXECUTING"
              : simulation
                ? "SIMULATION READY"
                : "AWAITING INPUT"}
          </span>
        </div>
      </header>

      {/* ERROR */}
      {error && (
        <div className="flex flex-col gap-3 border border-[#F08080]/25 bg-[#F08080]/[0.06] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle size={17} className="mt-0.5 shrink-0 text-[#F08080]" />
            <div>
              <p className="text-sm font-medium text-[#F2A0A0]">
                Simulation error
              </p>
              <p className="mt-1 break-words text-xs text-[#C98C8C]">
                {error}
              </p>
            </div>
          </div>

          <button
            onClick={retrySimulation}
            disabled={loading}
            className="flex items-center justify-center gap-2 border border-[#F08080]/25 px-3 py-2 text-xs text-[#F2A0A0] transition hover:bg-[#F08080]/10 disabled:opacity-50"
          >
            <RefreshCw size={13} />
            Retry
          </button>
        </div>
      )}

      {/* EXECUTION METRICS */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity size={15} className="text-[#638CFF]" />
            <h2 className="text-sm font-semibold">Execution metrics</h2>
          </div>
          <span className="font-mono text-[9px] tracking-wider text-[#64748B]">
            LIVE REPLAY DATA
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          <Metric
            label="Cache Hits"
            value={eventCounts.hits}
            icon={CheckCircle2}
            accent="text-[#36D9A0]"
          />
          <Metric
            label="Cache Misses"
            value={eventCounts.misses}
            icon={AlertCircle}
            accent="text-[#36D9E8]"
          />
          <Metric
            label="Evictions"
            value={eventCounts.evictions}
            icon={ArrowDownToLine}
            accent="text-[#F08080]"
          />
          <Metric
            label="Hit Ratio"
            value={`${hitRatio}%`}
            icon={Activity}
            accent="text-[#638CFF]"
          />
        </div>
      </section>

      {/* MAIN WORKSPACE */}
      <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[0.9fr_1.1fr]">

        {/* CONFIGURATION */}
        <section className="min-w-0 border border-[#202A3A] bg-[#111827] p-4 sm:p-5">
          <SectionHeader
            number="01"
            title="Simulation Setup"
            subtitle="Configure the cache engine and construct your request sequence."
            right={
              <button
                onClick={resetAll}
                className="flex items-center gap-1.5 text-xs text-[#8290A5] transition hover:text-[#638CFF]"
              >
                <RotateCcw size={13} />
                Reset
              </button>
            }
          />

          <div>
            <SmallLabel>Eviction Policy</SmallLabel>

            <div className="grid grid-cols-3 gap-2">
              {POLICIES.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setPolicy(item.id);
                    resetAll();
                  }}
                  className={`min-w-0 border p-3 text-left transition ${
                    policy === item.id
                      ? "border-[#638CFF]/60 bg-[#638CFF]/[0.09]"
                      : "border-[#202A3A] bg-[#0B1220] hover:border-[#40516C]"
                  }`}
                >
                  <span
                    className={`block font-mono text-sm font-bold ${
                      policy === item.id
                        ? "text-[#83A5FF]"
                        : "text-[#C4D0E0]"
                    }`}
                  >
                    {item.id}
                  </span>
                  <span className="mt-1 block text-[9px] leading-4 text-[#8290A5]">
                    {item.name}
                  </span>
                  {policy === item.id && (
                    <div className="mt-2 h-0.5 w-6 bg-[#638CFF]" />
                  )}
                </button>
              ))}
            </div>

            <p className="mt-3 min-h-8 text-xs leading-5 text-[#8290A5]">
              {selectedPolicy?.description}
            </p>
          </div>

          <div className="mt-5 border-t border-[#202A3A] pt-5">
            <SmallLabel>Cache Capacity</SmallLabel>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min="1"
                value={capacity}
                onChange={(event) => {
                  setCapacity(event.target.value);
                  resetAll();
                }}
                className="w-full border border-[#26344A] bg-[#0B1220] px-3 py-3 font-mono text-sm text-[#E5ECF7] outline-none transition focus:border-[#638CFF]"
              />
              <div className="shrink-0 border border-[#202A3A] bg-[#0B1220] px-3 py-3">
                <Database size={16} className="text-[#638CFF]" />
              </div>
            </div>
            <p className="mt-2 text-[10px] text-[#64748B]">
              Maximum number of entries held in memory.
            </p>
          </div>

          {/* REQUEST BUILDER */}
          <div className="mt-6 border-t border-[#202A3A] pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#DCE5F3]">
                Request Builder
              </h3>
              <span className="font-mono text-[9px] tracking-wider text-[#64748B]">
                NEW OPERATION
              </span>
            </div>

            <div className="grid grid-cols-[0.65fr_1fr] gap-2">
              <select
                value={opType}
                onChange={(event) => setOpType(event.target.value)}
                className="min-w-0 border border-[#26344A] bg-[#0B1220] px-3 py-2.5 text-xs text-[#DCE5F3] outline-none focus:border-[#638CFF]"
              >
                <option value="GET">GET</option>
                <option value="SET">SET</option>
              </select>

              <input
                value={key}
                onChange={(event) => setKey(event.target.value)}
                placeholder="Cache key"
                className="min-w-0 border border-[#26344A] bg-[#0B1220] px-3 py-2.5 text-xs text-[#DCE5F3] outline-none placeholder:text-[#526176] focus:border-[#638CFF]"
              />
            </div>

            {opType === "SET" && (
              <input
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder="Value to store"
                className="mt-2 w-full border border-[#26344A] bg-[#0B1220] px-3 py-2.5 text-xs text-[#DCE5F3] outline-none placeholder:text-[#526176] focus:border-[#638CFF]"
              />
            )}

            <button
              onClick={addOperation}
              className="mt-3 flex w-full items-center justify-center gap-2 border border-[#30415B] bg-[#162238] py-2.5 text-xs font-semibold text-[#BBD0FF] transition hover:border-[#638CFF]/60 hover:bg-[#638CFF]/10"
            >
              <Plus size={14} />
              Add to Sequence
            </button>
          </div>

          {/* REQUEST SEQUENCE */}
          <div className="mt-6 border-t border-[#202A3A] pt-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-[#DCE5F3]">
                  Request Sequence
                </h3>
                <p className="mt-1 font-mono text-[10px] text-[#64748B]">
                  {operations.length} OPERATIONS QUEUED
                </p>
              </div>

              <button
                onClick={clearSequence}
                disabled={operations.length === 0 || loading}
                className="flex items-center gap-1.5 text-[10px] text-[#8290A5] transition hover:text-[#F08080] disabled:opacity-30"
              >
                <Trash2 size={12} />
                Clear all
              </button>
            </div>

            <div className="max-h-[260px] space-y-1.5 overflow-y-auto pr-1">
              {operations.length === 0 ? (
                <EmptyState
                  title="Sequence is empty"
                  description="Add GET or SET requests to build your cache workload."
                  icon={Layers}
                />
              ) : (
                operations.map((operation, index) => (
                  <div
                    key={`${operation.type}-${operation.key}-${index}`}
                    className="group flex min-w-0 items-center gap-3 border border-[#202A3A] bg-[#0B1220] px-3 py-2.5 transition hover:border-[#354762]"
                  >
                    <span className="w-5 shrink-0 font-mono text-[10px] text-[#526176]">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span
                      className={`shrink-0 border px-2 py-1 font-mono text-[9px] font-bold ${
                        operation.type === "GET"
                          ? "border-[#638CFF]/20 bg-[#638CFF]/10 text-[#83A5FF]"
                          : "border-[#36D9A0]/20 bg-[#36D9A0]/[0.08] text-[#36D9A0]"
                      }`}
                    >
                      {operation.type}
                    </span>

                    <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#DCE5F3]">
                      {operation.key}
                      {operation.type === "SET" && (
                        <span className="text-[#8290A5]">
                          {" "}← {operation.value}
                        </span>
                      )}
                    </span>

                    <button
                      onClick={() => removeOperation(index)}
                      disabled={loading}
                      aria-label={`Remove operation ${index + 1}`}
                      className="shrink-0 text-[#64748B] transition hover:text-[#F08080] sm:opacity-0 sm:group-hover:opacity-100 disabled:opacity-30"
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
            className="mt-5 flex w-full items-center justify-center gap-2 bg-[#638CFF] py-3 text-xs font-bold text-[#080B14] transition hover:bg-[#82A3FF] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? (
              <>
                <RefreshCw size={15} className="animate-spin" />
                Running Simulation...
              </>
            ) : (
              <>
                <Play size={15} fill="currentColor" />
                Execute Simulation
              </>
            )}
          </button>

          <p className="mt-2 text-center font-mono text-[9px] text-[#526176]">
            REQUEST → CACHE ENGINE → EVENT HISTORY
          </p>
        </section>

        {/* MEMORY INSPECTOR */}
        <section className="min-w-0 border border-[#202A3A] bg-[#111827] p-4 sm:p-5">
          <SectionHeader
            number="02"
            title="Memory Inspector"
            subtitle="Inspect the actual cache state at each execution step."
            right={
              simulation && (
                <span className="border border-[#36D9A0]/20 bg-[#36D9A0]/[0.07] px-2 py-1 font-mono text-[9px] font-semibold tracking-wider text-[#36D9A0]">
                  REPLAY ACTIVE
                </span>
              )
            }
          />

          <div className="mb-5 grid grid-cols-3 gap-2">
            {[
              { label: "Capacity", value: capacity },
              { label: "Occupied", value: visibleState.length },
              {
                label: "Available",
                value: Math.max(0, Number(capacity) - visibleState.length)
              }
            ].map((item) => (
              <div
                key={item.label}
                className="border border-[#202A3A] bg-[#0B1220] p-3"
              >
                <p className="font-mono text-[9px] uppercase tracking-wider text-[#64748B]">
                  {item.label}
                </p>
                <p className="mt-2 font-mono text-xl font-semibold text-[#E5ECF7]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          {loading ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center">
              <RefreshCw size={24} className="animate-spin text-[#638CFF]" />
              <p className="mt-4 text-sm text-[#DCE5F3]">
                Executing cache operations
              </p>
              <p className="mt-1 text-xs text-[#8290A5]">
                Waiting for the cache engine...
              </p>
            </div>
          ) : !simulation ? (
            <EmptyState
              title="Memory is idle"
              description="Run your first simulation to see how entries are stored, accessed and evicted."
            />
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Cpu size={14} className="text-[#638CFF]" />
                  <span className="text-xs font-semibold text-[#DCE5F3]">
                    Memory Slots
                  </span>
                </div>
                <span className="font-mono text-[10px] text-[#8290A5]">
                  {visibleState.length} / {capacity} OCCUPIED
                </span>
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-2 min-[430px]:grid-cols-2">
                {Array.from({
                  length: Math.min(100, Math.max(0, Number(capacity) || 0))
                }).map((_, index) => {
                  const entry = visibleState[index];

                  return (
                    <div
                      key={index}
                      className={`relative min-h-[110px] min-w-0 border p-3 transition-colors ${
                        entry
                          ? "border-[#638CFF]/35 bg-[#638CFF]/[0.07]"
                          : "border-dashed border-[#26344A] bg-[#0B1220]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[9px] font-semibold tracking-wider text-[#8290A5]">
                          SLOT {String(index + 1).padStart(2, "0")}
                        </span>

                        {entry ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#36D9A0]" />
                        ) : (
                          <span className="font-mono text-[9px] text-[#526176]">
                            EMPTY
                          </span>
                        )}
                      </div>

                      {entry ? (
                        <div className="mt-3 min-w-0">
                          <p className="truncate font-mono text-base font-semibold text-[#E5ECF7]">
                            {entry.key}
                          </p>
                          <p className="mt-1 truncate font-mono text-xs text-[#8290A5]">
                            {String(entry.value ?? "—")}
                          </p>

                          {entry.frequency !== undefined && (
                            <p className="mt-2 font-mono text-[9px] text-[#638CFF]">
                              FREQUENCY: {entry.frequency}
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="mt-5 text-xs text-[#526176]">
                          No entry
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-5 flex flex-wrap gap-5 border-t border-[#202A3A] pt-4">
                <div className="flex items-center gap-2 text-[10px] text-[#8290A5]">
                  <span className="h-2 w-2 rounded-full bg-[#36D9A0]" />
                  Occupied
                </div>
                <div className="flex items-center gap-2 text-[10px] text-[#8290A5]">
                  <span className="h-2 w-2 rounded-full border border-[#64748B]" />
                  Empty
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* EVENT REPLAY */}
      <section className="min-w-0 border border-[#202A3A] bg-[#111827] p-4 sm:p-5">
        <SectionHeader
          number="03"
          title="Execution Timeline"
          subtitle="Replay every cache decision and inspect the state transition."
          right={
            simulation && (
              <span className="font-mono text-[10px] text-[#8290A5]">
                STEP {String(currentStep + 1).padStart(2, "0")} /{" "}
                {String(history.length).padStart(2, "0")}
              </span>
            )
          }
        />

        {loading ? (
          <EmptyState
            title="Preparing timeline"
            description="The event history will appear when execution completes."
            icon={Clock}
          />
        ) : !simulation || history.length === 0 ? (
          <EmptyState
            title="No events recorded"
            description="Run a simulation to generate an event-by-event execution timeline."
            icon={Activity}
          />
        ) : (
          <>
            {/* PLAYER */}
            <div className="mb-5 border border-[#202A3A] bg-[#0B1220] p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => goToStep(0)}
                    disabled={currentStep === 0}
                    aria-label="Go to first event"
                    className="border border-[#26344A] p-2 text-[#8290A5] transition hover:border-[#638CFF] hover:text-[#638CFF] disabled:opacity-30"
                  >
                    <SkipBack size={14} />
                  </button>

                  <button
                    onClick={() => goToStep(currentStep - 1)}
                    disabled={currentStep === 0}
                    aria-label="Previous event"
                    className="border border-[#26344A] p-2 text-[#8290A5] transition hover:border-[#638CFF] hover:text-[#638CFF] disabled:opacity-30"
                  >
                    <SkipBack size={14} />
                  </button>

                  <button
                    onClick={togglePlayback}
                    aria-label={playing ? "Pause replay" : "Play replay"}
                    className="flex h-9 w-9 items-center justify-center bg-[#638CFF] text-[#080B14] transition hover:bg-[#82A3FF]"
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
                    className="border border-[#26344A] p-2 text-[#8290A5] transition hover:border-[#638CFF] hover:text-[#638CFF] disabled:opacity-30"
                  >
                    <SkipForward size={14} />
                  </button>

                  <button
                    onClick={() => {
                      setPlaying(false);
                      setCurrentStep(0);
                    }}
                    aria-label="Restart replay"
                    className="border border-[#26344A] p-2 text-[#8290A5] transition hover:border-[#638CFF] hover:text-[#638CFF]"
                  >
                    <RotateCcw size={14} />
                  </button>
                </div>

                <div className="text-right">
                  <p className="font-mono text-[9px] uppercase tracking-wider text-[#64748B]">
                    Replay progress
                  </p>
                  <p className="mt-1 font-mono text-sm font-semibold text-[#638CFF]">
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
                className="mt-5 w-full cursor-pointer accent-[#638CFF]"
              />

              <div className="mt-2 flex justify-between font-mono text-[9px] text-[#526176]">
                <span>START</span>
                <span>EVENT {currentStep + 1}</span>
                <span>END</span>
              </div>
            </div>

            {/* CURRENT EVENT + SUMMARY */}
            <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="min-w-0 border border-[#202A3A] bg-[#0B1220] p-4">
                <div className="mb-4 flex items-center justify-between">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8290A5]">
                    Current Event
                  </p>
                  <Terminal size={14} className="text-[#638CFF]" />
                </div>

                {currentEvent && (
                  <>
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                          EVENT_META[currentEvent.event]?.dot ??
                          "bg-[#64748B]"
                        }`}
                      />

                      <span
                        className={`min-w-0 text-sm font-bold tracking-wide ${
                          EVENT_META[currentEvent.event]?.color ??
                          "text-[#DCE5F3]"
                        }`}
                      >
                        {EVENT_META[currentEvent.event]?.label ??
                          currentEvent.event}
                      </span>

                      <span className="ml-auto shrink-0 border border-[#26344A] bg-[#111827] px-2 py-1 font-mono text-[10px] text-[#8290A5]">
                        #{currentEvent.step ?? currentStep + 1}
                      </span>
                    </div>

                    <p className="mt-4 min-h-[48px] break-words text-sm leading-6 text-[#C4D0E0]">
                      {getEventDescription(currentEvent)}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div className="border border-[#202A3A] bg-[#111827] p-3">
                        <p className="font-mono text-[9px] uppercase tracking-wider text-[#64748B]">
                          Cache Key
                        </p>
                        <p className="mt-2 truncate font-mono text-sm text-[#E5ECF7]">
                          {currentEvent.key ?? "—"}
                        </p>
                      </div>

                      <div className="border border-[#202A3A] bg-[#111827] p-3">
                        <p className="font-mono text-[9px] uppercase tracking-wider text-[#64748B]">
                          Policy
                        </p>
                        <p className="mt-2 truncate font-mono text-sm text-[#E5ECF7]">
                          {currentEvent.policy ?? policy}
                        </p>
                      </div>
                    </div>

                    {currentEvent.reason && (
                      <div className="mt-3 border border-[#F08080]/20 bg-[#F08080]/[0.04] p-3">
                        <p className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[#F08080]">
                          Decision Reason
                        </p>
                        <p className="mt-2 break-words text-xs leading-5 text-[#AAB7C9]">
                          {currentEvent.reason}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="min-w-0 border border-[#202A3A] bg-[#0B1220] p-4">
                <p className="mb-5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8290A5]">
                  Execution Summary
                </p>

                <div className="space-y-5">
                  {[
                    {
                      label: "Cache Hits",
                      value: eventCounts.hits,
                      color: "bg-[#638CFF]"
                    },
                    {
                      label: "Cache Misses",
                      value: eventCounts.misses,
                      color: "bg-[#36D9E8]"
                    },
                    {
                      label: "Insertions",
                      value: eventCounts.inserts,
                      color: "bg-[#36D9A0]"
                    },
                    {
                      label: "Evictions",
                      value: eventCounts.evictions,
                      color: "bg-[#F08080]"
                    }
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="mb-2 flex justify-between text-xs">
                        <span className="text-[#8290A5]">
                          {item.label}
                        </span>
                        <span className="font-mono text-[#DCE5F3]">
                          {item.value}
                        </span>
                      </div>

                      <div className="h-1 overflow-hidden bg-[#202A3A]">
                        <div
                          className={`h-full ${item.color} transition-all duration-300`}
                          style={{
                            width: `${
                              (item.value / Math.max(1, currentStep + 1)) *
                              100
                            }%`
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* EVENT LOG */}
            <div className="mt-6 border-t border-[#202A3A] pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Terminal size={14} className="text-[#638CFF]" />
                  <h3 className="text-xs font-semibold text-[#DCE5F3]">
                    Event Log
                  </h3>
                </div>
                <span className="text-[10px] text-[#64748B]">
                  Select an event to inspect
                </span>
              </div>

              <div className="max-h-[280px] space-y-1 overflow-y-auto pr-1">
                {history.map((event, index) => {
                  const meta = EVENT_META[event.event] ?? {};
                  const active = index === currentStep;

                  return (
                    <button
                      key={`${event.step ?? index}-${event.event}-${event.key}`}
                      onClick={() => goToStep(index)}
                      className={`flex w-full min-w-0 items-center gap-3 border px-3 py-3 text-left transition ${
                        active
                          ? "border-[#638CFF]/35 bg-[#638CFF]/[0.08]"
                          : "border-transparent bg-[#0B1220] hover:border-[#26344A]"
                      }`}
                    >
                      <span className="w-5 shrink-0 font-mono text-[10px] text-[#526176]">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <span
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          meta.dot ?? "bg-[#64748B]"
                        }`}
                      />

                      <span
                        className={`w-[75px] shrink-0 font-mono text-[9px] font-bold sm:w-24 sm:text-[10px] ${
                          meta.color ?? "text-[#8290A5]"
                        }`}
                      >
                        {event.event}
                      </span>

                      <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#AAB7C9]">
                        {event.key ?? "—"}
                      </span>

                      {active && (
                        <span className="shrink-0 font-mono text-[8px] font-semibold tracking-wider text-[#638CFF]">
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

      {/* FINAL RESULTS */}
      {simulation && finalStats && (
        <section className="min-w-0 border border-[#202A3A] bg-[#111827] p-4 sm:p-5">
          <SectionHeader
            number="04"
            title="Simulation Results"
            subtitle="Final metrics returned by the cache engine."
            right={
              <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold text-[#36D9A0]">
                <CheckCircle2 size={13} />
                COMPLETED
              </span>
            }
          />

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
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
                className="border border-[#202A3A] bg-[#0B1220] p-3 sm:p-4"
              >
                <p className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[#64748B]">
                  {item.label}
                </p>
                <p className="mt-2 break-words font-mono text-xl font-semibold text-[#E5ECF7]">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-[#202A3A] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-wider text-[#64748B]">
                Strategy executed
              </p>
              <p className="mt-1 text-sm font-semibold text-[#DCE5F3]">
                {simulation.policy ?? policy} · Capacity{" "}
                {simulation.capacity ?? capacity}
              </p>
            </div>

            <button
              onClick={retrySimulation}
              disabled={loading}
              className="flex items-center justify-center gap-2 border border-[#30415B] px-4 py-2.5 text-xs font-medium text-[#AFC5F5] transition hover:border-[#638CFF]/60 hover:bg-[#638CFF]/[0.07] disabled:opacity-40"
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
