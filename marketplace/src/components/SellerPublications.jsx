import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCurrentUser } from './Redux/userSlice';
import { fetchCategories } from './Redux/categorySlice';
import {
    fetchSellerProducts,
    updateProduct,
    disableProduct
} from './Redux/productSlice';
import './SellerPanel.css';
import './SellerPublications.css';

const URL = 'http://localhost:8080';
const IMAGE_URL = `${URL}/images/view/`;
const PAGE_SIZE = 6;

const SellerPublications = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Estados globales desde Redux
    const { token, currentUser, loading: userLoading } = useSelector((state) => state.user);
    const { items: categories } = useSelector((state) => state.category);
    const {
        sellerItems: myProducts,
        sellerItemsLoaded,
        loading: productLoading,
        error: productError
    } = useSelector((state) => state.product);

    // Filtros, pestaña y paginación locales
    const [activeTab, setActiveTab] = useState('active'); // 'active' | 'inactive'
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [sort, setSort] = useState('default');
    const [page, setPage] = useState(0);

    // Feedback local
    const [feedback, setFeedback] = useState(null);
    const [localError, setLocalError] = useState(null);
    const [actionAttempted, setActionAttempted] = useState(false);

    const role = currentUser ? currentUser.role : null;
    const isAdmin = role === 'ADMIN';

    useEffect(() => {
        if (!token) {
            navigate('/login');
            return;
        }
        if (!currentUser) {
            dispatch(fetchCurrentUser(token));
        }
        if (categories.length === 0) {
            dispatch(fetchCategories());
        }
    }, [token, currentUser, categories.length, dispatch, navigate]);

    useEffect(() => {
        if (token && role && role !== 'BUYER' && !sellerItemsLoaded) {
            dispatch(fetchSellerProducts(token));
        }
    }, [token, role, sellerItemsLoaded, dispatch]);

    // Volvemos a la primera página cuando cambian pestaña o filtros
    useEffect(() => {
        setPage(0);
    }, [activeTab, search, selectedCategory, sort]);

    const activeProducts = myProducts.filter((p) => p.state !== false);
    const inactiveProducts = myProducts.filter((p) => p.state === false);
    const tabProducts = activeTab === 'active' ? activeProducts : inactiveProducts;

    // Filtrado por buscador y categoría
    const query = search.trim().toLowerCase();
    const filteredProducts = tabProducts.filter((prod) => {
        const matchesSearch =
            query === '' ||
            (prod.name || '').toLowerCase().includes(query) ||
            (prod.description || '').toLowerCase().includes(query);

        const matchesCategory =
            selectedCategory === '' ||
            (prod.categoryName || '').toLowerCase() === selectedCategory.toLowerCase();

        return matchesSearch && matchesCategory;
    });

    // Ordenamiento
    const sortedProducts = [...filteredProducts].sort((a, b) => {
        if (sort === 'stock-asc') return (a.stock ?? 0) - (b.stock ?? 0);
        if (sort === 'price-asc') return (a.price ?? 0) - (b.price ?? 0);
        if (sort === 'price-desc') return (b.price ?? 0) - (a.price ?? 0);
        return (b.id ?? 0) - (a.id ?? 0);
    });

    // Paginación segura
    const totalPages = Math.max(1, Math.ceil(sortedProducts.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages - 1);
    const paginatedProducts = sortedProducts.slice(
        safePage * PAGE_SIZE,
        safePage * PAGE_SIZE + PAGE_SIZE
    );

    const hasFilters = search.trim() !== '' || selectedCategory !== '' || sort !== 'default';

    const clearFilters = () => {
        setSearch('');
        setSelectedCategory('');
        setSort('default');
        setPage(0);
    };

    const changePage = (newPage) => {
        setPage(newPage);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleUpdateProduct = async (productId, updatedFields) => {
        setLocalError(null);
        setFeedback(null);

        if (!updatedFields.name) {
            setLocalError('El nombre de la figura no puede estar vacío.');
            return;
        }
        if (!updatedFields.description) {
            setLocalError('La descripción no puede estar vacía.');
            return;
        }
        if (!Number.isFinite(updatedFields.price) || updatedFields.price <= 0) {
            setLocalError('El precio debe ser mayor a 0.');
            return;
        }
        if (!Number.isFinite(updatedFields.stock) || updatedFields.stock < 0) {
            setLocalError('El stock no puede ser negativo.');
            return;
        }
        if (
            !Number.isFinite(updatedFields.discount_percentage) ||
            updatedFields.discount_percentage < 0 ||
            updatedFields.discount_percentage > 99
        ) {
            setLocalError('El descuento debe estar entre 0% y 99%.');
            return;
        }

        const sameName = myProducts.find(
            (p) => p.id !== productId && p.name.toLowerCase() === updatedFields.name.toLowerCase()
        );
        if (sameName) {
                setLocalError(
                    isAdmin
                        ? `Ya existe otra figura llamada "${sameName.name}". Elegí un nombre distinto.`
                        : `Ya tenés otra figura llamada "${sameName.name}". Elegí un nombre distinto.`
                );
                return;
            }

        setActionAttempted(true);
        const result = await dispatch(updateProduct({
            token,
            id: productId,
            changes: updatedFields
        }));

        if (updateProduct.fulfilled.match(result)) {
            const updatedProduct = result.payload;
            setFeedback(
                updatedFields.state === true
                    ? `"${updatedProduct.name}" volvió a publicarse en el catálogo.`
                    : `"${updatedProduct.name}" actualizado.`
            );
        }
    };

    const handleDisableProduct = async (productId) => {
        setLocalError(null);
        setFeedback(null);
        setActionAttempted(true);

        const result = await dispatch(disableProduct({ token, id: productId }));

        if (disableProduct.fulfilled.match(result)) {
            setFeedback('Publicación pausada y retirada de los carritos.');
        }
    };

    const errorMessage = localError || (actionAttempted ? productError : null);

    if (userLoading || !currentUser) {
        return (
            <section className="seller-wrapper">
                <div className="seller-container">
                    <p className="seller-message">
                        {userLoading ? 'Cargando publicaciones...' : 'No pudimos identificar tu cuenta. Volvé a iniciar sesión.'}
                    </p>
                </div>
            </section>
        );
    }

    if (currentUser.role === 'BUYER') {
        return (
            <section className="seller-wrapper">
                <div className="seller-container">
                    <p className="seller-message">
                        Tu cuenta está registrada como <strong>Comprador</strong>. Para administrar publicaciones necesitás una cuenta de <strong>Vendedor</strong>.
                    </p>
                </div>
            </section>
        );
    }

    return (
        <section className="seller-wrapper">
            <div className="seller-container">
                {/* 1. Cabecera y botón para publicar */}
                <div className="seller-top-bar">
                    {/* 1. Título principal */}
                    <h2 className="seller-title">
                        {isAdmin ? 'Administrar Publicaciones' : 'Mis Publicaciones'}
                    </h2>
                    <Link to="/sell" className="seller-nav-btn">
                        ← Publicar nueva figura
                    </Link>
                </div>

                {/* 2. Pestañas Activas / Desactivadas */}
                <div className="pubs-tabs" role="tablist" aria-label="Estado de publicaciones">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'active'}
                        className={`pubs-tab ${activeTab === 'active' ? 'active' : ''}`}
                        onClick={() => {
                            setActiveTab('active');
                            setFeedback(null);
                            setLocalError(null);
                        }}
                    >
                        Activas ({activeProducts.length})
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'inactive'}
                        className={`pubs-tab ${activeTab === 'inactive' ? 'active' : ''}`}
                        onClick={() => {
                            setActiveTab('inactive');
                            setFeedback(null);
                            setLocalError(null);
                        }}
                    >
                        Desactivadas ({inactiveProducts.length})
                    </button>
                </div>

                {/* 3. Barra de búsqueda, categoría y orden */}
                <div className="pubs-filters">
                    <input
                        type="search"
                        className="seller-field pubs-search-input"
                        placeholder="Buscar por nombre o descripción..."
                        aria-label={isAdmin ? 'Buscar en publicaciones' : 'Buscar en mis publicaciones'}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                    {categories.length > 0 && (
                        <select
                            className="seller-field"
                            aria-label="Filtrar por categoría"
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                        >
                            <option value="">Todas las categorías</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.description}>
                                    {cat.description}
                                </option>
                            ))}
                        </select>
                    )}

                    <select
                        className="seller-field"
                        aria-label="Ordenar publicaciones"
                        value={sort}
                        onChange={(e) => setSort(e.target.value)}
                    >
                        <option value="default">Más recientes</option>
                        <option value="stock-asc">Menor stock primero</option>
                        <option value="price-asc">Precio: menor a mayor</option>
                        <option value="price-desc">Precio: mayor a menor</option>
                    </select>

                    {hasFilters && (
                        <button type="button" className="pubs-clear-btn" onClick={clearFilters}>
                            Limpiar
                        </button>
                    )}
                </div>

                {/* 4. Mensajes de estado */}
                {errorMessage && <p className="seller-error-box" role="alert">{errorMessage}</p>}
                {feedback && <p className="seller-success-box" role="status">{feedback}</p>}

                {/* 5. Resultados en grilla paginada */}
                {productLoading && myProducts.length === 0 ? (
                    <p className="seller-message">Cargando publicaciones...</p>
                ) : paginatedProducts.length === 0 ? (
                    <p className="seller-message">
                        {hasFilters
                            ? 'No hay publicaciones que coincidan con tu búsqueda.'
                            : activeTab === 'active'
                                ? (isAdmin ? 'No hay figuras activas en este momento.' : 'No tenés figuras activas en este momento.')
                                : (isAdmin ? 'No hay figuras desactivadas en este momento.' : 'Todavía no desactivaste ninguna figura.')}
                    </p>
                ) : (
                    <>
                        <p className="pubs-count">
                            Mostrando {paginatedProducts.length} de {sortedProducts.length}{' '}
                            {sortedProducts.length === 1 ? 'publicación' : 'publicaciones'}
                        </p>

                        <div className="pubs-grid">
                            {paginatedProducts.map((prod) => (
                                <SellerProductRow
                                    key={prod.id}
                                    product={prod}
                                    showSeller={isAdmin}
                                    onUpdate={handleUpdateProduct}
                                    onDelete={handleDisableProduct}
                                />
                            ))}
                        </div>

                        {totalPages > 1 && (
                            <nav className="pubs-pagination" aria-label="Paginación de publicaciones">
                                <button
                                    type="button"
                                    className="pubs-page-btn"
                                    disabled={safePage === 0}
                                    onClick={() => changePage(safePage - 1)}
                                >
                                    Anterior
                                </button>
                                <span className="pubs-page-info">
                                    Página {safePage + 1} de {totalPages}
                                </span>
                                <button
                                    type="button"
                                    className="pubs-page-btn"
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

const SellerProductRow = ({ product, showSeller, onUpdate, onDelete }) => {
    const [name, setName] = useState(product.name);
    const [description, setDescription] = useState(product.description || '');
    const [price, setPrice] = useState(product.price);
    const [stock, setStock] = useState(product.stock);
    const [discount, setDiscount] = useState(product.discountPercentage || 0);

    const hasImage = product.imageIds && product.imageIds.length > 0;
    const isInactive = product.state === false;

    const buildPayload = () => ({
        name: name.trim(),
        description: description.trim(),
        price: price === '' ? NaN : Number(price),
        stock: stock === '' ? NaN : Number(stock),
        discount_percentage: discount === '' ? 0 : Number(discount)
    });

    const handleSave = (e) => {
        e.preventDefault();
        onUpdate(product.id, buildPayload());
    };

    const handleRepublish = () => {
        onUpdate(product.id, {
            ...buildPayload(),
            state: true
        });
    };

    return (
        <form className={isInactive ? 'seller-item-card inactive-card' : 'seller-item-card'} onSubmit={handleSave}>
            <div className="seller-item-header">
                <div className="seller-item-thumb">
                    {hasImage ? (
                        <img src={`${IMAGE_URL}${product.imageIds[0]}`} alt={product.name} />
                    ) : (
                        <span>ゴ</span>
                    )}
                </div>
                <div className="seller-item-title-box">
                    <h4 className="seller-item-name">{product.name}</h4>
                    <span className="seller-item-cat">
                        {product.categoryName}
                        {showSeller && product.sellerUsername && ` • @${product.sellerUsername}`}
                        {isInactive && ' • DESACTIVADA'}
                    </span>
                </div>

                {isInactive ? (
                    <button
                        type="button"
                        className="seller-btn-secondary"
                        onClick={handleRepublish}
                    >
                        Volver a publicar
                    </button>
                ) : (
                    <button
                        type="button"
                        className="seller-btn-danger"
                        onClick={() => onDelete(product.id)}
                    >
                        Desactivar
                    </button>
                )}
            </div>

            <div className="seller-group">
                <label className="seller-label-sm">Nombre</label>
                <input
                    type="text"
                    className="seller-field-sm"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
            </div>
            <div className="seller-group">
                <label className="seller-label-sm">Descripción</label>
                <textarea
                    rows="2"
                    className="seller-field-sm"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                />
            </div>

            <div className="seller-row-3">
                <div className="seller-group">
                    <label className="seller-label-sm">Precio ($)</label>
                    <input
                        type="number"
                        min="1"
                        required
                        className="seller-field-sm"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                    />
                </div>
                <div className="seller-group">
                    <label className="seller-label-sm">Stock</label>
                    <input
                        type="number"
                        min="0"
                        required
                        className="seller-field-sm"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                    />
                </div>
                <div className="seller-group">
                    <label className="seller-label-sm">Desc. (%)</label>
                    <input
                        type="number"
                        min="0"
                        max="99"
                        className="seller-field-sm"
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                    />
                </div>
            </div>

            {!isInactive && (
                <button type="submit" className="seller-btn-secondary">
                    Guardar cambios
                </button>
            )}
        </form>
    );
};

export default SellerPublications;