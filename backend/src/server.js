
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import productRoutes from './routes/product.routes.js';
import orderRoutes from './routes/order.routes.js';

import {
  connectConsumer,
  disconnectConsumer
} from './kafka/consumer.js';

import {
  connectProducer,
  disconnectProducer
} from './kafka/producer.js';

import { startOutboxWorker } from './workers/outbox.worker.js';

dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Rotas
app.get('/', (req, res) => {
  res.json({
    message: 'API do Sistema de Pedidos funcionando!'
  });
});

app.use('/produtos', productRoutes);
app.use('/pedidos', orderRoutes);

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    // Conecta o Producer ao Kafka
    await connectProducer();

    // Conecta o Consumer ao Kafka
    await connectConsumer();

    // Inicia o servidor HTTP
    app.listen(PORT, () => {
      console.log(`Servidor rodando na porta ${PORT}`);
    });

    // Inicia o processamento dos eventos da Outbox
    startOutboxWorker().catch((error) => {
      console.error('Erro no Outbox Worker:', error);
    });

  } catch (error) {
    console.error('Erro ao iniciar o servidor:', error);
    process.exit(1);
  }
}

// Encerramento organizado
async function shutdown() {
  console.log('Encerrando o servidor...');

  try {
    await disconnectConsumer();
    await disconnectProducer();

    console.log('Conexões encerradas.');
  } catch (error) {
    console.error('Erro ao encerrar conexões:', error);
  } finally {
    process.exit(0);
  }
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Inicializa a aplicação
startServer();
