
import { connectProducer, sendMessage, disconnectProducer } from './producer.js';
import { connectConsumer } from './consumer.js';

async function start() {
  await connectProducer();

  await connectConsumer();

  await sendMessage('pedidos.criados', {
    pedidoId: 1,
    cliente: 'Cliente Teste',
    produto: 'Notebook',
    valor: 3500,
    status: 'PENDENTE'
  });

  await disconnectProducer();
}

start().catch(console.error);
