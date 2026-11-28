
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { getAdminProducts, updateAdminProduct } from '../api.js';
import { getUser } from '../auth.js';
import '../admin.css';

const inr = (paise) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);

export default function AdminProducts() {
  const user = getUser();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingProductId, setEditingProductId] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const handleEdit = (product) => {
    setEditingProductId(product.id);
    setEditPrice(String(product.pricePaise / 100));
    setEditStock(String(product.stock));
    setActionMessage('');
  };
  const handleSave = async (product) => {
    const newPrice = Number(editPrice);
    const newStock = Number(editStock);

    if (!Number.isFinite(newPrice) || newPrice <= 0) {
      setActionMessage('Please enter a valid price.');
      return;
    }

    if (!Number.isInteger(newStock) || newStock < 0) {
      setActionMessage('Stock must be a whole number of 0 or more.');
      return;
    }

    setSaving(true);
    setActionMessage('');

    try {
      await updateAdminProduct(product.id, {
        pricePaise: Math.round(newPrice * 100),
      });

      await updateAdminProduct(product.id, {
        stock: newStock,
      });

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id
            ? {
              ...item,
              pricePaise: Math.round(newPrice * 100),
              stock: newStock,
            }
            : item
        )
      );

      setEditingProductId(null);
      setActionMessage(`${product.name} updated successfully.`);
    } catch (err) {
      setActionMessage(err.message);
    } finally {
      setSaving(false);
    }
  };
  const handleCancel = () => {
    setEditingProductId(null);
    setEditPrice('');
    setEditStock('');
    setActionMessage('');
  };

  useEffect(() => {
    let active = true;

    getAdminProducts()
      .then((data) => {
        if (active) setProducts(data);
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

  if (!user || user.role !== 'ADMIN') {
    return <Navigate to="/" replace />;
  }

  return (
    <>


      <main className="admin-page">
        <div className="admin-heading">
          <div>
            <p className="admin-eyebrow">REX ADMINISTRATION</p>
            <h1>Product Management</h1>
            <p className="admin-subtitle">
              View product prices and available stock.
            </p>
          </div>

          <Link to="/" className="admin-back-link">
            Back to store
          </Link>
        </div>

        <section className="admin-section">
          <div className="admin-section-heading">
            <h2>All Products</h2>
            <span>
              {loading ? 'Loading…' : `${products.length} products`}
            </span>
          </div>
          {actionMessage && (
            <p className="admin-message" role="status">
              {actionMessage}
            </p>
          )}

          {loading && (
            <p className="admin-message">Loading products…</p>
          )}

          {error && (
            <p className="admin-message admin-error" role="alert">
              {error}
            </p>
          )}

          {!loading && !error && (
            <div className="admin-product-list">
              {products.map((product) => (
                <article className="admin-product" key={product.id}>
                  <div className="admin-product-image">
                    <img src={product.imageUrl} alt={product.name} />
                  </div>

                  <div className="admin-product-info">
                    <h3>{product.name}</h3>
                    <p>Product ID: #{product.id}</p>
                  </div>

                  {editingProductId === product.id ? (
                    <>
                      <div className="admin-product-value">
                        <label>Price (₹)</label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                        />
                      </div>

                      <div className="admin-product-value">
                        <label>Stock</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={editStock}
                          onChange={(e) => setEditStock(e.target.value)}
                        />
                      </div>

                      <div className="admin-product-actions">
                        <button
                          onClick={() => handleSave(product)}
                          disabled={saving}
                        >
                          {saving ? 'Saving...' : 'Save'}
                        </button>

                        <button
                          onClick={handleCancel}
                          disabled={saving}
                        >
                          Cancel
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="admin-product-value">
                        <span>Price</span>
                        <strong>{inr(product.pricePaise)}</strong>
                      </div>

                      <div className="admin-product-value">
                        <span>Stock</span>
                        <strong>{product.stock} units</strong>
                      </div>

                      <div className="admin-product-actions">
                        <button onClick={() => handleEdit(product)}>
                          Edit
                        </button>
                      </div>
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
