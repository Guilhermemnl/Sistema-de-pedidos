
import { randomUUID } from 'node:crypto';
import { pool } from '../config/database.js';

// Processa um pedido recebido pelo Kafka
export async function processOrderEvent(event) {
  const { eventId, eventType, pedidoId } = event;

  // Validar os dados recebidos
  if (!eventId || !pedidoId || eventType !== 'PEDIDO_CRIADO') {
    throw new Error('Evento de pedido inválido.');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Verificar se o evento já foi processado.
    // Isso evita processamentos duplicados.
    const processedResult = await client.query(
      `INSERT INTO processed_events (event_id)
       VALUES ($1)
       ON CONFLICT (event_id) DO NOTHING
       RETURNING event_id`,
      [eventId]
    );

    // Se não inseriu, o evento já havia sido processado.
    if (processedResult.rows.length === 0) {
      await client.query('COMMIT');

      console.log(`Evento ${eventId} já processado. Ignorando.`);
      return false;
    }

    // Atualizar o pedido
    const orderResult = await client.query(
      `UPDATE orders
       SET status = 'PROCESSADO'
       WHERE id = $1
       RETURNING id, status, total`,
      [pedidoId]
    );

    if (orderResult.rows.length === 0) {
      throw new Error(`Pedido ${pedidoId} não encontrado.`);
    }

    const order = orderResult.rows[0];

    // Registrar a mudança de status no histórico
    await client.query(
      `INSERT INTO order_status_history (order_id, status)
       VALUES ($1, $2)`,
      [pedidoId, 'PROCESSADO']
    );

    // Criar evento de saída na Outbox
    // Ele será publicado pelo Outbox Worker.
    const newEventId = randomUUID();

    const eventPayload = {
      eventId: newEventId,
      eventType: 'PEDIDO_PROCESSADO',
      pedidoId: order.id,
      status: order.status,
      total: order.total,
      processedAt: new Date().toISOString()
    };

    await client.query(
      `INSERT INTO outbox_events (id, event_type, payload)
       VALUES ($1, $2, $3::jsonb)`,
      [
        newEventId,
        'PEDIDO_PROCESSADO',
        JSON.stringify(eventPayload)
      ]
    );

    // Confirmar todas as alterações juntas
    await client.query('COMMIT');

    console.log(`Pedido ${pedidoId} processado com sucesso!`);

    return true;

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;

  } finally {
    client.release();
  }
}
