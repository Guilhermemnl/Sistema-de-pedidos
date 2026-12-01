
import { Router } from 'express';

import {
  createOrderController,
  listOrdersController,
  getOrderByIdController,
  dashboardStatsController
} from '../controllers/order.controller.js';

const router = Router();

router.get('/', listOrdersController);
router.get('/estatisticas', dashboardStatsController);
router.get('/:id', getOrderByIdController);
router.post('/', createOrderController);

export default router;
