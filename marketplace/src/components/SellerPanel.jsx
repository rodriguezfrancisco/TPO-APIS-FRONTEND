import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCurrentUser } from './Redux/userSlice';
import { fetchCategories, createCategory } from './Redux/categorySlice';
import { createProduct, uploadProductImage } from './Redux/productSlice';
import './SellerPanel.css';

const SellerPanel = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Estados globales desde Redux
    const { token, currentUser, loading: userLoading } = useSelector((state) => state.user);
    const { items: categories, error: categoryError } = useSelector((state) => state.category);
    const { error: productError } = useSelector((state) => state.product);

    // Estados locales del formulario de alta
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [stock, setStock] = useState('');
    const [discountPercentage, setDiscountPercentage] = useState(0);
    const [categoryId, setCategoryId] = useState('');
    const [files, setFiles] = useState([]);
    const [fileInputKey, setFileInputKey] = useState(0);

    // Estados locales de UI y feedback
    const [newCategoryName, setNewCategoryName] = useState('');
    const [feedback, setFeedback] = useState(null);
    const [localError, setLocalError] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [lastAction, setLastAction] = useState(null);

    // Etapa de montaje: verificamos sesión, perfil y categorías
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

    // Selecciona la primera categoría disponible cuando se cargan
    useEffect(() => {
        if (categories.length > 0 && !categoryId) {
            setCategoryId(categories[0].id);
        }
    }, [categories, categoryId]);

    const handleCreateCategory = async (e) => {
        e.preventDefault();
        if (!newCategoryName.trim()) return;
        setLocalError(null);
        setFeedback(null);
        setLastAction('category');

        const result = await dispatch(createCategory({
            token,
            description: newCategoryName.trim()
        }));

        if (createCategory.fulfilled.match(result)) {
            const createdCat = result.payload;
            setCategoryId(createdCat.id);
            setNewCategoryName('');
            setFeedback(`Categoría "${createdCat.description}" creada.`);
        }
    };

    const handleCreateProduct = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setLocalError(null);
        setFeedback(null);
        setLastAction('product');

        const productPayload = {
            name: name.trim(),
            description: description.trim(),
            price: Number(price),
            stock: Number(stock),
            discount_percentage: Number(discountPercentage) || 0,
            id_category: Number(categoryId)
        };

        const result = await dispatch(createProduct({ token, product: productPayload }));

        if (createProduct.fulfilled.match(result)) {
            const createdProduct = result.payload;
            const selectedFiles = Array.from(files);

            // Limpiamos el formulario
            setName('');
            setDescription('');
            setPrice('');
            setStock('');
            setDiscountPercentage(0);
            setFiles([]);
            setFileInputKey((prev) => prev + 1);

            let imageErrors = [];

            // Subimos las imágenes una por una mediante Redux para respetar el orden
            for (const file of selectedFiles) {
                const imgResult = await dispatch(uploadProductImage({
                    token,
                    productId: createdProduct.id,
                    file
                }));
                if (uploadProductImage.rejected.match(imgResult)) {
                    imageErrors = [...imageErrors, `No se pudo subir la imagen ${file.name}.`];
                }
            }

            if (imageErrors.length > 0) {
                setLocalError(`La figura se publicó, pero hubo errores con las imágenes: ${imageErrors.join(' ')}`);
            } else {
                setFeedback('¡Figura publicada con éxito!');
            }
        }

        setSubmitting(false);
    };

    const reduxError = lastAction === 'category' ? categoryError : lastAction === 'product' ? productError : null;
    const errorMessage = localError || reduxError;

    if (userLoading || !currentUser) {
        return (
            <section className="seller-wrapper">
                <div className="seller-container">
                    <p className="seller-message">
                        {userLoading ? 'Cargando panel...' : 'No pudimos identificar tu cuenta. Volvé a iniciar sesión.'}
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
                        Tu cuenta está registrada como <strong>Comprador</strong>. Para publicar figuras necesitás una cuenta de <strong>Vendedor</strong>.
                    </p>
                </div>
            </section>
        );
    }
    const isAdmin = currentUser.role === 'ADMIN';
    return (
        <section className="seller-wrapper">
            <div className="seller-container seller-container-narrow">
                <div className="seller-top-bar">
                    <h2 className="seller-title">Panel de Vendedor</h2>
                    {/* Botón superior */}
                    <Link to="/sell/publications" className="seller-nav-btn">
                        {isAdmin ? 'Administrar publicaciones →' : 'Ver mis publicaciones →'}
                    </Link>
                </div>

                {errorMessage && <p className="seller-error-box" role="alert">{errorMessage}</p>}
                {feedback && (
                    <div className="seller-success-box" role="status">
                        <p>{feedback}</p>
                        {/* Link dentro del mensaje de éxito al publicar */}
                        <Link to="/sell/publications" className="seller-success-link">
                            {isAdmin ? 'Ir a administrar publicaciones →' : 'Ir a administrar mis publicaciones →'}
                        </Link>
                    </div>
                )}

                <div className="seller-box">
                    <h3 className="seller-subtitle">Publicar nueva figura</h3>

                    {currentUser?.role === 'ADMIN' && (
                        <form className="seller-cat-form" onSubmit={handleCreateCategory}>
                            <input
                                type="text"
                                className="seller-field"
                                placeholder="Nueva categoría (ej: JoJo, Valkyrie...)"
                                value={newCategoryName}
                                onChange={(e) => setNewCategoryName(e.target.value)}
                            />
                            <button type="submit" className="seller-btn-small">
                                + Categoría
                            </button>
                        </form>
                    )}

                    <form className="seller-form" onSubmit={handleCreateProduct}>
                        <label className="seller-label" htmlFor="prod-name">Nombre de la figura</label>
                        <input
                            id="prod-name"
                            type="text"
                            className="seller-field"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />

                        <label className="seller-label" htmlFor="prod-cat">Categoría</label>
                        <select
                            id="prod-cat"
                            className="seller-field"
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            required
                        >
                            {categories.length === 0 && (
                                <option value="">Sin categorías cargadas</option>
                            )}
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.description}
                                </option>
                            ))}
                        </select>

                        <div className="seller-row-3">
                            <div className="seller-group">
                                <label className="seller-label" htmlFor="prod-price">Precio ($)</label>
                                <input
                                    id="prod-price"
                                    type="number"
                                    min="1"
                                    className="seller-field"
                                    required
                                    value={price}
                                    onChange={(e) => setPrice(e.target.value)}
                                />
                            </div>
                            <div className="seller-group">
                                <label className="seller-label" htmlFor="prod-stock">Stock</label>
                                <input
                                    id="prod-stock"
                                    type="number"
                                    min="0"
                                    className="seller-field"
                                    required
                                    value={stock}
                                    onChange={(e) => setStock(e.target.value)}
                                />
                            </div>
                            <div className="seller-group">
                                <label className="seller-label" htmlFor="prod-disc">Descuento (%)</label>
                                <input
                                    id="prod-disc"
                                    type="number"
                                    min="0"
                                    max="99"
                                    className="seller-field"
                                    value={discountPercentage}
                                    onChange={(e) => setDiscountPercentage(e.target.value)}
                                />
                            </div>
                        </div>

                        <label className="seller-label" htmlFor="prod-desc">Descripción</label>
                        <textarea
                            id="prod-desc"
                            rows="3"
                            className="seller-field"
                            required
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                        />

                        <label className="seller-label" htmlFor="prod-files">
                            Fotos del producto (una o más)
                        </label>
                        <input
                            key={fileInputKey}
                            id="prod-files"
                            type="file"
                            accept="image/*"
                            multiple
                            className="seller-field"
                            onChange={(e) => setFiles(e.target.files)}
                        />
                        <p className="seller-hint">
                            Para elegir varias fotos, mantené Ctrl (o Shift) apretado mientras las seleccionás en la misma ventana.
                        </p>
                        {files.length > 0 && (
                            <p className="seller-hint">
                                {files.length} {files.length === 1 ? 'foto elegida' : 'fotos elegidas'}: {Array.from(files).map((file) => file.name).join(', ')}
                            </p>
                        )}

                        <button
                            type="submit"
                            className="seller-btn-primary"
                            disabled={submitting || categories.length === 0}
                        >
                            {submitting ? 'Publicando...' : 'Publicar figura'}
                        </button>
                    </form>
                </div>
            </div>
        </section>
    );
};

export default SellerPanel;