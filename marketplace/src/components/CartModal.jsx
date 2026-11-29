import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { addToCart, removeOneFromCart, removeFromCart } from './Redux/cartSlice';
import { checkoutOrders } from './Redux/orderSlice';
import './CartModal.css';

const URL = 'http://localhost:8080';
const IMAGE_URL = `${URL}/images/view/`;

const formatPrice = (price) => {
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        maximumFractionDigits: 0
    }).format(price || 0);
};

const CartModal = ({ isOpen, onClose }) => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Estados globales desde Redux
    const { token } = useSelector((state) => state.user);
    const { items, total, loading: cartLoading, error: cartError } = useSelector((state) => state.cart);
    const { loading: orderLoading, error: orderError } = useSelector((state) => state.order);
    const { items: products, selected: selectedProduct, sellerItems } = useSelector((state) => state.product);

    // Paso actual del modal: 1 (Carrito), 2 (Tus datos), 3 (Listo)
    const [step, setStep] = useState(1);

    // Campos del Paso 2 (requeridos por OrderRequest en el backend)
    const [paymentMethod, setPaymentMethod] = useState('Tarjeta de crédito / débito');
    const [deliveryMethod, setDeliveryMethod] = useState('Envío a domicilio gratis');

    // Campos locales de simulación de pago (no se envían ni se persisten)
    const [cardHolder, setCardHolder] = useState('');
    const [cardNumber, setCardNumber] = useState('');
    const [cardExpiry, setCardExpiry] = useState('');
    const [cardCvv, setCardCvv] = useState('');
    const [installments, setInstallments] = useState('1 pago sin interés');
    const [transferName, setTransferName] = useState('');
    const [transferRef, setTransferRef] = useState('');
    const [cashProvider, setCashProvider] = useState('Rapipago');
    const [cashDni, setCashDni] = useState('');
    const [paymentError, setPaymentError] = useState(null);

    // Orden generada al confirmar en el Paso 3 y control para mostrar errores solo de la acción actual
    const [completedOrder, setCompletedOrder] = useState(null);
    const [actionAttempted, setActionAttempted] = useState(false);

    if (!isOpen) return null;

    const loading = cartLoading || orderLoading;
    const error = paymentError || (actionAttempted ? (step === 2 ? orderError : cartError) : null);

    // Usa item.imageId si viene del backend; si no, la busca en los productos cargados en Redux
    const getProductImageId = (item) => {
        if (item.imageId) return item.imageId;

        const fromCatalog = products.find((p) => p.id === item.productId);
        if (fromCatalog?.imageIds?.length > 0) return fromCatalog.imageIds[0];

        if (selectedProduct?.id === item.productId && selectedProduct?.imageIds?.length > 0) {
            return selectedProduct.imageIds[0];
        }

        const fromSeller = sellerItems.find((p) => p.id === item.productId);
        if (fromSeller?.imageIds?.length > 0) return fromSeller.imageIds[0];

        return null;
    };

    const resetPaymentFields = () => {
        setCardHolder('');
        setCardNumber('');
        setCardExpiry('');
        setCardCvv('');
        setInstallments('1 pago sin interés');
        setTransferName('');
        setTransferRef('');
        setCashProvider('Rapipago');
        setCashDni('');
        setPaymentError(null);
    };

    const handlePaymentMethodChange = (e) => {
        setPaymentMethod(e.target.value);
        setPaymentError(null);
    };

    // Formateadores simples para la simulación de tarjeta y DNI
    const handleCardNumberChange = (e) => {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
        const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
        setCardNumber(formatted);
    };

    const handleCardExpiryChange = (e) => {
        const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
        const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
        setCardExpiry(formatted);
    };

    const handleCardCvvChange = (e) => {
        setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4));
    };

    const handleCashDniChange = (e) => {
        setCashDni(e.target.value.replace(/\D/g, '').slice(0, 8));
    };

    // Sumar 1 unidad (+)
    const handleIncrease = (item) => {
        setActionAttempted(true);
        dispatch(addToCart({ token, productId: item.productId, quantity: 1 }));
    };

    // Restar 1 unidad (-)
    const handleDecrease = (item) => {
        setActionAttempted(true);
        dispatch(removeOneFromCart({ token, productId: item.productId }));
    };

    // Quitar producto completo del carrito
    const handleRemove = (productId) => {
        setActionAttempted(true);
        dispatch(removeFromCart({ token, productId }));
    };

    // Confirmar compra (POST /orders/checkout)
    const handleCheckout = async (e) => {
        e.preventDefault();
        setPaymentError(null);

        // Validaciones locales de la simulación según el medio elegido
        if (paymentMethod === 'Tarjeta de crédito / débito') {
            const cleanNumber = cardNumber.replace(/\s/g, '');
            const month = Number(cardExpiry.slice(0, 2));

            if (cardHolder.trim().length < 3) {
                setPaymentError('Ingresá el nombre del titular tal como figura en la tarjeta.');
                return;
            }
            if (cleanNumber.length < 16) {
                setPaymentError('El número de tarjeta debe tener 16 dígitos.');
                return;
            }
            if (cardExpiry.length < 5 || month < 1 || month > 12) {
                setPaymentError('Ingresá una fecha de vencimiento válida (MM/AA).');
                return;
            }
            if (cardCvv.length < 3) {
                setPaymentError('El código de seguridad debe tener 3 o 4 dígitos.');
                return;
            }
        } else if (paymentMethod === 'Transferencia bancaria') {
            if (transferName.trim().length < 3 || transferRef.trim().length < 4) {
                setPaymentError('Completá el titular de la cuenta y el número de comprobante.');
                return;
            }
        } else if (paymentMethod === 'Efectivo en punto de pago') {
            if (cashDni.length < 7) {
                setPaymentError('Ingresá un DNI válido (7 u 8 dígitos).');
                return;
            }
        }

        setActionAttempted(true);
        const result = await dispatch(checkoutOrders({ token, paymentMethod, deliveryMethod }));

        if (checkoutOrders.fulfilled.match(result)) {
            setCompletedOrder(result.payload.order);
            setActionAttempted(false);
            resetPaymentFields();
            setStep(3);
        }
    };

    const handleCloseModal = () => {
        setStep(1);
        setActionAttempted(false);
        setCompletedOrder(null);
        resetPaymentFields();
        onClose();
    };

    return (
        <div className="cart-overlay" onClick={handleCloseModal}>
            <div className="cart-modal" onClick={(e) => e.stopPropagation()}>

                {/* 1. Cabecera */}
                <div className="cart-header">
                    <h2 className="cart-title">Tu carrito</h2>
                    <button
                        type="button"
                        className="cart-close-btn"
                        onClick={handleCloseModal}
                        aria-label="Cerrar carrito"
                    >
                        ✕
                    </button>
                </div>

                {/* 2. Barra de progreso de 3 pasos */}
                <div className="cart-stepper">
                    <div className="step-item">
                        <div className={`step-circle ${step >= 1 ? 'active' : ''}`}>1</div>
                        <span className="step-label">Carrito</span>
                    </div>
                    <div className="step-line"></div>
                    <div className="step-item">
                        <div className={`step-circle ${step >= 2 ? 'active' : ''}`}>2</div>
                        <span className="step-label">Tus datos</span>
                    </div>
                    <div className="step-line"></div>
                    <div className="step-item">
                        <div className={`step-circle ${step === 3 ? 'active' : ''}`}>3</div>
                        <span className="step-label">Listo</span>
                    </div>
                </div>

                {/* Mensaje de error si ocurre algún problema */}
                {error && <p className="cart-error" role="alert">{error}</p>}

                {/* --- PASO 1: CARRITO --- */}
                {step === 1 && (
                    <>
                        {!token ? (
                            <div className="cart-empty">
                                <p>Iniciá sesión para armar y ver tu carrito.</p>
                                <button
                                    type="button"
                                    className="cart-btn-primary"
                                    onClick={() => {
                                        handleCloseModal();
                                        navigate('/login');
                                    }}
                                >
                                    Ir a iniciar sesión
                                </button>
                            </div>
                        ) : items.length === 0 ? (
                            <div className="cart-empty">
                                <p>Tu carrito está vacío.</p>
                                <button type="button" className="cart-btn-secondary" onClick={handleCloseModal}>
                                    Ver figuras
                                </button>
                            </div>
                        ) : (
                            <>
                                {/* Lista de productos */}
                                <div className="cart-items-list">
                                    {items.map((item) => {
                                        const imageId = getProductImageId(item);
                                        return (
                                            <div key={item.id || item.productId} className="cart-item">
                                                <div className="cart-item-img-box">
                                                    {imageId ? (
                                                        <img
                                                            src={`${IMAGE_URL}${imageId}`}
                                                            alt={item.productName}
                                                            className="cart-item-img"
                                                        />
                                                    ) : (
                                                        <span className="cart-item-placeholder">ゴ</span>
                                                    )}
                                                </div>

                                                <div className="cart-item-info">
                                                    <h3 className="cart-item-name">{item.productName}</h3>
                                                    <p className="cart-item-unit">
                                                        {formatPrice(item.unitPrice)} cada una
                                                    </p>
                                                    <button
                                                        type="button"
                                                        className="cart-item-remove"
                                                        disabled={loading}
                                                        onClick={() => handleRemove(item.productId)}
                                                    >
                                                        Quitar
                                                    </button>
                                                </div>

                                                <div className="cart-qty-box">
                                                    <button
                                                        type="button"
                                                        className="cart-qty-btn"
                                                        disabled={loading}
                                                        onClick={() => handleDecrease(item)}
                                                    >
                                                        -
                                                    </button>
                                                    <span className="cart-qty-value">{item.quantity}</span>
                                                    <button
                                                        type="button"
                                                        className="cart-qty-btn"
                                                        disabled={loading}
                                                        onClick={() => handleIncrease(item)}
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Barra de envío gratis */}
                                <div className="cart-shipping-banner">
                                    <p>¡Tenés envío gratis!</p>
                                    <div className="cart-shipping-bar"></div>
                                </div>

                                {/* Resumen de costos */}
                                <div className="cart-summary">
                                    <div className="cart-summary-row">
                                        <span>Subtotal</span>
                                        <span>{formatPrice(total)}</span>
                                    </div>
                                    <div className="cart-summary-row">
                                        <span>Envío</span>
                                        <span>Gratis</span>
                                    </div>
                                    <div className="cart-total-row">
                                        <span>Total</span>
                                        <span>{formatPrice(total)}</span>
                                    </div>
                                </div>

                                {/* Botones de acción */}
                                <div className="cart-actions">
                                    <button
                                        type="button"
                                        className="cart-btn-secondary"
                                        onClick={handleCloseModal}
                                    >
                                        Seguir comprando
                                    </button>
                                    <button
                                        type="button"
                                        className="cart-btn-primary"
                                        disabled={loading}
                                        onClick={() => {
                                            setActionAttempted(false);
                                            setPaymentError(null);
                                            setStep(2);
                                        }}
                                    >
                                        Continuar
                                    </button>
                                </div>
                            </>
                        )}
                    </>
                )}

                {/* --- PASO 2: TUS DATOS (Método de pago, simulación y envío) --- */}
                {step === 2 && (
                    <form className="cart-checkout-form" onSubmit={handleCheckout} autoComplete="off">
                        <label className="cart-form-label" htmlFor="payment-method">
                            Medio de pago
                        </label>
                        <select
                            id="payment-method"
                            className="cart-form-select"
                            value={paymentMethod}
                            onChange={handlePaymentMethodChange}
                        >
                            <option value="Tarjeta de crédito / débito">Tarjeta de crédito / débito</option>
                            <option value="Transferencia bancaria">Transferencia bancaria</option>
                            <option value="Efectivo en punto de pago">Efectivo en punto de pago</option>
                        </select>

                        {/* Formulario dinámico según medio de pago (simulación visual) */}
                        {paymentMethod === 'Tarjeta de crédito / débito' && (
                            <div className="cart-payment-box">
                                <label className="cart-form-label" htmlFor="sim-titular">
                                    Titular de la tarjeta
                                </label>
                                <input
                                    id="sim-titular"
                                    type="text"
                                    className="cart-form-input"
                                    placeholder="Como figura en la tarjeta"
                                    autoComplete="off"
                                    value={cardHolder}
                                    onChange={(e) => setCardHolder(e.target.value)}
                                    required
                                />

                                <label className="cart-form-label" htmlFor="sim-numero">
                                    Número de tarjeta
                                </label>
                                <input
                                    id="sim-numero"
                                    type="text"
                                    inputMode="numeric"
                                    className="cart-form-input"
                                    placeholder="0000 0000 0000 0000"
                                    autoComplete="off"
                                    value={cardNumber}
                                    onChange={handleCardNumberChange}
                                    required
                                />

                                <div className="cart-form-row">
                                    <div className="cart-form-group">
                                        <label className="cart-form-label" htmlFor="sim-vto">
                                            Vencimiento
                                        </label>
                                        <input
                                            id="sim-vto"
                                            type="text"
                                            inputMode="numeric"
                                            className="cart-form-input"
                                            placeholder="MM/AA"
                                            autoComplete="off"
                                            value={cardExpiry}
                                            onChange={handleCardExpiryChange}
                                            required
                                        />
                                    </div>
                                    <div className="cart-form-group">
                                        <label className="cart-form-label" htmlFor="sim-cod">
                                            CVV
                                        </label>
                                        <input
                                            id="sim-cod"
                                            type="text"
                                            inputMode="numeric"
                                            className="cart-form-input cart-cvv-input"
                                            placeholder="123"
                                            autoComplete="off"
                                            value={cardCvv}
                                            onChange={handleCardCvvChange}
                                            required
                                        />
                                    </div>
                                </div>

                                <label className="cart-form-label" htmlFor="card-installments">
                                    Cuotas
                                </label>
                                <select
                                    id="card-installments"
                                    className="cart-form-select"
                                    value={installments}
                                    onChange={(e) => setInstallments(e.target.value)}
                                >
                                    <option value="1 pago sin interés">1 pago sin interés de {formatPrice(total)}</option>
                                    <option value="3 cuotas sin interés">3 cuotas sin interés de {formatPrice(total / 3)}</option>
                                    <option value="6 cuotas sin interés">6 cuotas sin interés de {formatPrice(total / 6)}</option>
                                </select>
                            </div>
                        )}

                        {paymentMethod === 'Transferencia bancaria' && (
                            <div className="cart-payment-box">
                                <div className="cart-payment-info">
                                    <p><strong>Alias:</strong> GOGOGO.MARKET.MP</p>
                                    <p><strong>CBU:</strong> 0000003100045678901234</p>
                                    <p><strong>Titular:</strong> Gogogo Market S.R.L.</p>
                                </div>

                                <label className="cart-form-label" htmlFor="transfer-name">
                                    Titular de la cuenta emisora
                                </label>
                                <input
                                    id="transfer-name"
                                    type="text"
                                    className="cart-form-input"
                                    placeholder="Nombre y apellido"
                                    value={transferName}
                                    onChange={(e) => setTransferName(e.target.value)}
                                    required
                                />

                                <label className="cart-form-label" htmlFor="transfer-ref">
                                    N° de comprobante / operación
                                </label>
                                <input
                                    id="transfer-ref"
                                    type="text"
                                    className="cart-form-input"
                                    placeholder="Ej: 000458912"
                                    value={transferRef}
                                    onChange={(e) => setTransferRef(e.target.value)}
                                    required
                                />
                            </div>
                        )}

                        {paymentMethod === 'Efectivo en punto de pago' && (
                            <div className="cart-payment-box">
                                <label className="cart-form-label" htmlFor="cash-provider">
                                    Red de pago
                                </label>
                                <select
                                    id="cash-provider"
                                    className="cart-form-select"
                                    value={cashProvider}
                                    onChange={(e) => setCashProvider(e.target.value)}
                                >
                                    <option value="Rapipago">Rapipago</option>
                                    <option value="Pago Fácil">Pago Fácil</option>
                                </select>

                                <label className="cart-form-label" htmlFor="cash-dni">
                                    DNI del pagador
                                </label>
                                <input
                                    id="cash-dni"
                                    type="text"
                                    inputMode="numeric"
                                    className="cart-form-input"
                                    placeholder="Sin puntos, ej: 45123456"
                                    value={cashDni}
                                    onChange={handleCashDniChange}
                                    required
                                />

                                <p className="cart-payment-hint">
                                    Al confirmar la compra se genera el código de pago para abonar en {cashProvider}.
                                </p>
                            </div>
                        )}

                        <label className="cart-form-label" htmlFor="delivery-method">
                            Forma de entrega
                        </label>
                        <select
                            id="delivery-method"
                            className="cart-form-select"
                            value={deliveryMethod}
                            onChange={(e) => setDeliveryMethod(e.target.value)}
                        >
                            <option value="Envío a domicilio gratis">Envío a domicilio (Gratis)</option>
                            <option value="Retiro por sucursal">Retiro por local</option>
                        </select>

                        <div className="cart-total-row">
                            <span>Total a pagar</span>
                            <span>{formatPrice(total)}</span>
                        </div>

                        <div className="cart-actions">
                            <button
                                type="button"
                                className="cart-btn-secondary"
                                disabled={loading}
                                onClick={() => {
                                    setActionAttempted(false);
                                    setPaymentError(null);
                                    setStep(1);
                                }}
                            >
                                Volver
                            </button>
                            <button type="submit" className="cart-btn-primary" disabled={loading}>
                                {loading ? 'Procesando...' : 'Confirmar compra'}
                            </button>
                        </div>
                    </form>
                )}

                {/* --- PASO 3: LISTO --- */}
                {step === 3 && completedOrder && (
                    <div className="cart-success">
                        <div className="cart-success-icon">ゴ</div>
                        <h3 className="cart-success-title">¡Pedido confirmado!</h3>
                        <p>
                            Orden <strong>#{completedOrder.id}</strong> registrada con éxito.
                        </p>
                        <p>
                            Medio de pago: <strong>{completedOrder.paymentMethod}</strong>
                        </p>
                        <p>
                            Entrega: <strong>{completedOrder.deliveryMethod}</strong>
                        </p>
                        <div className="cart-total-row">
                            <span>Total abonado</span>
                            <span>{formatPrice(completedOrder.total)}</span>
                        </div>
                        <div className="cart-actions">
                            <button type="button" className="cart-btn-primary" onClick={handleCloseModal}>
                                Listo
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default CartModal;