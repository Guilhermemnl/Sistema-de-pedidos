
import { pool } from '../config/database.js';
import { sendMessage } from '../kafka/producer.js';
import { TOPICS } from '../kafka/topics.js';

const INTERVAL_MS = 3000;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function processOutboxEvent() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Seleciona um evento pendente e bloqueia sua linha
    const result = await client.query(
      `SELECT id, event_type, payload
       FROM outbox_events
       WHERE published_at IS NULL
       ORDER BY created_at ASC
       LIMIT 1
       FOR UPDATE SKIP LOCKED`
    );

    if (result.rows.length === 0) {
      await client.query('COMMIT');
      return false;
    }

    const event = result.rows[0];

    try {
      let topic;

      if (event.event_type === 'PEDIDO_CRIADO') {
  topic = TOPICS.PEDIDOS_CRIADOS;

} else if (event.event_type === 'PEDIDO_PROCESSADO') {
  topic = TOPICS.PEDIDOS_PROCESSADOS;

} else {
  throw new Error(`Tipo de evento desconhecido: ${event.event_type}`);
}

      // Publica o evento no Kafka
      await sendMessage(topic, event.payload);

      // Marca como publicado e contabiliza a tentativa
      await client.query(
        `UPDATE outbox_events
         SET published_at = CURRENT_TIMESTAMP,
             attempts = attempts + 1
         WHERE id = $1`,
        [event.id]
      );

      await client.query('COMMIT');

      console.log(`Evento ${event.id} publicado com sucesso!`);

      return true;

    } catch (error) {
      // Registra a tentativa mesmo quando a publicação falha
      await client.query(
        `UPDATE outbox_events
         SET attempts = attempts + 1
         WHERE id = $1`,
        [event.id]
      );

      await client.query('COMMIT');

      console.error(
        `Erro ao publicar evento ${event.id}:`,
        error.message
      );

      return false;
    }

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Erro no Outbox Worker:', error);
    return false;

  } finally {
    client.release();
  }
}

export async function startOutboxWorker() {
  console.log('Outbox Worker iniciado!');

  while (true) {
    await processOutboxEvent();
    await sleep(INTERVAL_MS);
  }
}
