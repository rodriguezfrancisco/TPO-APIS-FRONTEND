import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchOrders } from './Redux/orderSlice';
import './UserProfile.css';
import './UserOrders.css';

const ORDERS_PER_PAGE = 6;

const formatPrice = (price) => {
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        maximumFractionDigits: 0
    }).format(price || 0);
};

const UserOrders = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Estados globales desde Redux
    const { token } = useSelector((state) => state.user);
    const { items: orders, loaded, loading, error } = useSelector((state) => state.order);
    const orderList = Array.isArray(orders) ? orders : [];

    // Filtros y paginación locales
    const [search, setSearch] = useState('');
    const [paymentFilter, setPaymentFilter] = useState('');
    const [deliveryFilter, setDeliveryFilter] = useState('');
    const [sort, setSort] = useState('recent');
    const [page, setPage] = useState(0);

    useEffect(() => {
        if (!token) {
            navigate('/login');
            return;
        }
        if (!loaded) {
            dispatch(fetchOrders(token));
        }
    }, [token, loaded, dispatch, navigate]);

    // Volvemos a página 1 si cambia cualquier filtro
    useEffect(() => {
        setPage(0);
    }, [search, paymentFilter, deliveryFilter, sort]);

    const query = search.trim().toLowerCase().replace(/^#/, '');

    const filteredOrders = orderList.filter((order) => {
        const idText = String(order.id ?? '');
        const dateText = (order.date || '').toLowerCase();
        const paymentText = (order.paymentMethod || '').toLowerCase();
        const deliveryText = (order.deliveryMethod || '').toLowerCase();

        const matchesSearch =
            query === '' ||
            idText.includes(query) ||
            dateText.includes(query) ||
            paymentText.includes(query) ||
            deliveryText.includes(query);

        const matchesPayment =
            paymentFilter === '' || paymentText.includes(paymentFilter);

        const matchesDelivery =
            deliveryFilter === '' || deliveryText.includes(deliveryFilter);

        return matchesSearch && matchesPayment && matchesDelivery;
    });

    const sortedOrders = [...filteredOrders].sort((a, b) => {
        if (sort === 'oldest') return (a.id ?? 0) - (b.id ?? 0);
        if (sort === 'total-desc') return (b.total ?? 0) - (a.total ?? 0);
        if (sort === 'total-asc') return (a.total ?? 0) - (b.total ?? 0);
        return (b.id ?? 0) - (a.id ?? 0); // 'recent'
    });

    const totalPages = Math.max(1, Math.ceil(sortedOrders.length / ORDERS_PER_PAGE));
    const safePage = Math.min(page, totalPages - 1);
    const paginatedOrders = sortedOrders.slice(
        safePage * ORDERS_PER_PAGE,
        safePage * ORDERS_PER_PAGE + ORDERS_PER_PAGE
    );

    const hasFilters =
        search.trim() !== '' ||
        paymentFilter !== '' ||
        deliveryFilter !== '' ||
        sort !== 'recent';

    const clearFilters = () => {
        setSearch('');
        setPaymentFilter('');
        setDeliveryFilter('');
        setSort('recent');
        setPage(0);
    };

    const changePage = (newPage) => {
        setPage(newPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <section className="profile-wrapper">
            <div className="profile-container">
                {/* 1. Cabecera */}
                <div className="profile-top-bar">
                    <h2 className="profile-main-title">Mis Compras</h2>
                    <Link to="/profile" className="profile-nav-btn">
                        ← Volver a mi perfil
                    </Link>
                </div>

                {/* 2. Buscador y filtros */}
                <div className="orders-filters">
                    <input
                        type="search"
                        className="orders-field orders-search-input"
                        placeholder="Buscar por N° de orden o fecha (ej: 12, 2026-11)..."
                        aria-label="Buscar compras"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    <select
                        className="orders-field"
                        aria-label="Filtrar por medio de pago"
                        value={paymentFilter}
                        onChange={(e) => setPaymentFilter(e.target.value)}
                    >
                        <option value="">Todos los pagos</option>
                        <option value="tarjeta">Tarjeta</option>
                        <option value="transferencia">Transferencia</option>
                        <option value="efectivo">Efectivo</option>
                    </select>

                    <select
                        className="orders-field"
                        aria-label="Filtrar por forma de entrega"
                        value={deliveryFilter}
                        onChange={(e) => setDeliveryFilter(e.target.value)}
                    >
                        <option value="">Todas las entregas</option>
                        <option value="domicilio">Envío a domicilio</option>
                        <option value="retiro">Retiro por local</option>
                    </select>

                    <select
                        className="orders-field"
                        aria-label="Ordenar compras"
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                    >
                        <option value="recent">Más recientes primero</option>
                        <option value="oldest">Más antiguas primero</option>
                        <option value="total-desc">Mayor monto</option>
                        <option value="total-asc">Menor monto</option>
                    </select>

                    {hasFilters && (
                        <button type="button" className="orders-clear-btn" onClick={clearFilters}>
                            Limpiar
                        </button>
                    )}
                </div>

                {/* 3. Mensajes y listado */}
                {loading && orderList.length === 0 && (
                    <p className="profile-status-box">Cargando compras...</p>
                )}

                {!loading && error && (
                    <p className="profile-status-box" role="alert">{error}</p>
                )}

                {!loading && !error && paginatedOrders.length === 0 && (
                    <div className="orders-empty-box">
                        <p className="profile-status-box">
                            {hasFilters
                                ? 'No hay compras que coincidan con tu búsqueda.'
                                : 'Todavía no realizaste ninguna compra.'}
                        </p>
                        {!hasFilters && (
                            <Link to="/products" className="orders-cta-btn">
                                Explorar catálogo
                            </Link>
                        )}
                    </div>
                )}

                {paginatedOrders.length > 0 && (
                    <>
                        <p className="orders-count">
                            Mostrando {paginatedOrders.length} de {sortedOrders.length}{' '}
                            {sortedOrders.length === 1 ? 'compra' : 'compras'}
                        </p>

                        <div className="orders-grid">
                            {paginatedOrders.map((order) => (
                                <article key={order.id} className="orders-card">
                                    <div className="profile-order-top">
                                        <span className="profile-order-id">Orden #{order.id}</span>
                                        <span className="profile-order-date">{order.date}</span>
                                    </div>
                                    <p className="profile-order-detail">
                                        Pago: <strong>{order.paymentMethod}</strong>
                                    </p>
                                    <p className="profile-order-detail">
                                        Entrega: <strong>{order.deliveryMethod}</strong>
                                    </p>
                                    <div className="profile-order-total">
                                        <span>Total</span>
                                        <span>{formatPrice(order.total)}</span>
                                    </div>
                                </article>
                            ))}
                        </div>

                        {totalPages > 1 && (
                            <nav className="orders-pagination" aria-label="Paginación de compras">
                                <button
                                    type="button"
                                    className="orders-page-btn"
                                    disabled={safePage === 0}
                                    onClick={() => changePage(safePage - 1)}
                                >
                                    Anterior
                                </button>
                                <span className="orders-page-info">
                                    Página {safePage + 1} de {totalPages}
                                </span>
                                <button
                                    type="button"
                                    className="orders-page-btn"
                                    disabled={safePage >= totalPages - 1}
                                    onClick={() => changePage(safePage + 1)}
                                >
                                    Siguiente
                                </button>
                            </nav>
                        )}
                    </>
                )}
            </div>
        </section>
    );
};

export default UserOrders;