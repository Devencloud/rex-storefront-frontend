
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Header from '../components/Header.jsx';
import { getProducts, addToCart, AuthRequiredError } from '../api.js';
import { isLoggedIn } from '../auth.js';
import '../product-details.css';

const inr = (paise) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cartState, setCartState] = useState('idle');
  const [cartMessage, setCartMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadProduct() {
      setLoading(true);
      setError('');

      try {
        const products = await getProducts(controller.signal);
        const found = products.find((item) => String(item.id) === id);

        if (!found) {
          setError('This product could not be found.');
        } else {
          setProduct(found);
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError('Could not load this product. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => controller.abort();
  }, [id]);

  const handleAddToCart = async () => {
    if (cartState === 'adding' || cartState === 'added') return;

    if (!isLoggedIn()) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }

    setCartState('adding');
    setCartMessage('');

    try {
      await addToCart(product.id, 1);
      setCartState('added');
      setCartMessage('Product added to your cart.');
    } catch (err) {
      if (err instanceof AuthRequiredError) {
        navigate('/login', { state: { from: location.pathname } });
        return;
      }

      setCartState('error');
      setCartMessage(err.message || 'Could not add this product.');
    }

    if (cartState !== 'adding') {
      // The next click is allowed after the current request finishes.
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <main className="product-details-page">
          <div className="product-details-message">Loading product…</div>
        </main>
      </>
    );
  }

  if (error || !product) {
    return (
      <>
        <Header />
        <main className="product-details-page">
          <div className="product-details-message">
            <h2>Product unavailable</h2>
            <p>{error || 'This product could not be found.'}</p>
            <Link to="/" className="product-back-link">Back to collection</Link>
          </div>
        </main>
      </>
    );
  }

  const unavailable = !product.available;

  return (
    <>
      <Header />

      <main className="product-details-page">
        <div className="product-details-container">
          <Link to="/" className="product-back-link">
            ← Back to collection
          </Link>

          <section className="product-details-layout">
            <div className="product-details-image">
              <img src={product.imageUrl} alt={product.name} />
            </div>

            <div className="product-details-info">
              <p className="product-details-eyebrow">REX COLLECTION</p>

              <h1>{product.name}</h1>

              <p className="product-details-price">
                {inr(product.pricePaise)}
              </p>

              <div className={`product-availability ${unavailable ? 'unavailable' : ''}`}>
                <span className="availability-dot" />
                {unavailable ? 'Currently unavailable' : 'Available'}
              </div>

              <div className="product-details-divider" />

              <h2>About this product</h2>
              <p className="product-description">
                {product.description || 'Discover this product from the REX collection.'}
              </p>

              <button
                type="button"
                className="product-details-add-button"
                disabled={unavailable || cartState === 'adding' || cartState === 'added'}
                onClick={handleAddToCart}
              >
                {unavailable
                  ? 'OUT OF STOCK'
                  : cartState === 'adding'
                    ? 'ADDING…'
                    : cartState === 'added'
                      ? 'ADDED TO CART'
                      : 'ADD TO CART'}
              </button>

              {cartMessage && (
                <p
                  className={`product-details-feedback ${
                    cartState === 'error' ? 'feedback-error' : 'feedback-success'
                  }`}
                  role="status"
                >
                  {cartMessage}
                </p>
              )}

              <Link to="/cart" className="product-view-cart">
                View cart →
              </Link>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
