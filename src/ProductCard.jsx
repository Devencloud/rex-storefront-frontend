
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { addToCart, AuthRequiredError } from './api.js';
import { isLoggedIn } from './auth.js';

const inr = (paise) => {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
  }).format(rupees);
};

export default function ProductCard({ p, i }) {
  const [broken, setBroken] = useState(false);
  const [cartState, setCartState] = useState('idle');
  const [feedback, setFeedback] = useState('');
  const timerRef = useRef(null);

  const navigate = useNavigate();
  const location = useLocation();
  const out = !p.available;

  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  const goToLogin = () =>
    navigate('/login', { state: { from: location.pathname } });

  const handleAdd = async () => {
    if (cartState === 'adding' || cartState === 'added') return;

    if (!isLoggedIn()) {
      goToLogin();
      return;
    }

    clearTimeout(timerRef.current);
    setCartState('adding');
    setFeedback('');

    try {
      await addToCart(p.id, 1);

      setCartState('added');
      setFeedback('Added to cart successfully.');

      timerRef.current = setTimeout(() => {
        setCartState('idle');
        setFeedback('');
      }, 1800);

    } catch (err) {
      if (err instanceof AuthRequiredError) {
        goToLogin();
        return;
      }

      setCartState('error');
      setFeedback(err.message || 'Could not add this product.');

      timerRef.current = setTimeout(() => {
        setCartState('idle');
        setFeedback('');
      }, 3500);
    }
  };

  const label = out
    ? 'Out of stock'
    : cartState === 'adding'
      ? 'Adding…'
      : cartState === 'added'
        ? 'Added'
        : cartState === 'error'
          ? 'Try again'
          : 'Add to Cart';

  return (
    <article className={`card${out ? ' out' : ''}`} style={{ '--i': i }}>
      <div className="media">
        {p.imageUrl && !broken ? (
          <img
            src={p.imageUrl}
            alt={p.name}
            loading="lazy"
            onError={() => setBroken(true)}
          />
        ) : (
          <div className="fallback" aria-hidden="true">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
              <path d="M12 3 3 7.5v9L12 21l9-4.5v-9L12 3Zm0 9 9-4.5M12 12 3 7.5M12 12v9" />
            </svg>
          </div>
        )}
      </div>

      <div className="body">
        <div className="name-price-row">
          <h3 className="name">{p.name}</h3>
          <span className="price">{inr(p.pricePaise)}</span>
        </div>

        <div className="card-actions">
          <button
            className="cart-button"
            type="button"
            disabled={out || cartState === 'adding' || cartState === 'added'}
            onClick={handleAdd}
            aria-label={out ? `${p.name} is out of stock` : `Add ${p.name} to cart`}
          >
            <svg className="cart-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M3 4h2l2.1 11.1a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 8H6" />
              <circle cx="10" cy="20" r="1.2" />
              <circle cx="18" cy="20" r="1.2" />
            </svg>
            <span>{label}</span>
          </button>

          <button
            className="details-button"
            type="button"
            onClick={() => navigate(`/products/${p.id}`)}
            aria-label={`View details for ${p.name}`}
          >
            Details
          </button>
        </div>

        {feedback && (
          <p
            className={`product-cart-feedback ${cartState === 'error' ? 'feedback-error' : 'feedback-success'
              }`}
            role="status"
          >
            {feedback}
          </p>
        )}
      </div>
    </article>
  );
}
