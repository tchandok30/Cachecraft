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

## Performance Testing

### API Load Testing — Run 1

**Tool:** Grafana k6  
**Environment:** Local development  
**Maximum Virtual Users:** 50  
**Test Duration:** 2 minutes  
**Endpoints Tested:**
- GET `/api/health`
- GET `/api/cache-aside/stats`
- POST `/api/cache/simulate`

#### Results

| Metric | Result |
|---|---:|
| Total HTTP Requests | 7,617 |
| Request Throughput | 63.35 req/s |
| Average Response Time | 1.99 ms |
| Median Response Time | 1.75 ms |
| p90 Response Time | 3.31 ms |
| p95 Response Time | 4.16 ms |
| Maximum Response Time | 41.15 ms |
| HTTP Request Failure Rate | 0.00% |
| Checks Passed | 7,617 / 7,617 |
| Maximum Virtual Users | 50 |

#### Threshold Validation

| Threshold | Target | Actual | Status |
|---|---|---|---|
| p95 HTTP Duration | < 500 ms | 4.16 ms | PASSED |
| HTTP Failure Rate | < 1% | 0.00% | PASSED |

**Observations:**
- All three tested API endpoints returned successful responses.
- No HTTP request failures were recorded.
- The p95 response time remained below the configured 500 ms threshold.
- The test completed 2,539 iterations.

**Note:** Results represent a local development environment and are not a production capacity benchmark. Performance can vary with hardware, database state, network conditions and workload composition.


### API Load Testing — Run 2 (100 VUs)

**Tool:** Grafana k6  
**Environment:** Local development  
**Maximum Virtual Users:** 100  
**Test Duration:** 3 minutes

#### Results

| Metric | Result |
|---|---:|
| Total HTTP Requests | 33,393 |
| Request Throughput | 185.12 req/s |
| Average Response Time | 3.95 ms |
| Median Response Time | 2.35 ms |
| p90 Response Time | 7.31 ms |
| p95 Response Time | 12.16 ms |
| Maximum Response Time | 129.87 ms |
| Successful Checks | 33,390 |
| Failed Checks | 3 |
| Maximum Virtual Users | 100 |

#### Threshold Validation

| Threshold | Target | Actual | Status |
|---|---|---|---|
| p95 HTTP Duration | < 500 ms | 12.16 ms | PASSED |
| HTTP Failure Rate | < 1% | 3/33,393 (0.009%) | PASSED |

**Observations:**
- The test completed 11,131 iterations.
- Three initial connection failures occurred across the tested endpoints.
- The remaining requests completed successfully.
- The p95 latency remained below the configured threshold.

**Note:** This run is not a completely clean test because of the initial connection failures. Repeat the test with the backend confirmed healthy before using it as a final reliability measurement.


### API Load Testing — Run 3 (Clean 100 VUs)

**Tool:** Grafana k6  
**Environment:** Local development  
**Maximum Virtual Users:** 100  
**Test Duration:** 3 minutes

| Metric | Result |
|---|---:|
| Total HTTP Requests | 33,663 |
| Request Throughput | 186.59 req/s |
| Average Response Time | 1.46 ms |
| Median Response Time | 1.25 ms |
| p90 Response Time | 2.46 ms |
| p95 Response Time | 3.10 ms |
| Maximum Response Time | 35.48 ms |
| HTTP Request Failure Rate | 0.00% |
| Checks Passed | 33,663 / 33,663 |
| Maximum Virtual Users | 100 |

**Threshold Validation**

| Threshold | Target | Actual | Status |
|---|---|---|---|
| p95 HTTP Duration | < 500 ms | 3.10 ms | PASSED |
| HTTP Failure Rate | < 1% | 0.00% | PASSED |

**Observations:**
- All tested API requests completed successfully.
- No connection failures or failed checks occurred.
- The test sustained approximately 186.59 requests per second.
- p95 response time remained below the configured threshold.

**Note:** Results represent local development testing, not production capacity.


### API Load Testing — Run 4 (200 VUs)

**Tool:** Grafana k6  
**Environment:** Local development  
**Maximum Configured Virtual Users:** 200  
**Test Duration:** 3 minutes

#### Results

| Metric | Result |
|---|---:|
| Total HTTP Requests | 57,789 |
| Request Throughput | 319.30 req/s |
| Average Response Time | 17.35 ms |
| Median Response Time | 4.05 ms |
| p90 Response Time | 37.59 ms |
| p95 Response Time | 96.73 ms |
| Maximum Response Time | 569.91 ms |
| HTTP Request Failure Rate | 0.00% |
| Checks Passed | 57,789 / 57,789 |
| Maximum Configured VUs | 200 |

#### Threshold Validation

| Threshold | Target | Actual | Status |
|---|---|---|---|
| p95 HTTP Duration | < 500 ms | 96.73 ms | PASSED |
| HTTP Failure Rate | < 1% | 0.00% | PASSED |

**Observations:**
- All API checks passed with no HTTP request failures.
- Throughput increased to approximately 319 requests per second.
- p95 latency increased compared with the clean 100 VU run.
- Maximum observed response time was 569.91 ms.
- The system remained within the configured p95 latency threshold.

**Note:** This is a local mixed-API load test, not a database-only benchmark or production capacity measurement.

## Continuous Integration

Implemented GitHub Actions CI pipeline to automate:

- Backend unit tests using Vitest.
- Frontend production builds using Vite.
- Workflow execution on pushes and pull requests to main/master.

**Latest CI Run:** Successful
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

- GitHub: https://github.com/tchandok30
---

*CacheCraft is an educational and experimental project for exploring cache algorithms, workload behaviour, benchmarking, and backend caching concepts.*