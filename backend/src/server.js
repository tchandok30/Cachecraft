
require("dotenv").config();

const app = require("./app");
const pool = require("./config/database");
const initializeDatabase = require("./config/initDatabase");
const initializeTables = require("./config/initTables");

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    await initializeDatabase();
    await initializeTables();
    await pool.query("SELECT 1");

    console.log("MySQL connected successfully!");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`CacheCraft running on port ${PORT}`);
    });

  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
