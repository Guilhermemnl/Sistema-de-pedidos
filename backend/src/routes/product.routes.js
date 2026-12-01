import { Router } from 'express';
import {
  listProductsController,
  getProductByIdController,
  createProductController,
  updateProductController,
  updateProductStockController,
  deleteProductController
} from '../controllers/product.controller.js';

const router = Router();

router.get('/', listProductsController);
router.post('/', createProductController);
router.get('/:id', getProductByIdController);
router.put('/:id', updateProductController);
router.patch('/:id/estoque', updateProductStockController);
router.delete('/:id', deleteProductController);

export default router;
