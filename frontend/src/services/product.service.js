import { pool } from '../config/database.js';

export async function listProducts() {
  const result = await pool.query(`
    SELECT id, name, description, price, stock, created_at
    FROM products
    ORDER BY id ASC
  `);

  return result.rows;
}
