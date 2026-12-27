
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
  { duration: "30s", target: 50 },
  { duration: "30s", target: 100 },
  { duration: "30s", target: 150 },
  { duration: "60s", target: 200 },
  { duration: "30s", target: 0 },
],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500"],
  },
};

const BASE_URL = __ENV.BASE_URL || "http://localhost:5000";

export default function () {
  const health = http.get(`${BASE_URL}/api/health`);

  check(health, {
    "health returns 200": (r) => r.status === 200,
  });

  const stats = http.get(`${BASE_URL}/api/cache-aside/stats`);

  check(stats, {
    "cache stats returns 200": (r) => r.status === 200,
  });

  const simulationPayload = JSON.stringify({
    policy: "LRU",
    capacity: 100,
    operations: [
      { type: "set", key: "A", value: 100 },
      { type: "set", key: "B", value: 200 },
      { type: "get", key: "A" },
      { type: "set", key: "C", value: 300 },
      { type: "get", key: "B" },
    ],
  });

  const simulation = http.post(
    `${BASE_URL}/api/cache/simulate`,
    simulationPayload,
    {
      headers: { "Content-Type": "application/json" },
    }
  );

  check(simulation, {
    "simulation returns 200": (r) => r.status === 200,
  });

  sleep(1);
}
