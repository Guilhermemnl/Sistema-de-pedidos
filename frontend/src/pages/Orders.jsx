import { useEffect, useState } from 'react';
import {
  ShoppingCart,
  RefreshCw,
  Plus,
  Trash2,
  Send,
  Search,
  Eye,
  X,
  Clock,
  CheckCircle2,
  History
} from 'lucide-react';
import api from '../services/api';

function Orders() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);

  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  async function loadOrders() {
    const response = await api.get('/pedidos');

    if (Array.isArray(response.data)) {
      setOrders(response.data);
    }
  }

  async function loadProducts() {
    const response = await api.get('/produtos');

    if (Array.isArray(response.data)) {
      setProducts(response.data);
    }
  }

  async function loadData() {
    try {
      setError('');
      await Promise.all([loadOrders(), loadProducts()]);
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
      setError('Não foi possível carregar os dados.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();

    const interval = setInterval(() => {
      loadOrders().catch((err) => {
        console.error('Erro ao atualizar pedidos:', err);
      });
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  function formatCurrency(value) {
    return Number(value || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  }

  function formatDate(value) {
    if (!value) return '-';

    return new Date(value).toLocaleString('pt-BR');
  }

  function getStatusLabel(status) {
    const labels = {
      PENDENTE: 'Pendente',
      PROCESSANDO: 'Processando',
      PROCESSADO: 'Concluído',
      CANCELADO: 'Cancelado'
    };

    return labels[status] || status;
  }

  function getStatusClass(status) {
    const classes = {
      PENDENTE: 'pending',
      PROCESSANDO: 'processing',
      PROCESSADO: 'completed',
      CANCELADO: 'cancelled'
    };

    return classes[status] || 'pending';
  }

  function renderStatus(status) {
    const icons = {
      PENDENTE: <Clock size={14} />,
      PROCESSANDO: <RefreshCw size={14} />,
      PROCESSADO: <CheckCircle2 size={14} />,
      CANCELADO: <X size={14} />
    };

    return (
      <span className={`order-status-badge ${getStatusClass(status)}`}>
        {icons[status] || <Clock size={14} />}
        {getStatusLabel(status)}
      </span>
    );
  }

  function addToCart() {
    setError('');
    setSuccess('');

    const product = products.find(
      (item) => String(item.id) === String(selectedProductId)
    );

    const amount = Number(quantity);

    if (!product) {
      setError('Selecione um produto.');
      return;
    }

    if (!Number.isInteger(amount) || amount <= 0) {
      setError('Informe uma quantidade válida.');
      return;
    }

    const existingItem = cart.find(
      (item) => item.productId === Number(product.id)
    );

    const currentQuantity = existingItem ? existingItem.quantity : 0;
    const newQuantity = currentQuantity + amount;

    if (newQuantity > product.stock) {
      setError(`Estoque insuficiente. Disponível: ${product.stock}.`);
      return;
    }

    if (existingItem) {
      setCart((currentCart) =>
        currentCart.map((item) =>
          item.productId === Number(product.id)
            ? { ...item, quantity: newQuantity }
            : item
        )
      );
    } else {
      setCart((currentCart) => [
        ...currentCart,
        {
          productId: Number(product.id),
          name: product.name,
          price: Number(product.price),
          quantity: amount
        }
      ]);
    }

    setSelectedProductId('');
    setQuantity(1);
  }

  function removeFromCart(productId) {
    setCart((currentCart) =>
      currentCart.filter((item) => item.productId !== productId)
    );
  }

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  async function createOrder(event) {
    event.preventDefault();

    setError('');
    setSuccess('');

    if (cart.length === 0) {
      setError('Adicione pelo menos um produto ao pedido.');
      return;
    }

    try {
      setSubmitting(true);

      const response = await api.post('/pedidos', {
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity
        }))
      });

      setSuccess(
        `Pedido #${response.data.order.id} criado com sucesso!`
      );

      setCart([]);

      await Promise.all([loadOrders(), loadProducts()]);
    } catch (err) {
      console.error('Erro ao criar pedido:', err);

      setError(
        err.response?.data?.error ||
        'Não foi possível criar o pedido.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function openOrderDetails(orderId) {
    try {
      setLoadingDetails(true);
      setSelectedOrder(null);

      const response = await api.get(`/pedidos/${orderId}`);

      setSelectedOrder(response.data);
    } catch (err) {
      console.error('Erro ao buscar detalhes:', err);
      setError('Não foi possível carregar os detalhes do pedido.');
    } finally {
      setLoadingDetails(false);
    }
  }

  const filteredOrders = orders.filter((order) => {
    const matchesSearch = String(order.id)
      .toLowerCase()
      .includes(searchTerm.trim().toLowerCase());

    const matchesStatus =
      statusFilter === 'TODOS' || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <section className="page-content">

      <div className="welcome-section">
        <div>
          <h2>Gerenciamento de pedidos</h2>
          <p>Crie pedidos, consulte detalhes e acompanhe o processamento.</p>
        </div>

        <button
          className="primary-button"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Atualizar
        </button>
      </div>

      {error && (
        <div className="form-message error-message" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="form-message success-message" role="status">
          {success}
        </div>
      )}

      {/* FORMULÁRIO DE CRIAÇÃO */}

      <div className="panel order-form-panel">

        <div className="panel-header">
          <div>
            <h3><ShoppingCart size={18} /> Novo pedido</h3>
            <p>Selecione os produtos e suas respectivas quantidades.</p>
          </div>
        </div>

        <form onSubmit={createOrder}>

          <div className="order-fields">

            <div className="field-group">
              <label htmlFor="product">Produto</label>

              <select
                id="product"
                value={selectedProductId}
                onChange={(event) => setSelectedProductId(event.target.value)}
                disabled={loading}
              >
                <option value="">Selecione um produto</option>

                {products.map((product) => (
                  <option
                    key={product.id}
                    value={product.id}
                    disabled={product.stock <= 0}
                  >
                    {product.name} — {formatCurrency(product.price)}
                    {' '} (Estoque: {product.stock})
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group quantity-field">
              <label htmlFor="quantity">Quantidade</label>

              <input
                id="quantity"
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
              />
            </div>

            <button
              type="button"
              className="secondary-button"
              onClick={addToCart}
              disabled={loading}
            >
              <Plus size={17} />
              Adicionar
            </button>

          </div>

          <div className="cart-section">
            <h4>Itens do pedido</h4>

            {cart.length === 0 ? (
              <p className="empty-cart">
                Nenhum produto adicionado ao pedido.
              </p>
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Produto</th>
                      <th>Preço unitário</th>
                      <th>Quantidade</th>
                      <th>Subtotal</th>
                      <th>Ação</th>
                    </tr>
                  </thead>

                  <tbody>
                    {cart.map((item) => (
                      <tr key={item.productId}>
                        <td>{item.name}</td>
                        <td>{formatCurrency(item.price)}</td>
                        <td>{item.quantity}</td>
                        <td className="order-value">
                          {formatCurrency(item.price * item.quantity)}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="remove-button"
                            onClick={() => removeFromCart(item.productId)}
                            aria-label={`Remover ${item.name}`}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="cart-footer">
              <div>
                <span>Total do pedido</span>
                <strong>{formatCurrency(total)}</strong>
              </div>

              <button
                type="submit"
                className="primary-button"
                disabled={submitting || cart.length === 0}
              >
                <Send size={17} />
                {submitting ? 'Enviando...' : 'Confirmar pedido'}
              </button>
            </div>
          </div>

        </form>
      </div>

      {/* LISTAGEM E FILTROS */}

      <div className="panel orders-list-panel">

        <div className="panel-header">
          <div>
            <h3>Pedidos cadastrados</h3>
            <p>
              {filteredOrders.length} de {orders.length} pedido(s).
            </p>
          </div>
        </div>

        <div className="orders-toolbar">

          <div className="orders-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Pesquisar pelo número do pedido..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="orders-filter">
            <label htmlFor="status-filter">Status:</label>

            <select
              id="status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="TODOS">Todos</option>
              <option value="PENDENTE">Pendente</option>
              <option value="PROCESSANDO">Processando</option>
              <option value="PROCESSADO">Concluído</option>
              <option value="CANCELADO">Cancelado</option>
            </select>
          </div>

        </div>

        {loading && <p>Carregando pedidos...</p>}

        {!loading && filteredOrders.length === 0 && (
          <div className="orders-empty">
            <ShoppingCart size={30} />
            <p>Nenhum pedido encontrado.</p>
            <small>Tente alterar a pesquisa ou o filtro de status.</small>
          </div>
        )}

        {!loading && filteredOrders.length > 0 && (
          <div className="table-wrapper">

            <table>
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Data</th>
                  <th>Itens</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Ação</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id}>

                    <td className="order-id">
                      #{order.id}
                    </td>

                    <td>
                      {formatDate(order.created_at)}
                    </td>

                    <td>
                      {(order.items || []).reduce(
                        (sum, item) => sum + Number(item.quantity),
                        0
                      )}
                      {' '}unidade(s)
                    </td>

                    <td className="order-value">
                      {formatCurrency(order.total)}
                    </td>

                    <td>
                      {renderStatus(order.status)}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="order-details-button"
                        onClick={() => openOrderDetails(order.id)}
                      >
                        <Eye size={16} />
                        Detalhes
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>

          </div>
        )}

      </div>

      {/* MODAL DE DETALHES */}

      {(loadingDetails || selectedOrder) && (
        <div
          className="order-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedOrder(null);
            }
          }}
        >

          <div
            className="order-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-modal-title"
          >

            <div className="order-modal-header">
              <div>
                <span>DETALHES DO PEDIDO</span>

                <h2 id="order-modal-title">
                  {selectedOrder
                    ? `Pedido #${selectedOrder.id}`
                    : 'Carregando...'}
                </h2>
              </div>

              <button
                type="button"
                className="order-modal-close"
                onClick={() => {
                  setSelectedOrder(null);
                  setLoadingDetails(false);
                }}
                aria-label="Fechar detalhes"
              >
                <X size={21} />
              </button>
            </div>

            {loadingDetails ? (
              <div className="orders-empty">
                <RefreshCw size={25} />
                <p>Carregando detalhes do pedido...</p>
              </div>
            ) : selectedOrder && (
              <div className="order-modal-content">

                <div className="order-detail-summary">

                  <div>
                    <span>Status atual</span>
                    {renderStatus(selectedOrder.status)}
                  </div>

                  <div>
                    <span>Data do pedido</span>
                    <strong>{formatDate(selectedOrder.created_at)}</strong>
                  </div>

                  <div>
                    <span>Valor total</span>
                    <strong className="order-detail-total">
                      {formatCurrency(selectedOrder.total)}
                    </strong>
                  </div>

                </div>

                <div className="order-detail-section">
                  <h3>Produtos do pedido</h3>

                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>Produto</th>
                          <th>Quantidade</th>
                          <th>Preço unitário</th>
                          <th>Subtotal</th>
                        </tr>
                      </thead>

                      <tbody>
                        {(selectedOrder.items || []).map((item, index) => (
                          <tr key={`${item.productId}-${index}`}>
                            <td>{item.name || 'Produto indisponível'}</td>
                            <td>{item.quantity}</td>
                            <td>{formatCurrency(item.unitPrice)}</td>
                            <td>
                              {formatCurrency(
                                Number(item.unitPrice) * Number(item.quantity)
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="order-detail-section">
                  <h3>
                    <History size={18} />
                    Histórico do pedido
                  </h3>

                  {selectedOrder.history?.length > 0 ? (
                    <div className="order-timeline">

                      {selectedOrder.history.map((entry, index) => (
                        <div
                          className="order-timeline-item"
                          key={`${entry.status}-${index}`}
                        >
                          <div className="order-timeline-icon">
                            {entry.status === 'PROCESSADO'
                              ? <CheckCircle2 size={17} />
                              : <Clock size={17} />}
                          </div>

                          <div>
                            <strong>
                              {getStatusLabel(entry.status)}
                            </strong>

                            <span>
                              {formatDate(entry.created_at)}
                            </span>
                          </div>
                        </div>
                      ))}

                    </div>
                  ) : (
                    <p>Não há histórico disponível para este pedido.</p>
                  )}
                </div>

              </div>
            )}

          </div>

        </div>
      )}

    </section>
  );
}

export default Orders;