import { pool } from '../config/database.js';

// Listar todos os produtos
export async function listProducts() {
  const result = await pool.query(`
    SELECT id, name, description, price, stock, created_at
    FROM products
    ORDER BY id ASC
  `);

  return result.rows;
}

// Buscar produto por ID
export async function getProductById(id) {
  const result = await pool.query(
    `SELECT id, name, description, price, stock, created_at
     FROM products
     WHERE id = $1`,
    [id]
  );

  return result.rows[0] || null;
}

// Cadastrar produto
export async function createProduct({ name, description, price, stock }) {
  const result = await pool.query(
    `INSERT INTO products (name, description, price, stock)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, description, price, stock, created_at`,
    [name, description || null, price, stock]
  );

  return result.rows[0];
}

// Atualizar produto
export async function updateProduct(id, { name, description, price, stock }) {
  const result = await pool.query(
    `UPDATE products
     SET name = $1,
         description = $2,
         price = $3,
         stock = $4
     WHERE id = $5
     RETURNING id, name, description, price, stock, created_at`,
    [name, description || null, price, stock, id]
  );

  return result.rows[0] || null;
}

// Excluir produto
export async function deleteProduct(id) {
  const result = await pool.query(
    `DELETE FROM products
     WHERE id = $1
     RETURNING id`,
    [id]
  );

  return result.rowCount > 0;
}

// Atualizar somente o estoque
export async function updateProductStock(id, stock) {
  const result = await pool.query(
    `UPDATE products
     SET stock = $1
     WHERE id = $2
     RETURNING id, name, description, price, stock, created_at`,
    [stock, id]
  );

  return result.rows[0] || null;
}
