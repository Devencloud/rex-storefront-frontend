
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { getOrder, AuthRequiredError } from '../api.js';
import '../order-details.css';

const inr = (paise) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(paise / 100);

const formatDate = (date) => {
    if (!date) return 'Date unavailable';

    return new Date(date).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const statusLabel = (status) =>
    status?.replaceAll('_', ' ') || 'UNKNOWN';

export default function OrderDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        async function loadOrder() {
            try {
                const data = await getOrder(id);
                setOrder(data);
            } catch (err) {
                if (err instanceof AuthRequiredError) {
                    navigate('/login', {
                        state: { from: location.pathname },
                    });
                    return;
                }

                setError(err.message || 'Could not load order details.');
            } finally {
                setLoading(false);
            }
        }

        loadOrder();
    }, [id, navigate, location.pathname]);

    return (
        <>
            <Header />

            <main className="order-details-page">
                <div className="order-details-container">

                    <Link to="/orders" className="order-back-link">
                        ← Back to My Orders
                    </Link>

                    {loading ? (
                        <div className="order-details-message">
                            Loading order details…
                        </div>
                    ) : error ? (
                        <div className="order-details-message order-details-error">
                            {error}
                        </div>
                    ) : !order ? (
                        <div className="order-details-message">
                            Order not found.
                        </div>
                    ) : (
                        <>
                            <div className="order-details-heading">
                                <div>
                                    <p className="order-details-eyebrow">
                                        YOUR PURCHASE
                                    </p>
                                    <h1>Order #{order.orderId}</h1>
                                    <p className="order-details-date">
                                        Placed on {formatDate(order.createdAt)}
                                    </p>
                                </div>

                                <span className={`order-status status-${order.status?.toLowerCase()}`}>
                                    {statusLabel(order.status)}
                                </span>
                            </div>

                            <section className="order-products-section">
                                <h2>Items in this order</h2>

                                {order.items?.map((item) => (
                                    <article
                                        className="order-product"
                                        key={item.productId}
                                    >
                                        <div className="order-product-info">
                                            <h3>{item.name}</h3>
                                            <p>Quantity: {item.quantity}</p>
                                            <p>Unit price: {inr(item.unitPricePaise)}</p>
                                        </div>

                                        <strong>
                                            {inr(item.unitPricePaise * item.quantity)}
                                        </strong>
                                    </article>
                                ))}
                            </section>

                            <section className="order-payment-summary">
                                <h2>Order Summary</h2>

                                <div className="order-payment-row">
                                    <span>Order ID</span>
                                    <strong>#{order.orderId}</strong>
                                </div>

                                <div className="order-payment-row">
                                    <span>Order status</span>
                                    <strong>{statusLabel(order.status)}</strong>
                                </div>

                                <div className="order-payment-total">
                                    <span>Total amount</span>
                                    <strong>{inr(order.totalPaise)}</strong>
                                </div>
                            </section>
                        </>
                    )}
                </div>
            </main>
        </>
    );
}
