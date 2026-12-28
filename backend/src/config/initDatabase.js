
require("dotenv").config();

const mysql = require("mysql2/promise");

async function initializeDatabase() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,

    ssl: {
      minVersion: "TLSv1.2"
    }
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``
    );

    console.log("CacheCraft database initialized!");
  } finally {
    await connection.end();
  }
}

module.exports = initializeDatabase;
