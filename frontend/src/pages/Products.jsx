import { useEffect, useState } from 'react';
import {
  Package,
  RefreshCw,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Save,
  AlertTriangle,
  Boxes
} from 'lucide-react';
import api from '../services/api';

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [stockProduct, setStockProduct] = useState(null);
  const [stockValue, setStockValue] = useState('');

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: '',
    stock: ''
  });

  async function loadProducts() {
    try {
      setLoading(true);
      setError('');

      const response = await api.get('/produtos');
      setProducts(response.data);
    } catch (err) {
      console.error(err);
      setError('Não foi possível carregar os produtos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  function formatCurrency(value) {
    return Number(value).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  }

  function openNewProduct() {
    setEditingProduct(null);
    setForm({
      name: '',
      description: '',
      price: '',
      stock: ''
    });
    setError('');
    setSuccess('');
    setShowForm(true);
  }

  function openEditProduct(product) {
    setEditingProduct(product);
    setForm({
      name: product.name,
      description: product.description || '',
      price: product.price,
      stock: product.stock
    });
    setError('');
    setSuccess('');
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingProduct(null);
  }

  function handleFormChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const data = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        stock: Number(form.stock)
      };

      if (editingProduct) {
        await api.put(`/produtos/${editingProduct.id}`, data);
        setSuccess('Produto atualizado com sucesso!');
      } else {
        await api.post('/produtos', data);
        setSuccess('Produto cadastrado com sucesso!');
      }

      closeForm();
      await loadProducts();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Não foi possível salvar o produto.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Deseja realmente excluir o produto "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setError('');
      setSuccess('');

      await api.delete(`/produtos/${product.id}`);

      setSuccess('Produto excluído com sucesso!');
      await loadProducts();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Não foi possível excluir o produto.');
    }
  }

  function openStockEditor(product) {
    setStockProduct(product);
    setStockValue(String(product.stock));
    setError('');
    setSuccess('');
  }

  async function handleStockUpdate(event) {
    event.preventDefault();

    const stock = Number(stockValue);

    if (!Number.isInteger(stock) || stock < 0) {
      setError('Informe uma quantidade de estoque válida.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      await api.patch(`/produtos/${stockProduct.id}/estoque`, {
        stock
      });

      setStockProduct(null);
      setSuccess('Estoque atualizado com sucesso!');
      await loadProducts();
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Não foi possível atualizar o estoque.');
    } finally {
      setSaving(false);
    }
  }

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const lowStock = products.filter(
    (product) => Number(product.stock) <= 5
  ).length;

  return (
    <section>
      <div className="welcome-section">
        <div>
          <h2>Gerenciamento de produtos</h2>
          <p>Cadastre, edite e controle o estoque dos seus produtos.</p>
        </div>

        <div className="product-header-actions">
          <button className="primary-button" onClick={openNewProduct}>
            <Plus size={17} />
            Novo produto
          </button>

          <button className="secondary-button" onClick={loadProducts}>
            <RefreshCw size={17} />
            Atualizar
          </button>
        </div>
      </div>

      {error && <div className="product-message error">{error}</div>}
      {success && <div className="product-message success">{success}</div>}

      <div className="product-summary">
        <div className="product-summary-card">
          <div className="product-summary-icon">
            <Package size={22} />
          </div>
          <div>
            <span>Total de produtos</span>
            <strong>{products.length}</strong>
          </div>
        </div>

        <div className="product-summary-card">
          <div className="product-summary-icon warning">
            <AlertTriangle size={22} />
          </div>
          <div>
            <span>Estoque baixo</span>
            <strong>{lowStock}</strong>
          </div>
        </div>
      </div>

      <div className="products-toolbar">
        <div className="products-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Pesquisar produto pelo nome..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <p>Carregando produtos...</p>
      ) : filteredProducts.length === 0 ? (
        <div className="products-empty">
          <Package size={35} />
          <h3>Nenhum produto encontrado</h3>
          <p>Cadastre um produto ou tente outra pesquisa.</p>
        </div>
      ) : (
        <div className="products-grid">
          {filteredProducts.map((product) => (
            <article className="product-card" key={product.id}>
              <div className="product-card-top">
                <span className="product-id">Produto #{product.id}</span>

                <div className="product-card-icon">
                  <Package size={21} />
                </div>
              </div>

              <h3>{product.name}</h3>

              <p className="product-description">
                {product.description || 'Sem descrição cadastrada.'}
              </p>

              <strong className="product-price">
                {formatCurrency(product.price)}
              </strong>

              <div className="product-stock-row">
                <span>Estoque disponível</span>
                <strong className={
                  Number(product.stock) <= 5 ? 'stock-low' : 'stock-normal'
                }>
                  {product.stock} unidades
                </strong>
              </div>

              {Number(product.stock) <= 5 && (
                <div className="product-low-warning">
                  <AlertTriangle size={15} />
                  Estoque baixo
                </div>
              )}

              <div className="product-actions">
                <button
                  className="product-action-button stock-button"
                  onClick={() => openStockEditor(product)}
                >
                  <Boxes size={16} />
                  Estoque
                </button>

                <button
                  className="product-action-button edit-button"
                  onClick={() => openEditProduct(product)}
                >
                  <Pencil size={16} />
                  Editar
                </button>

                <button
                  className="product-action-button delete-button"
                  onClick={() => handleDelete(product)}
                  aria-label={`Excluir ${product.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {showForm && (
        <div className="product-modal-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeForm();
        }}>
          <div className="product-modal">
            <div className="product-modal-header">
              <div>
                <h2>{editingProduct ? 'Editar produto' : 'Novo produto'}</h2>
                <p>Preencha as informações do produto.</p>
              </div>

              <button className="product-modal-close" onClick={closeForm}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Nome do produto</label>
              <input
                name="name"
                value={form.name}
                onChange={handleFormChange}
                placeholder="Ex.: Notebook"
                maxLength={150}
                required
              />

              <label>Descrição</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleFormChange}
                placeholder="Descreva o produto..."
                rows={3}
              />

              <div className="product-form-row">
                <div>
                  <label>Preço (R$)</label>
                  <input
                    name="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={handleFormChange}
                    placeholder="0,00"
                    required
                  />
                </div>

                <div>
                  <label>Estoque inicial</label>
                  <input
                    name="stock"
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={handleFormChange}
                    placeholder="0"
                    required
                  />
                </div>
              </div>

              <div className="product-modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeForm}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving ? 'Salvando...' : 'Salvar produto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {stockProduct && (
        <div className="product-modal-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setStockProduct(null);
        }}>
          <div className="product-modal stock-modal">
            <div className="product-modal-header">
              <div>
                <h2>Atualizar estoque</h2>
                <p>{stockProduct.name}</p>
              </div>

              <button
                className="product-modal-close"
                onClick={() => setStockProduct(null)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleStockUpdate}>
              <label>Nova quantidade em estoque</label>
              <input
                type="number"
                min="0"
                step="1"
                value={stockValue}
                onChange={(event) => setStockValue(event.target.value)}
                required
              />

              <div className="product-modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => setStockProduct(null)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving ? 'Salvando...' : 'Atualizar estoque'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default Products;
