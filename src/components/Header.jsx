
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { logout } from '../api.js';
import {
  clearTokens,
  getRefreshToken,
  getUser,
  isLoggedIn,
} from '../auth.js';

export default function Header() {
  const [loggedIn, setLoggedIn] = useState(isLoggedIn());
  const [signingOut, setSigningOut] = useState(false);
  const user = getUser();

  const handleSignOut = async () => {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await logout(getRefreshToken());
    } finally {
      clearTokens();
      setLoggedIn(false);
      setSigningOut(false);
    }
  };

  return (
    <header className="top">
      <div className="wrap">
        <Link to="/" className="logo">
          REX
        </Link>

        <div className="top-actions">
          {loggedIn ? (
            <>
              {user?.email && (
                <span className="top-user">{user.email}</span>
              )}
              {user?.role === 'ADMIN' && (
                <Link to="/admin/products" className="top-cart-link">
                  Admin
                </Link>
              )}

              <Link to="/orders" className="top-cart-link">
                My Orders
              </Link>

              <Link to="/cart" className="top-cart-link">
                Cart
              </Link>

              <button
                type="button"
                className="top-btn top-btn-grey"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
            </>
          ) : (
            <Link to="/login" className="top-btn top-btn-gold">
              Sign in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
