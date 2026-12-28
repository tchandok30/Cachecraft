
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 10000
});

export const getCacheStats = async () => {
  const response = await api.get("/cache-aside/stats");
  return response.data.data;
};

export const getBenchmarkHistory = async () => {
  const response = await api.get("/benchmarks/history");
  return response.data.data;
};

export const checkBackend = async () => {
  try {
    await api.get("/health");
    return true;
  } catch {
    return false;
  }
};

export const runBenchmark = async (configuration) => {
  const response = await api.post(
    "/benchmarks/run",
    configuration,
    { timeout: 120000 }
  );

  return response.data.data;
};

export const runCacheSimulation = async (configuration) => {
  const response = await api.post("/cache/simulate", configuration);
  return response.data.data;
};

export default api;
