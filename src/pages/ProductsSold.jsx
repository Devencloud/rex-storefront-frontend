
import { useEffect, useState } from 'react';
import { getAdminSales, getAdminProducts } from '../api.js';
import '../admin-sales.css';

const inr = (paise) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);

export default function ProductsSold() {
  const [sales, setSales] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    Promise.all([getAdminSales(), getAdminProducts()])
      .then(([salesData, productData]) => {
        if (!active) return;

        setSales(salesData);

        const salesByProduct = new Map(
          salesData.products.map((item) => [item.productId, item])
        );

        const productSales = productData.map((product) => {
          const sold = salesByProduct.get(product.id);

          return {
            ...product,
            quantitySold: sold ? sold.quantitySold : 0,
          };
        });

        setProducts(productSales);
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

  const totalUnitsSold = products.reduce(
    (total, product) => total + product.quantitySold,
    0
  );

  return (
    <main className="admin-sales-page">
      <div className="admin-sales-heading">
        <div>
          <p className="admin-sales-eyebrow">REX ADMINISTRATION</p>
          <h1>Products Sold</h1>
          <p>Track product sales and total revenue.</p>
        </div>
      </div>

      {loading && (
        <p className="admin-message">Loading sales data...</p>
      )}

      {error && (
        <p className="admin-message admin-error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && sales && (
        <>
          <section className="admin-revenue-card">
            <div>
              <p className="admin-revenue-label">TOTAL REVENUE</p>
              <h2>{inr(sales.totalRevenuePaise)}</h2>
              <p className="admin-revenue-caption">
                Revenue from successfully paid orders
              </p>
            </div>

            <div className="admin-revenue-icon">₹</div>
          </section>

          <section className="admin-sales-section">
            <div className="admin-sales-section-heading">
              <div>
                <h2>Product Performance</h2>
                <p>Quantity sold across all products</p>
              </div>

              <span>{totalUnitsSold} units sold</span>
            </div>

            <div className="admin-sales-list">
              {products.map((product) => (
                <article
                  className="admin-sales-product"
                  key={product.id}
                >
                  <div className="admin-sales-product-image">
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                    />
                  </div>

                  <div className="admin-sales-product-info">
                    <h3>{product.name}</h3>
                    <p>Product ID: #{product.id}</p>
                  </div>

                  <div className="admin-sales-quantity">
                    <span>Quantity Sold</span>
                    <strong>{product.quantitySold}</strong>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
