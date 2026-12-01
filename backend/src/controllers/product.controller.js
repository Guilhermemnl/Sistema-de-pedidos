import {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  updateProductStock
} from '../services/product.service.js';

function validateProduct(data) {
  const { name, description, price, stock } = data;

  if (typeof name !== 'string' || !name.trim()) {
    return 'O nome do produto é obrigatório.';
  }

  if (name.trim().length > 150) {
    return 'O nome deve ter no máximo 150 caracteres.';
  }

  if (
    price === undefined ||
    price === null ||
    price === '' ||
    !Number.isFinite(Number(price)) ||
    Number(price) < 0
  ) {
    return 'Informe um preço válido.';
  }

  if (
    stock === undefined ||
    stock === null ||
    stock === '' ||
    !Number.isInteger(Number(stock)) ||
    Number(stock) < 0
  ) {
    return 'Informe uma quantidade de estoque válida.';
  }

  if (description !== undefined && description !== null &&
      typeof description !== 'string') {
    return 'A descrição deve ser um texto.';
  }

  return null;
}

function validateId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

// Listar produtos
export async function listProductsController(req, res) {
  try {
    const products = await listProducts();
    return res.status(200).json(products);
  } catch (error) {
    console.error('Erro ao listar produtos:', error);
    return res.status(500).json({
      error: 'Erro interno ao buscar produtos.'
    });
  }
}

// Buscar produto por ID
export async function getProductByIdController(req, res) {
  try {
    const id = validateId(req.params.id);

    if (!id) {
      return res.status(400).json({
        error: 'ID do produto inválido.'
      });
    }

    const product = await getProductById(id);

    if (!product) {
      return res.status(404).json({
        error: 'Produto não encontrado.'
      });
    }

    return res.status(200).json(product);
  } catch (error) {
    console.error('Erro ao buscar produto:', error);
    return res.status(500).json({
      error: 'Erro interno ao buscar produto.'
    });
  }
}

// Cadastrar produto
export async function createProductController(req, res) {
  try {
    const validationError = validateProduct(req.body);

    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const product = await createProduct({
      ...req.body,
      name: req.body.name.trim(),
      price: Number(req.body.price),
      stock: Number(req.body.stock)
    });

    return res.status(201).json({
      message: 'Produto cadastrado com sucesso!',
      product
    });
  } catch (error) {
    console.error('Erro ao cadastrar produto:', error);
    return res.status(500).json({
      error: 'Erro interno ao cadastrar produto.'
    });
  }
}

// Atualizar produto
export async function updateProductController(req, res) {
  try {
    const id = validateId(req.params.id);

    if (!id) {
      return res.status(400).json({
        error: 'ID do produto inválido.'
      });
    }

    const validationError = validateProduct(req.body);

    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const product = await updateProduct(id, {
      ...req.body,
      name: req.body.name.trim(),
      price: Number(req.body.price),
      stock: Number(req.body.stock)
    });

    if (!product) {
      return res.status(404).json({
        error: 'Produto não encontrado.'
      });
    }

    return res.status(200).json({
      message: 'Produto atualizado com sucesso!',
      product
    });
  } catch (error) {
    console.error('Erro ao atualizar produto:', error);
    return res.status(500).json({
      error: 'Erro interno ao atualizar produto.'
    });
  }
}

// Atualizar somente o estoque
export async function updateProductStockController(req, res) {
  try {
    const id = validateId(req.params.id);
    const stock = req.body.stock;

    if (!id) {
      return res.status(400).json({
        error: 'ID do produto inválido.'
      });
    }

    if (
      stock === undefined ||
      stock === null ||
      stock === '' ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      return res.status(400).json({
        error: 'Informe uma quantidade de estoque válida.'
      });
    }

    const product = await updateProductStock(id, Number(stock));

    if (!product) {
      return res.status(404).json({
        error: 'Produto não encontrado.'
      });
    }

    return res.status(200).json({
      message: 'Estoque atualizado com sucesso!',
      product
    });
  } catch (error) {
    console.error('Erro ao atualizar estoque:', error);
    return res.status(500).json({
      error: 'Erro interno ao atualizar estoque.'
    });
  }
}

// Excluir produto
export async function deleteProductController(req, res) {
  try {
    const id = validateId(req.params.id);

    if (!id) {
      return res.status(400).json({
        error: 'ID do produto inválido.'
      });
    }

    const deleted = await deleteProduct(id);

    if (!deleted) {
      return res.status(404).json({
        error: 'Produto não encontrado.'
      });
    }

    return res.status(200).json({
      message: 'Produto excluído com sucesso!'
    });
  } catch (error) {
    console.error('Erro ao excluir produto:', error);

    if (error.code === '23503') {
      return res.status(409).json({
        error: 'Este produto não pode ser excluído porque está associado a pedidos.'
      });
    }

    return res.status(500).json({
      error: 'Erro interno ao excluir produto.'
    });
  }
}
