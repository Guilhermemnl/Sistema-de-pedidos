
import {
  createOrder,
  listOrders,
  getOrderById,
  getDashboardStats
} from '../services/order.service.js';

export async function createOrderController(req, res) {
  try {
    const { items } = req.body;
    const order = await createOrder(items);

    return res.status(201).json({
      message: 'Pedido criado com sucesso!',
      order
    });
  } catch (error) {
    console.error('Erro ao criar pedido:', error);

    let statusCode = 500;

    if (
      error.message.includes('inválidos') ||
      error.message.includes('precisa conter')
    ) {
      statusCode = 400;
    } else if (error.message.includes('não encontrado')) {
      statusCode = 404;
    } else if (error.message.includes('Estoque insuficiente')) {
      statusCode = 409;
    }

    return res.status(statusCode).json({
      error: statusCode === 500
        ? 'Erro interno ao criar pedido.'
        : error.message
    });
  }
}

export async function listOrdersController(req, res) {
  try {
    const orders = await listOrders();
    return res.status(200).json(orders);
  } catch (error) {
    console.error('Erro ao listar pedidos:', error);

    return res.status(500).json({
      error: 'Erro interno ao buscar pedidos.'
    });
  }
}

export async function getOrderByIdController(req, res) {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        error: 'Número do pedido inválido.'
      });
    }

    const order = await getOrderById(id);

    if (!order) {
      return res.status(404).json({
        error: 'Pedido não encontrado.'
      });
    }

    return res.status(200).json(order);
  } catch (error) {
    console.error('Erro ao buscar detalhes do pedido:', error);

    return res.status(500).json({
      error: 'Erro interno ao buscar detalhes do pedido.'
    });
  }
}

export async function dashboardStatsController(req, res) {
  try {
    const stats = await getDashboardStats();
    return res.status(200).json(stats);
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);

    return res.status(500).json({
      error: 'Erro interno ao buscar estatísticas.'
    });
  }
}
