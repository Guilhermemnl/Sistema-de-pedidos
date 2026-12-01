
import dotenv from 'dotenv';
dotenv.config();

import { Kafka } from 'kafkajs';

const brokers = process.env.KAFKA_BROKERS;

if (!brokers) {
  throw new Error('KAFKA_BROKERS não foi definido no arquivo .env');
}

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'sistema-pedidos',
  brokers: brokers.split(',')
});

const producer = kafka.producer();

export async function connectProducer() {
  await producer.connect();
  console.log('Kafka Producer conectado!');
}

export async function sendMessage(topic, message) {
  await producer.send({
    topic,
    messages: [
      {
        key: String(message.pedidoId),
        value: JSON.stringify(message)
      }
    ]
  });

  console.log('Mensagem enviada para o Kafka!');
}

export async function disconnectProducer() {
  await producer.disconnect();
}

export default producer;
