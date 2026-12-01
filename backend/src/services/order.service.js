
import { randomUUID } from 'node:crypto';
import { pool } from '../config/database.js';

export async function createOrder(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('O pedido precisa conter pelo menos um produto.');
  }

  // Validar e agrupar produtos repetidos
  const quantities = new Map();

  for (const item of items) {
    const productId = Number(item.productId);
    const quantity = Number(item.quantity);

    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0 ||
      !Number.isSafeInteger(quantity) ||
      quantity <= 0
    ) {
      throw new Error('Produto ou quantidade inválidos.');
    }

    quantities.set(
      productId,
      (quantities.get(productId) || 0) + quantity
    );
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const productIds = [...quantities.keys()];

    // Bloqueia os produtos durante a transação para evitar
    // que dois pedidos consumam o mesmo estoque simultaneamente.
    const productsResult = await client.query(
      `SELECT id, name, price, stock
       FROM products
       WHERE id = ANY($1::bigint[])
       ORDER BY id
       FOR UPDATE`,
      [productIds]
    );

    const products = new Map(
      productsResult.rows.map(product => [
        Number(product.id),
        product
      ])
    );

    // Verificar se todos os produtos existem
    for (const productId of productIds) {
      if (!products.has(productId)) {
        throw new Error(`Produto ${productId} não encontrado.`);
      }
    }

    let totalCents = 0;
    const orderItems = [];

    for (const [productId, quantity] of quantities) {
      const product = products.get(productId);

      if (product.stock < quantity) {
        throw new Error(
          `Estoque insuficiente para o produto ${product.name}. Disponível: ${product.stock}.`
        );
      }

      const unitPriceCents = Math.round(Number(product.price) * 100);

      totalCents += unitPriceCents * quantity;

      orderItems.push({
        productId,
        name: product.name,
        quantity,
        unitPrice: (unitPriceCents / 100).toFixed(2)
      });
    }

    const total = (totalCents / 100).toFixed(2);

    // Criar o pedido
    const orderResult = await client.query(
      `INSERT INTO orders (status, total)
       VALUES ($1, $2)
       RETURNING id, status, total, created_at`,
      ['PENDENTE', total]
    );

    const order = orderResult.rows[0];

    // Registrar os itens e atualizar o estoque
    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items
         (order_id, product_id, quantity, unit_price)
         VALUES ($1, $2, $3, $4)`,
        [
          order.id,
          item.productId,
          item.quantity,
          item.unitPrice
        ]
      );

      await client.query(
        `UPDATE products
         SET stock = stock - $1
         WHERE id = $2`,
        [item.quantity, item.productId]
      );
    }

    // Registrar o status inicial
    await client.query(
      `INSERT INTO order_status_history (order_id, status)
       VALUES ($1, $2)`,
      [order.id, 'PENDENTE']
    );

    // Criar o evento Outbox na mesma transação
    const eventId = randomUUID();

    const eventPayload = {
      eventId,
      eventType: 'PEDIDO_CRIADO',
      pedidoId: order.id,
      status: order.status,
      total: order.total,
      items: orderItems,
      createdAt: order.created_at
    };

    await client.query(
      `INSERT INTO outbox_events (id, event_type, payload)
       VALUES ($1, $2, $3::jsonb)`,
      [
        eventId,
        'PEDIDO_CRIADO',
        JSON.stringify(eventPayload)
      ]
    );

    await client.query('COMMIT');

    return {
      ...order,
      items: orderItems
    };

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;

  } finally {
    client.release();
  }
}

export async function listOrders() {
  const result = await pool.query(`
    SELECT
      o.id,
      o.status,
      o.total,
      o.created_at,
      COALESCE(
        json_agg(
          json_build_object(
            'productId', oi.product_id,
            'name', p.name,
            'quantity', oi.quantity,
            'unitPrice', oi.unit_price
          )
        ) FILTER (WHERE oi.id IS NOT NULL),
        '[]'::json
      ) AS items
    FROM orders o
    LEFT JOIN order_items oi ON oi.order_id = o.id
    LEFT JOIN products p ON p.id = oi.product_id
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `);

  return result.rows;
}

export async function getDashboardStats() {
  const result = await pool.query(`
    SELECT
      (SELECT COUNT(*) FROM orders) AS total_orders,

      (SELECT COUNT(*)
       FROM orders
       WHERE status = 'PENDENTE') AS pending_orders,

      (SELECT COUNT(*)
       FROM orders
       WHERE status = 'PROCESSADO') AS processed_orders,

      (SELECT COUNT(*) FROM products) AS total_products
  `);

  return result.rows[0];
}

export async function getOrderById(id) {
  const orderResult = await pool.query(
    `SELECT
       id,
       status,
       total,
       created_at
     FROM orders
     WHERE id = $1`,
    [id]
  );

  if (orderResult.rows.length === 0) {
    return null;
  }

  const order = orderResult.rows[0];

  const itemsResult = await pool.query(
    `SELECT
       oi.product_id AS "productId",
       p.name,
       oi.quantity,
       oi.unit_price AS "unitPrice"
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id = $1
     ORDER BY oi.id ASC`,
    [id]
  );

  const historyResult = await pool.query(
    `SELECT
       status,
       created_at
     FROM order_status_history
     WHERE order_id = $1
     ORDER BY created_at ASC, id ASC`,
    [id]
  );

  return {
    ...order,
    items: itemsResult.rows,
    history: historyResult.rows
  };
}
