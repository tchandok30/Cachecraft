# CacheCraft — Cache Performance Engineering Lab

CacheCraft is a cache performance engineering lab built to explore, simulate, benchmark, and compare cache eviction policies under different workloads.

It provides a visual environment to understand how caching strategies behave, inspect cache events, run repeatable benchmark experiments, and explore cache-aside caching with request coalescing.

The project focuses on understanding cache behaviour through implementation and measurable experiments rather than treating caching as a black box.

## Features

### 1. Cache Simulation

Simulate cache operations and observe how different eviction policies manage limited cache capacity.

Currently implemented policies:

- **LRU (Least Recently Used):** Evicts the item that has not been accessed for the longest time.
- **LFU (Least Frequently Used):** Evicts the item with the lowest access frequency.
- **FIFO (First In, First Out):** Evicts the item that entered the cache earliest.

The simulator processes a sequence of cache operations and records the resulting events and cache state.

### 2. Cache Event Replay

Inspect cache behaviour step by step instead of only looking at the final result.

The event history helps visualize:

- Cache insertions
- Cache hits
- Cache misses
- Evictions
- Changes in cache state during execution

This makes it easier to understand why a particular item was evicted and how different policies react to the same request sequence.

### 3. Policy Lab — Benchmark and Compare

Run benchmark experiments to compare LRU, LFU, and FIFO under different workloads.

Available workload patterns:

| Workload | Behaviour |
|---|---|
| Uniform | Requests are distributed across keys |
| Hotspot | A smaller set of keys receives more requests |
| Sequential | Keys are accessed in sequential order |
| Looping | Requests repeatedly cycle through a set of keys |
| Temporal Shift | Frequently accessed keys change over time |
| Scan Pollution | A sequential scan introduces keys that may displace frequently used entries |

Configure benchmark parameters such as:

- Cache capacity
- Number of requests
- Key range
- Warmup runs
- Measured runs

The benchmark results include metrics such as:

- Hit ratio
- Miss ratio
- Throughput
- Average latency
- P95 latency
- P99 latency
- Eviction count

The goal is to compare policy behaviour under the same experiment configuration. Results can vary depending on the workload and execution environment.

### 4. Benchmark History

CacheCraft provides a benchmark history view to inspect previously executed experiments.

It allows you to revisit stored experiment results and compare the performance metrics from earlier runs.

### 5. Cache-Aside Implementation

CacheCraft also explores the cache-aside pattern through a product-fetching example.

The flow is:

1. A request arrives for a product.
2. The application checks the cache.
3. If the item is present, the cached value is returned.
4. If the item is missing, the repository loads the product from the database.
5. The fetched value is stored in the cache for subsequent requests.

The application exposes product-fetching and cache-statistics endpoints.

### 6. Cache Stampede Protection — SingleFlight

When multiple concurrent requests ask for the same uncached key, they can trigger repeated calls to the underlying data loader.

CacheCraft implements **SingleFlight** to coalesce concurrent requests for the same key.

Instead of executing the same loader multiple times, concurrent callers share the same in-progress operation.

This experiment demonstrates:

- Concurrent requests for the same key
- Duplicate loader-call prevention
- Loader invocation statistics
- Active request tracking

In a synthetic experiment with 100 concurrent requests for the same key, SingleFlight reduced loader invocations from 100 to 1. Actual timing and results depend on the workload and environment.

### 7. Dashboard

The dashboard brings key cache and experiment information together, including:

- Cache statistics
- Hit and miss information
- Loader-call statistics
- Backend connection status
- Benchmark experiment history
- Recent experiment information

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MySQL |
| API Communication | Axios |
| Testing | Vitest |
| Icons | Lucide React |

## Architecture Overview

CacheCraft separates the frontend, backend API, cache logic, benchmarking functionality, and database-backed cache-aside example.

**Frontend**
- Dashboard
- Cache Simulator
- Policy Lab
- Stampede Lab
- Benchmark History

**Backend**
- Express API routes and controllers
- Cache policy implementations
- Cache event tracking
- Workload generation and benchmarking
- Cache-aside service
- SingleFlight request coalescing
- MySQL-backed repository

The exact source-file structure may evolve as the project develops.

## API Overview

The backend exposes the following main endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend health |
| POST | `/api/cache/simulate` | Run a cache simulation |
| POST | `/api/benchmarks/run` | Execute a benchmark |
| GET | `/api/benchmarks/history` | Retrieve benchmark history |
| GET | `/api/benchmarks/:id` | Retrieve a specific experiment |
| GET | `/api/cache-aside/products/:id` | Fetch a product using cache-aside |
| GET | `/api/cache-aside/stats` | Retrieve cache-aside statistics |

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- MySQL

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/CacheCraft.git
cd CacheCraft
```

### 2. Install dependencies

Install dependencies separately in the frontend and backend directories.

```bash
cd frontend
npm install
```

```bash
cd ../backend
npm install
```

Replace `frontend` and `backend` with your actual directory names if they differ.

### 3. Configure environment variables

Create a `.env` file in the backend directory.

Add the database and application configuration required by your backend.

Use the environment variable names already referenced in your backend configuration. Do not commit your actual `.env` file.

### 4. Set up the database

Create the MySQL database and required tables used by the application.

Run your project's database initialization scripts or SQL setup queries, if present.

### 5. Start the backend

From the backend directory, run the start command defined in its `package.json`.

### 6. Start the frontend

From the frontend directory, run the development command defined in its `package.json`.

Open the local frontend URL printed in the terminal.

## Project Goals

CacheCraft was built to explore some important backend and systems concepts:

- How different cache eviction algorithms work internally.
- How workload patterns affect cache hit ratios.
- How to benchmark algorithms using repeatable experiments.
- How cache events can be recorded and replayed.
- How cache-aside caching works with a database.
- How concurrent requests can be coalesced to reduce duplicate work.

## Future Improvements

Potential extensions include:

- Additional eviction policies such as ARC.
- Cache expiration and invalidation experiments.
- More workload patterns.
- More detailed benchmark visualizations.
- Extended concurrency and stress testing.
- Improved experiment comparison and reporting.

## Author

**Tanisha Chandok**

B.Tech — Mathematics and Computing
National Institute of Technology, Hamirpur

- GitHub: https://github.com/YOUR_USERNAME

---

*CacheCraft is an educational and experimental project for exploring cache algorithms, workload behaviour, benchmarking, and backend caching concepts.*