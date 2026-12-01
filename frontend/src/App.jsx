import { useEffect, useState, useCallback } from 'react';
import api from './services/api';
import Orders from './pages/Orders';
import Products from './pages/Products';

import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  ChartNoAxesCombined,
  Bell,
  Search,
  Menu,
  Plus,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Truck,
  X
} from 'lucide-react';

import './App.css';

function App() {
  const [activePage, setActivePage] = useState('Dashboard');
  const [menuOpen, setMenuOpen] = useState(false);

  const [stats, setStats] = useState({
    total_orders: 0,
    pending_orders: 0,
    processed_orders: 0,
    total_products: 0
  });

  const [loadingStats, setLoadingStats] = useState(true);
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [dashboardError, setDashboardError] = useState(false);

  // Busca estatísticas sem apagar os últimos dados válidos
  const loadDashboardStats = useCallback(async () => {
    try {
      const response = await api.get('/pedidos/estatisticas');

      if (response.data) {
        setStats(previous => ({
          ...previous,
          ...response.data
        }));
      }

      setDashboardError(false);

    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
      setDashboardError(true);

    } finally {
      setLoadingStats(false);
    }
  }, []);

  // Busca pedidos recentes sem apagar os últimos dados válidos
  const loadRecentOrders = useCallback(async () => {
    try {
      const response = await api.get('/pedidos');

      if (Array.isArray(response.data)) {
        setOrders(response.data.slice(0, 4));
      }

    } catch (error) {
      console.error('Erro ao carregar pedidos recentes:', error);
      setDashboardError(true);

    } finally {
      setLoadingOrders(false);
    }
  }, []);

  // Atualização inicial e automática a cada 30 segundos
  useEffect(() => {
    loadDashboardStats();
    loadRecentOrders();

    const interval = setInterval(() => {
      loadDashboardStats();
      loadRecentOrders();
    }, 30000);

    return () => clearInterval(interval);
  }, [loadDashboardStats, loadRecentOrders]);

  const refreshDashboard = () => {
    loadDashboardStats();
    loadRecentOrders();
  };

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard },
    { name: 'Pedidos', icon: ShoppingCart },
    { name: 'Produtos', icon: Package },
    { name: 'Relatórios', icon: ChartNoAxesCombined }
  ];

  function renderStatus(status) {
    const icons = {
      'Processando': <Clock size={14} />,
      'Concluído': <CheckCircle2 size={14} />,
      'Pendente': <Clock size={14} />
    };

    return (
      <span className={`status status-${status.toLowerCase()}`}>
        {icons[status] || <Clock size={14} />}
        {status}
      </span>
    );
  }

  function getStatusLabel(status) {
    const statusLabels = {
      PENDENTE: 'Pendente',
      PROCESSANDO: 'Processando',
      PROCESSADO: 'Concluído'
    };

    return statusLabels[status] || status;
  }

  return (
    <div className="app-container">

      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>

        <div className="brand">
          <div className="brand-icon">
            <ShoppingCart size={23} />
          </div>

          <div>
            <h2>OrderFlow</h2>
            <span>GESTÃO DE PEDIDOS</span>
          </div>

          <button
            className="close-menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="menu-label">
          MENU PRINCIPAL
        </div>

        <nav className="navigation">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? 'active' : ''
                }`}
                onClick={() => {
                  setActivePage(item.name);
                  setMenuOpen(false);

                  if (item.name === 'Dashboard') {
                    refreshDashboard();
                  }
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">

          <div className="system-status">
            <span className="online-dot"></span>

            <div>
              <strong>Sistema operacional</strong>
              <small>Serviços disponíveis</small>
            </div>
          </div>

          <div className="profile">
            <div className="avatar">LG</div>

            <div>
              <strong>Administrador</strong>
              <small>Gerenciador</small>
            </div>
          </div>

        </div>
      </aside>

      {menuOpen && (
        <button
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <main className="main-content">

        <header className="topbar">

          <div className="topbar-left">

            <button
              className="menu-toggle"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div>
              <span className="breadcrumb">
                Página inicial /
              </span>

              <h1>{activePage}</h1>
            </div>

          </div>

          <div className="topbar-actions">

            <button
              className="icon-button"
              aria-label="Pesquisar"
            >
              <Search size={19} />
            </button>

            <button
              className="icon-button notification-button"
              aria-label="Notificações"
            >
              <Bell size={19} />
              <span></span>
            </button>

            <div className="topbar-avatar">
              LG
            </div>

          </div>
        </header>

        {activePage === 'Dashboard' && (

          <section className="page-content">

            <div className="welcome-section">

              <div>
                <h2>Visão geral</h2>

                <p>
                  Acompanhe o desempenho e a movimentação dos seus pedidos.
                </p>
              </div>

              <button
                className="primary-button"
                onClick={() => setActivePage('Pedidos')}
              >
                <Plus size={18} />
                Novo pedido
              </button>

            </div>

            {dashboardError && (
              <p role="status">
                Não foi possível atualizar algumas informações.
                Exibindo os últimos dados disponíveis.
              </p>
            )}

            <div className="stats-grid">

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total de pedidos</span>
                  <div className="stat-icon purple">
                    <ShoppingCart size={20} />
                  </div>
                </div>

                <h3>
                  {loadingStats ? '...' : stats.total_orders}
                </h3>

                <span className="stat-description">
                  Pedidos cadastrados
                </span>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Em processamento</span>
                  <div className="stat-icon orange">
                    <Clock size={20} />
                  </div>
                </div>

                <h3>
                  {loadingStats ? '...' : stats.pending_orders}
                </h3>

                <span className="stat-description">
                  Pedidos aguardando processamento
                </span>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Concluídos</span>
                  <div className="stat-icon green">
                    <CheckCircle2 size={20} />
                  </div>
                </div>

                <h3>
                  {loadingStats ? '...' : stats.processed_orders}
                </h3>

                <span className="stat-description">
                  Pedidos finalizados
                </span>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Produtos</span>
                  <div className="stat-icon blue">
                    <Package size={20} />
                  </div>
                </div>

                <h3>
                  {loadingStats ? '...' : stats.total_products}
                </h3>

                <span className="stat-description">
                  Produtos cadastrados
                </span>
              </div>

            </div>

            <div className="content-grid">

              <section className="panel orders-panel">

                <div className="panel-header">

                  <div>
                    <h3>Pedidos recentes</h3>
                    <p>
                      Acompanhe os últimos pedidos cadastrados.
                    </p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => setActivePage('Pedidos')}
                  >
                    Ver todos <ArrowUpRight size={16} />
                  </button>

                </div>

                <div className="table-wrapper">

                  <table>

                    <thead>
                      <tr>
                        <th>Pedido</th>
                        <th>Itens</th>
                        <th>Data</th>
                        <th>Valor</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>

                      {loadingOrders ? (
                        <tr>
                          <td colSpan="5">
                            Carregando pedidos...
                          </td>
                        </tr>
                      ) : orders.length === 0 ? (
                        <tr>
                          <td colSpan="5">
                            Nenhum pedido cadastrado.
                          </td>
                        </tr>
                      ) : (
                        orders.map((order) => {

                          const status = getStatusLabel(order.status);

                          const date = order.created_at
                            ? new Date(order.created_at).toLocaleDateString('pt-BR')
                            : '-';

                          const value = Number(order.total).toLocaleString(
                            'pt-BR',
                            {
                              style: 'currency',
                              currency: 'BRL'
                            }
                          );

                          const items = (order.items || [])
                            .map((item) => {
                              return `${item.name} (${item.quantity}x)`;
                            })
                            .join(', ');

                          return (
                            <tr key={order.id}>
                              <td className="order-id">
                                #{order.id}
                              </td>

                              <td>
                                {items || 'Sem itens'}
                              </td>

                              <td>{date}</td>

                              <td className="order-value">
                                {value}
                              </td>

                              <td>
                                {renderStatus(status)}
                              </td>
                            </tr>
                          );
                        })
                      )}

                    </tbody>

                  </table>

                </div>

              </section>

              <section className="panel activity-panel">

                <div className="panel-header">
                  <div>
                    <h3>Atividade do sistema</h3>
                    <p>Resumo dos processos</p>
                  </div>
                </div>

                <div className="activity-item">
                  <div className="activity-icon green">
                    <CheckCircle2 size={18} />
                  </div>

                  <div>
                    <strong>Pedido concluído</strong>
                    <p>Um pedido foi finalizado.</p>
                    <small>Informação demonstrativa</small>
                  </div>
                </div>

                <div className="activity-item">
                  <div className="activity-icon orange">
                    <Clock size={18} />
                  </div>

                  <div>
                    <strong>Pedido em processamento</strong>
                    <p>Um novo pedido está sendo processado.</p>
                    <small>Informação demonstrativa</small>
                  </div>
                </div>

                <div className="activity-item">
                  <div className="activity-icon blue">
                    <Truck size={18} />
                  </div>

                  <div>
                    <strong>Estoque atualizado</strong>
                    <p>Movimentação de produtos registrada.</p>
                    <small>Informação demonstrativa</small>
                  </div>
                </div>

              </section>

            </div>

          </section>
        )}

        {activePage === 'Pedidos' && <Orders />}

        {activePage === 'Produtos' && <Products />}

        {activePage === 'Relatórios' && (
          <section className="page-content">
            <div className="panel placeholder-panel">
              <ChartNoAxesCombined size={38} />
              <h3>Relatórios</h3>
              <p>
                Vamos implementar os relatórios na próxima etapa.
              </p>
            </div>
          </section>
        )}

      </main>

    </div>
  );
}

export default App;
