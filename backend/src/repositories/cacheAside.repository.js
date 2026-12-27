import pool from "../config/database.js";

class CacheAsideRepository {
  async findProductById(id) {
    const [rows] = await pool.execute(
      `SELECT id, name
       FROM cachecraft_stampede_products
       WHERE id = ?`,
      [id]
    );

    return rows[0] ?? null;
  }
}

export default new CacheAsideRepository();