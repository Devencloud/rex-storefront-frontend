
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header.jsx';
import {
    getCart,
    updateCartQuantity,
    removeCartItem,
    AuthRequiredError,
    getOrders,
    getOrder,
    cancelOrder,
    createOrder,
    verifyPayment,
} from '../api.js';
import '../cart.css';

const inr = (paise) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(paise / 100);

export default function Cart() {
    const [cart, setCart] = useState({ items: [], totalPaise: 0 });
    const [selectedProductIds, setSelectedProductIds] = useState(null);
    const [loading, setLoading] = useState(true);
    const [busyProductId, setBusyProductId] = useState(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [checkoutLoading, setCheckoutLoading] = useState(false);
    const [checkoutMessage, setCheckoutMessage] = useState('');
    const [createdOrder, setCreatedOrder] = useState(null);
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [paymentMessage, setPaymentMessage] = useState('');

    const navigate = useNavigate();
    const location = useLocation();

    async function loadCart() {
        setLoading(true);
        setError('');

        try {
            const data = await getCart();
            setCart(data);

            const currentIds = data.items.map((item) => item.productId);

            setSelectedProductIds((previous) =>
                previous === null
                    ? currentIds
                    : previous.filter((id) => currentIds.includes(id))
            );
        } catch (err) {
            if (err instanceof AuthRequiredError) {
                navigate('/login', { state: { from: location.pathname } });
                return;
            }
            setError(err.message || 'Could not load your cart.');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadCart();
    }, []);

    function toggleProduct(productId) {
        setSelectedProductIds((previous) => {
            const current = previous ?? cart.items.map((item) => item.productId);

            return current.includes(productId)
                ? current.filter((id) => id !== productId)
                : [...current, productId];
        });
    }

    function toggleAll() {
        const allIds = cart.items.map((item) => item.productId);

        if (selectedProductIds.length === allIds.length) {
            setSelectedProductIds([]);
        } else {
            setSelectedProductIds(allIds);
        }
    }

    async function changeQuantity(productId, quantity) {
        if (busyProductId !== null) return;

        setBusyProductId(productId);
        setError('');
        setNotice('');

        try {
            await updateCartQuantity(productId, quantity);
            await loadCart();
            setNotice(quantity === 0 ? 'Product removed from your cart.' : 'Cart updated.');
        } catch (err) {
            if (err instanceof AuthRequiredError) {
                navigate('/login', { state: { from: location.pathname } });
                return;
            }
            setError(err.message || 'Could not update your cart.');
        } finally {
            setBusyProductId(null);
        }
    }

    async function removeItem(productId) {
        if (busyProductId !== null) return;

        setBusyProductId(productId);
        setError('');
        setNotice('');

        try {
            await removeCartItem(productId);
            await loadCart();
            setNotice('Product removed from your cart.');
        } catch (err) {
            if (err instanceof AuthRequiredError) {
                navigate('/login', { state: { from: location.pathname } });
                return;
            }
            setError(err.message || 'Could not remove this product.');
        } finally {
            setBusyProductId(null);
        }
    }

    const selectedItems = cart.items.filter((item) =>
        selectedProductIds?.includes(item.productId)
    );

    const selectedTotalPaise = selectedItems.reduce(
        (total, item) => total + item.lineTotalPaise,
        0
    );

    const allSelected =
        cart.items.length > 0 &&
        selectedItems.length === cart.items.length;

    async function handleCheckout() {
        if (checkoutLoading || selectedItems.length === 0) return;

        setCheckoutLoading(true);
        setError('');
        setNotice('');
        setCheckoutMessage('');
        setCreatedOrder(null);

        try {
            const selectedIds = selectedItems.map((item) => item.productId);

            // Look for existing pending orders.
            const ordersData = await getOrders();
            const pendingOrders = (ordersData.orders || []).filter(
                (order) => order.status === 'PENDING_PAYMENT'
            );

            let matchingOrder = null;

            for (const summary of pendingOrders) {
                const details = await getOrder(summary.orderId);

                const existingItems = (details.items || [])
                    .map((item) => ({
                        productId: item.productId,
                        quantity: item.quantity,
                    }))
                    .sort((a, b) => a.productId - b.productId);

                const currentItems = selectedItems
                    .map((item) => ({
                        productId: item.productId,
                        quantity: item.quantity,
                    }))
                    .sort((a, b) => a.productId - b.productId);

                const sameItems =
                    existingItems.length === currentItems.length &&
                    existingItems.every(
                        (item, index) =>
                            item.productId === currentItems[index].productId &&
                            item.quantity === currentItems[index].quantity
                    );

                if (sameItems && details.razorpayOrderId) {
                    matchingOrder = details;
                } else {
                    await cancelOrder(summary.orderId);
                }
            }

            if (matchingOrder) {
                setCreatedOrder({
                    orderId: matchingOrder.orderId,
                    amount: matchingOrder.totalPaise,
                    razorpayOrderId: matchingOrder.razorpayOrderId,
                    expiresAt: matchingOrder.expiresAt,
                });
                setCheckoutMessage('Your existing pending order can be resumed.');
            } else {
                const idempotencyKey = crypto.randomUUID();
                const order = await createOrder(selectedIds, idempotencyKey);

                setCreatedOrder(order);
                setCheckoutMessage('Your order has been created successfully.');
            }
        } catch (err) {
            if (err instanceof AuthRequiredError) {
                navigate('/login', { state: { from: location.pathname } });
                return;
            }

            setError(err.message || 'Could not start checkout. Please try again.');
        } finally {
            setCheckoutLoading(false);
        }
    }
    async function handlePayment() {
        if (!createdOrder || paymentLoading) return;

        if (!window.Razorpay) {
            setError('Razorpay Checkout could not be loaded. Please refresh the page.');
            return;
        }

        const options = {
            key: import.meta.env.VITE_RAZORPAY_KEY_ID,
            amount: createdOrder.amount ?? createdOrder.totalPaise,
            currency: createdOrder.currency || 'INR',
            name: 'REX',
            description: `Order #${createdOrder.orderId}`,
            order_id: createdOrder.razorpayOrderId,

            handler: async function (response) {
                setPaymentLoading(true);
                setError('');
                setPaymentMessage('Verifying your payment...');

                try {
                    await verifyPayment(createdOrder.orderId, response);

                    const updatedOrder = await getOrder(createdOrder.orderId);

                    if (updatedOrder.status !== 'CONFIRMED') {
                        setPaymentMessage(
                            'Payment received. Your order confirmation is still being processed. Please check your orders shortly.'
                        );
                        return;
                    }

                    setPaymentMessage('Payment successful! Your order is confirmed.');
                    setCreatedOrder(null);
                    await loadCart();
                } catch (err) {
                    setError(
                        err.message ||
                        'We could not verify your payment yet. Please check your order status before trying again.'
                    );
                    setPaymentMessage('');
                } finally {
                    setPaymentLoading(false);
                }
            },

            modal: {
                ondismiss: function () {
                    setPaymentMessage('Payment window closed. Your pending order is still available.');
                },
            },

            theme: {
                color: '#c5a77b',
            },
        };

        setPaymentMessage('');

        const razorpay = new window.Razorpay(options);

        razorpay.on('payment.failed', function (response) {
            setPaymentMessage(
                response.error?.description || 'Payment failed. You can retry using the same pending order.'
            );
        });

        razorpay.open();
    }


    return (
        <>
            <Header />

            <main className="cart-page">
                <div className="cart-container">
                    <div className="cart-heading">
                        <div>
                            <p className="cart-eyebrow">YOUR SELECTION</p>
                            <h1>Your Cart</h1>
                            <p className="cart-subtitle">
                                Review your selected REX products.
                            </p>
                        </div>

                        <Link to="/" className="cart-continue">
                            Continue shopping
                        </Link>
                    </div>

                    {error && <div className="cart-alert cart-alert-error">{error}</div>}
                    {notice && <div className="cart-alert cart-alert-success">{notice}</div>}

                    {loading ? (
                        <div className="cart-message">Loading your cart…</div>
                    ) : cart.items.length === 0 ? (
                        <div className="cart-empty">
                            <div className="cart-empty-icon">◇</div>
                            <h2>Your cart is empty</h2>
                            <p>Looks like you haven't added anything yet.</p>
                            <Link to="/" className="cart-shop-button">
                                Explore the collection
                            </Link>
                        </div>
                    ) : (
                        <div className="cart-layout">
                            <section className="cart-items">
                                <div className="cart-items-heading">
                                    <h2>Shopping Cart</h2>

                                    <label className="cart-select-all">
                                        <input
                                            type="checkbox"
                                            checked={allSelected}
                                            onChange={toggleAll}
                                        />
                                        <span>Select all</span>
                                    </label>
                                </div>

                                {cart.items.map((item) => {
                                    const busy = busyProductId === item.productId;
                                    const selected = selectedProductIds?.includes(item.productId);

                                    return (
                                        <article className="cart-item" key={item.productId}>
                                            <div className="cart-item-image">
                                                <img src={item.imageUrl} alt={item.name} />
                                            </div>

                                            <div className="cart-item-info">
                                                <div className="cart-item-title-row">
                                                    <input
                                                        type="checkbox"
                                                        className="cart-select-checkbox"
                                                        checked={Boolean(selected)}
                                                        onChange={() => toggleProduct(item.productId)}
                                                        aria-label={`Select ${item.name} for checkout`}
                                                    />
                                                    <h3>{item.name}</h3>
                                                </div>

                                                <p className="cart-unit-price">{inr(item.unitPricePaise)}</p>

                                                {!item.available && (
                                                    <p className="cart-unavailable">
                                                        Currently unavailable
                                                    </p>
                                                )}

                                                <div className="cart-item-controls">
                                                    <div className="quantity-control">
                                                        <button
                                                            type="button"
                                                            disabled={busy}
                                                            onClick={() =>
                                                                changeQuantity(item.productId, item.quantity - 1)
                                                            }
                                                            aria-label={`Decrease ${item.name} quantity`}
                                                        >
                                                            −
                                                        </button>

                                                        <span>{item.quantity}</span>

                                                        <button
                                                            type="button"
                                                            disabled={busy || !item.available}
                                                            onClick={() =>
                                                                changeQuantity(item.productId, item.quantity + 1)
                                                            }
                                                            aria-label={`Increase ${item.name} quantity`}
                                                        >
                                                            +
                                                        </button>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        className="cart-remove"
                                                        disabled={busy}
                                                        onClick={() => removeItem(item.productId)}
                                                    >
                                                        Remove
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="cart-item-total">
                                                {inr(item.lineTotalPaise)}
                                            </div>
                                        </article>
                                    );
                                })}
                            </section>

                            <aside className="cart-summary">
                                <h2>Order Summary</h2>

                                <div className="cart-summary-row">
                                    <span>Selected products</span>
                                    <strong>{selectedItems.length} / {cart.items.length}</strong>
                                </div>

                                <div className="cart-summary-row">
                                    <span>Selected subtotal</span>
                                    <strong>{inr(selectedTotalPaise)}</strong>
                                </div>

                                <div className="cart-summary-row cart-shipping">
                                    <span>Shipping</span>
                                    <span>Calculated at checkout</span>
                                </div>

                                <div className="cart-summary-total">
                                    <span>Total</span>
                                    <strong>{inr(selectedTotalPaise)}</strong>
                                </div>

                                <button
                                    type="button"
                                    className="cart-checkout-button"
                                    disabled={selectedItems.length === 0 || checkoutLoading}
                                    onClick={handleCheckout}
                                >
                                    {checkoutLoading ? 'PREPARING ORDER…' : 'PROCEED TO CHECKOUT'}
                                </button>
                                {createdOrder && (
                                    <div className="cart-order-created">
                                        <strong>Order #{createdOrder.orderId}</strong>
                                        <p>{checkoutMessage}</p>
                                        <p>Amount: {inr(createdOrder.amount ?? createdOrder.totalPaise)}</p>

                                        <button
                                            type="button"
                                            className="cart-checkout-button"
                                            disabled={paymentLoading}
                                            onClick={handlePayment}
                                        >
                                            {paymentLoading ? 'VERIFYING PAYMENT…' : 'PAY NOW'}
                                        </button>
                                    </div>
                                )}

                                {paymentMessage && (
                                    <div className="cart-alert cart-alert-success">
                                        {paymentMessage}
                                    </div>
                                )}

                                <p className="cart-summary-note">
                                    Only selected products will be included in your order.
                                </p>
                            </aside>
                        </div>
                    )}
                </div>
            </main>
        </>
    );
}
