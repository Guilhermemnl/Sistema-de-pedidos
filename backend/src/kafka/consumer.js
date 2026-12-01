
import { Kafka } from 'kafkajs';
import dotenv from 'dotenv';

import { processOrderEvent } from '../workers/order.worker.js';

dotenv.config();

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID,
  brokers: process.env.KAFKA_BROKERS.split(',')
});

const consumer = kafka.consumer({
  groupId: process.env.KAFKA_GROUP_ID
});

export async function connectConsumer() {
  await consumer.connect();

  await consumer.subscribe({
    topic: 'pedidos.criados',
    fromBeginning: true
  });

  console.log('Kafka Consumer conectado!');

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      try {
        const pedido = JSON.parse(message.value.toString());

        console.log('Novo evento recebido!');
        console.log('Tópico:', topic);
        console.log('Partição:', partition);
        console.log('Pedido:', pedido);

        // Enviar o evento para o Worker
        await processOrderEvent(pedido);

      } catch (error) {
        console.error('Erro ao processar evento Kafka:', error);

        // O erro é propagado para que o KafkaJS
        // não considere essa mensagem processada com sucesso.
        throw error;
      }
    }
  });
}

export async function disconnectConsumer() {
  await consumer.disconnect();
}

export default consumer;
