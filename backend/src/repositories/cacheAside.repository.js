
const pool = require("../config/database");

class CacheAsideRepository {
  async findProductById(id) {
    const [rows] = await pool.execute(
      `SELECT id, name
       FROM cachecraft_stampede_products
       WHERE id = ?`,
      [id]
    );

    return rows[0] || null;
  }
}

module.exports = new CacheAsideRepository();
