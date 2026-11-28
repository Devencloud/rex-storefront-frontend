
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { getOrders, AuthRequiredError } from '../api.js';
import '../orders.css';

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

export default function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const navigate = useNavigate();
    const location = useLocation();

    useEffect(() => {
        async function loadOrders() {
            try {
                const data = await getOrders();

                const sortedOrders = [...(data.orders || [])].sort(
                    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
                );

                setOrders(sortedOrders);
            } catch (err) {
                if (err instanceof AuthRequiredError) {
                    navigate('/login', {
                        state: { from: location.pathname },
                    });
                    return;
                }

                setError(err.message || 'Could not load your orders.');
            } finally {
                setLoading(false);
            }
        }

        loadOrders();
    }, [navigate, location.pathname]);

    return (
        <>
            <Header />

            <main className="orders-page">
                <div className="orders-container">
                    <div className="orders-heading">
                        <div>
                            <p className="orders-eyebrow">YOUR REX ACCOUNT</p>
                            <h1>My Orders</h1>
                            <p className="orders-subtitle">
                                View and manage your purchases.
                            </p>
                        </div>

                        <Link to="/" className="orders-continue">
                            Continue shopping
                        </Link>
                    </div>

                    {loading ? (
                        <div className="orders-message">
                            Loading your orders…
                        </div>
                    ) : error ? (
                        <div className="orders-message orders-error">
                            {error}
                        </div>
                    ) : orders.length === 0 ? (
                        <div className="orders-empty">
                            <div className="orders-empty-icon">◇</div>
                            <h2>No orders yet</h2>
                            <p>
                                Your purchases will appear here once you place an order.
                            </p>
                            <Link to="/" className="orders-shop-button">
                                Explore the collection
                            </Link>
                        </div>
                    ) : (
                        <section className="orders-list">
                            <div className="orders-list-heading">
                                <h2>Order History</h2>
                                <span>{orders.length} orders</span>
                            </div>

                            {orders.map((order) => (
                                <Link
                                    to={`/orders/${order.orderId}`}
                                    className="order-card order-card-link"
                                    key={order.orderId}
                                >
                                    <div className="order-card-top">
                                        <div>
                                            <p className="order-label">ORDER ID</p>
                                            <h3>#{order.orderId}</h3>
                                        </div>

                                        <span
                                            className={`order-status status-${order.status?.toLowerCase()}`}
                                        >
                                            {statusLabel(order.status)}
                                        </span>
                                    </div>

                                    <div className="order-card-bottom">
                                        <div>
                                            <p className="order-label">ORDER DATE</p>
                                            <strong>{formatDate(order.createdAt)}</strong>
                                        </div>

                                        <div>
                                            <p className="order-label">TOTAL AMOUNT</p>
                                            <strong>{inr(order.totalPaise)}</strong>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </section>
                    )}
                </div>
            </main>
        </>
    );
}
