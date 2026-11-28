
import { useEffect, useState } from 'react';
import {
    getAdminOrders,
    getAdminOrderDetails,
    updateAdminOrderStatus,
} from '../api.js';
import '../admin-orders.css';


const inr = (paise) =>
    new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
    }).format(paise / 100);

const formatDate = (date) =>
    new Date(date).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
    });

const statusClass = (status) =>
    `admin-order-status admin-status-${status.toLowerCase()}`;

export default function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [actionMessage, setActionMessage] = useState('');

    useEffect(() => {
        let active = true;

        getAdminOrders()
            .then((data) => {
                if (active) setOrders(data.orders || []);
            })
            .catch((err) => {
                if (active) setError(err.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);
    const handleViewOrder = async (orderId) => {
        setDetailsLoading(true);
        setSelectedOrder(null);
        setActionMessage('');

        try {
            const data = await getAdminOrderDetails(orderId);
            setSelectedOrder(data);
        } catch (err) {
            setActionMessage(err.message);
        } finally {
            setDetailsLoading(false);
        }
    };

    const handleStatusUpdate = async (status) => {
        if (!selectedOrder || actionLoading) return;

        setActionLoading(true);
        setActionMessage('');

        try {
            const result = await updateAdminOrderStatus(
                selectedOrder.orderId,
                status
            );

            setSelectedOrder((current) => ({
                ...current,
                status: result.status,
            }));

            setOrders((current) =>
                current.map((order) =>
                    order.orderId === result.orderId
                        ? { ...order, status: result.status }
                        : order
                )
            );

            setActionMessage('Order status updated successfully.');
        } catch (err) {
            setActionMessage(err.message);
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <main className="admin-orders-page">
            <div className="admin-orders-heading">
                <div>
                    <p className="admin-orders-eyebrow">REX ADMINISTRATION</p>
                    <h1>Orders</h1>
                    <p>Monitor customer orders and manage fulfilment.</p>
                </div>
                <span className="admin-orders-count">
                    {loading ? 'Loading...' : `${orders.length} orders`}
                </span>
            </div>

            {loading && (
                <p className="admin-message">Loading orders...</p>
            )}

            {error && (
                <p className="admin-message admin-error" role="alert">
                    {error}
                </p>
            )}

            {!loading && !error && orders.length === 0 && (
                <div className="admin-orders-empty">
                    <h2>No orders yet</h2>
                    <p>Customer orders will appear here.</p>
                </div>
            )}

            {!loading && !error && orders.length > 0 && (
                <section className="admin-orders-list">
                    {orders.map((order) => (
                        <article className="admin-order-card" key={order.orderId}>
                            <div className="admin-order-main">
                                <div className="admin-order-identity">
                                    <span>ORDER</span>
                                    <strong>#{order.orderId}</strong>
                                </div>

                                <div className="admin-order-customer">
                                    <span>Customer</span>
                                    <strong>{order.userEmail}</strong>
                                </div>

                                <div className="admin-order-date">
                                    <span>Order Date</span>
                                    <strong>{formatDate(order.createdAt)}</strong>
                                </div>

                                <div className="admin-order-total">
                                    <span>Total Amount</span>
                                    <strong>{inr(order.totalPaise)}</strong>
                                </div>

                                <span className={statusClass(order.status)}>
                                    {order.status.replaceAll('_', ' ')}
                                </span>
                                <button
                                    className="admin-order-view-button"
                                    onClick={() => handleViewOrder(order.orderId)}
                                >
                                    View Details
                                </button>
                            </div>
                        </article>
                    ))}
                </section>
            )}

            {detailsLoading && (
                <p className="admin-message">Loading order details...</p>
            )}

            {actionMessage && (
                <p className="admin-message" role="status">
                    {actionMessage}
                </p>
            )}

            {selectedOrder && (
                <section className="admin-order-details">
                    <div className="admin-order-details-heading">
                        <div>
                            <p className="admin-orders-eyebrow">ORDER DETAILS</p>
                            <h2>Order #{selectedOrder.orderId}</h2>
                        </div>

                        <button
                            className="admin-order-close-button"
                            onClick={() => {
                                setSelectedOrder(null);
                                setActionMessage('');
                            }}
                        >
                            Close
                        </button>
                    </div>

                    <div className="admin-order-details-summary">
                        <div>
                            <span>Order Status</span>
                            <strong className={statusClass(selectedOrder.status)}>
                                {selectedOrder.status.replaceAll('_', ' ')}
                            </strong>
                        </div>

                        <div>
                            <span>Order Date</span>
                            <strong>{formatDate(selectedOrder.createdAt)}</strong>
                        </div>

                        <div>
                            <span>Total Amount</span>
                            <strong>{inr(selectedOrder.totalPaise)}</strong>
                        </div>
                    </div>

                    <div className="admin-order-items">
                        <h3>Purchased Products</h3>

                        {selectedOrder.items.map((item) => (
                            <div
                                className="admin-order-item"
                                key={item.productId}
                            >
                                <div>
                                    <strong>{item.name}</strong>
                                    <span>Quantity: {item.quantity}</span>
                                </div>

                                <strong>
                                    {inr(item.unitPricePaise)} each
                                </strong>
                            </div>
                        ))}
                    </div>
                    <div className="admin-order-fulfilment">
                        <h3>Fulfilment Management</h3>

                        {selectedOrder.status === 'CONFIRMED' && (
                            <button
                                disabled={actionLoading}
                                onClick={() => handleStatusUpdate('PROCESSING')}
                            >
                                {actionLoading ? 'Updating...' : 'Start Processing'}
                            </button>
                        )}

                        {selectedOrder.status === 'PROCESSING' && (
                            <button
                                disabled={actionLoading}
                                onClick={() => handleStatusUpdate('SHIPPED')}
                            >
                                {actionLoading ? 'Updating...' : 'Mark as Shipped'}
                            </button>
                        )}

                        {selectedOrder.status === 'SHIPPED' && (
                            <button
                                disabled={actionLoading}
                                onClick={() => handleStatusUpdate('DELIVERED')}
                            >
                                {actionLoading ? 'Updating...' : 'Mark as Delivered'}
                            </button>
                        )}

                        {['DELIVERED', 'CANCELLED', 'EXPIRED', 'PENDING_PAYMENT'].includes(
                            selectedOrder.status
                        ) && (
                                <p className="admin-fulfilment-note">
                                    No fulfilment action is available for this order.
                                </p>
                            )}
                    </div>
                </section>
            )}
        </main>
    );
}
