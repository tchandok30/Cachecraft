
const pool = require("../config/database");

class BenchmarkRepository {
  async create(experiment) {
    const {
      workload,
      requestCount,
      keyRange,
      capacity,
      warmupRuns,
      measuredRuns,
      results
    } = experiment;

    const [result] = await pool.execute(
      `INSERT INTO benchmark_experiments
       (workload, request_count, key_range, capacity,
        warmup_runs, measured_runs, results)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        workload,
        requestCount,
        keyRange,
        capacity,
        warmupRuns,
        measuredRuns,
        JSON.stringify(results)
      ]
    );

    return result.insertId;
  }

  async findAll() {
    const [rows] = await pool.execute(
      `SELECT
        id,
        workload,
        request_count,
        key_range,
        capacity,
        warmup_runs,
        measured_runs,
        created_at
       FROM benchmark_experiments
       ORDER BY created_at DESC`
    );

    return rows;
  }

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT * FROM benchmark_experiments WHERE id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return null;
    }

    return rows[0];
  }
}

module.exports = new BenchmarkRepository();
