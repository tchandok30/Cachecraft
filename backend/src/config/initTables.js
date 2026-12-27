const pool = require("./database");

async function initializeTables() {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS benchmark_experiments (
      id BIGINT AUTO_INCREMENT PRIMARY KEY,
      workload VARCHAR(50) NOT NULL,
      request_count INT NOT NULL,
      key_range INT NOT NULL,
      capacity INT NOT NULL,
      warmup_runs INT NOT NULL,
      measured_runs INT NOT NULL,
      results JSON NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_created_at (created_at)
    )
  `);

  console.log("Database tables initialized!");
}

module.exports = initializeTables;