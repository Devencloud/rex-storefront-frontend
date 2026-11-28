import mock from './mock.js';
import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from './auth.js';

const BASE = import.meta.env.VITE_API_BASE_URL || '';

export class AuthRequiredError extends Error {
  constructor() {
    super('Sign in to continue.');
    this.name = 'AuthRequiredError';
  }
}

export async function getProducts(signal) {
  if (import.meta.env.VITE_USE_MOCK === 'true') {
    await new Promise((r) => setTimeout(r, 700));
    return mock;
  }
  const res = await fetch(`${BASE}/api/products`, { signal });
  if (!res.ok) throw new Error(`Server responded ${res.status}`);
  return res.json(); // [{ id, name, description, pricePaise, imageUrl, available }]
}

export async function register(email, password) {
  let res;
  try {
    res = await fetch(`${BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new Error("Couldn't reach the server. Try again.");
  }

  if (res.ok) return;
  if (res.status === 409) throw new Error('That email is already registered.');
  if (res.status === 400) throw new Error('Enter a valid email and a password of 8 to 72 characters.');
  throw new Error('Something went wrong. Try again.');
}

export async function login(email, password) {
  let res;
  try {
    res = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
  } catch {
    throw new Error("Couldn't reach the server. Try again.");
  }

  if (res.ok) return res.json(); // { accessToken, refreshToken, tokenType }
  if (res.status === 401) throw new Error('Email or password is incorrect.');
  if (res.status === 400) throw new Error('Enter your email and password.');
  throw new Error('Something went wrong. Try again.');
}

// Best effort: even if the server can't be reached, the caller still clears local tokens
export async function logout(refreshToken) {
  try {
    await fetch(`${BASE}/api/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    // ignore
  }
}

/* ---------- Authenticated requests with automatic token refresh ---------- */

let refreshing = null; // shared so simultaneous 401s trigger only one refresh call

async function refreshAccessToken() {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = getRefreshToken();
      if (!refreshToken) throw new AuthRequiredError();

      let res;
      try {
        res = await fetch(`${BASE}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
      } catch {
        throw new Error("Couldn't reach the server. Try again.");
      }

      if (res.status === 401) {
        clearTokens();
        throw new AuthRequiredError();
      }
      if (!res.ok) throw new Error('Something went wrong. Try again.');

      const data = await res.json();
      saveTokens(data);
      return data.accessToken;
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

// Use this for every protected endpoint. Pass the path, e.g. '/api/cart'.
export async function authFetch(path, options = {}) {
  if (!getRefreshToken()) throw new AuthRequiredError();

  const send = (token) =>
    fetch(`${BASE}${path}`, {
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${token}` },
    });

  let res;
  try {
    const token = getAccessToken();
    res = token ? await send(token) : null;

    if (!res || res.status === 401) {
      const fresh = await refreshAccessToken();
      res = await send(fresh);
    }
  } catch (err) {
    if (err instanceof AuthRequiredError) throw err;
    if (err instanceof Error && err.message !== 'Failed to fetch') throw err;
    throw new Error("Couldn't reach the server. Try again.");
  }

  if (res.status === 401) {
    clearTokens();
    throw new AuthRequiredError();
  }
  return res;
}


export async function addToCart(productId, quantity = 1) {
  const res = await authFetch('/api/cart/items', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ productId, quantity }),
  });

  if (res.ok) return;

  const fallback =
    res.status === 404
      ? 'This product is no longer available.'
      : res.status === 409
        ? 'Requested quantity exceeds available stock.'
        : 'Something went wrong. Try again.';

  throw new Error(await getErrorMessage(res, fallback));
}



async function getErrorMessage(res, fallback) {
  try {
    const data = await res.json();
    return data.detail || data.message || data.error || fallback;
  } catch {
    return fallback;
  }
}

export async function getCart() {
  const res = await authFetch('/api/cart');

  if (!res.ok) {
    throw new Error(await getErrorMessage(res, 'Could not load your cart.'));
  }

  return res.json();
}

export async function updateCartQuantity(productId, quantity) {
  const res = await authFetch(`/api/cart/items/${productId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantity }),
  });

  if (!res.ok) {
    throw new Error(await getErrorMessage(res, 'Could not update the quantity.'));
  }
}

export async function removeCartItem(productId) {
  const res = await authFetch(`/api/cart/items/${productId}`, {
    method: 'DELETE',
  });

  if (!res.ok) {
    throw new Error(await getErrorMessage(res, 'Could not remove this product.'));
  }
}


export async function createOrder(selectedProductIds, idempotencyKey) {
  const res = await authFetch('/api/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({ selectedProductIds }),
  });

  if (!res.ok) {
    const fallback =
      res.status === 409
        ? 'Some selected products do not have sufficient stock.'
        : res.status === 503
          ? 'Payment service is temporarily unavailable. Please retry.'
          : 'Could not create your order. Please try again.';

    throw new Error(await getErrorMessage(res, fallback));
  }

  return res.json();
}


/* ---------- Customer Orders ---------- */

export async function getOrders() {
  const res = await authFetch('/api/orders');

  if (!res.ok) {
    throw new Error(
      await getErrorMessage(res, 'Could not load your orders.')
    );
  }

  return res.json();
}

export async function getOrder(orderId) {
  const res = await authFetch(`/api/orders/${orderId}`);

  if (!res.ok) {
    throw new Error(
      await getErrorMessage(res, 'Could not load order details.')
    );
  }

  return res.json();
}

export async function cancelOrder(orderId) {
  const res = await authFetch(`/api/orders/${orderId}/cancel`, {
    method: 'POST',
  });

  if (!res.ok) {
    throw new Error(
      await getErrorMessage(res, 'Could not cancel this order.')
    );
  }

  return res.json();
}

export async function verifyPayment(orderId, paymentDetails) {
  const res = await authFetch(`/api/orders/${orderId}/verify-payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      razorpayOrderId: paymentDetails.razorpay_order_id,
      razorpayPaymentId: paymentDetails.razorpay_payment_id,
      razorpaySignature: paymentDetails.razorpay_signature,
    }),
  });

  if (!res.ok) {
    throw new Error(
      await getErrorMessage(res, 'Payment verification failed.')
    );
  }

  return res.json();
}

/* ---------- Admin Products ---------- */

export async function getAdminProducts() {
  const res = await authFetch('/api/admin/products');

  if (!res.ok) {
    if (res.status === 403) {
      throw new Error('You do not have permission to view admin products.');
    }

    throw new Error(
      await getErrorMessage(res, 'Could not load products.')
    );
  }

  return res.json();
}

export async function getAdminSales() {
  const res = await authFetch('/api/admin/sales');

  if (!res.ok) {
    if (res.status === 403) {
      throw new Error('You do not have permission to view sales.');
    }

    throw new Error(
      await getErrorMessage(res, 'Could not load sales data.')
    );
  }

  return res.json();
}

export async function updateAdminProduct(productId, updates) {
  const res = await authFetch(`/api/admin/products/${productId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updates),
  });

  if (!res.ok) {
    if (res.status === 403) {
      throw new Error('You do not have permission to update products.');
    }

    throw new Error(
      await getErrorMessage(res, 'Could not update product.')
    );
  }

  return res.json();
}

export async function getAdminOrders() {
  const res = await authFetch('/api/admin/orders');

  if (!res.ok) {
    if (res.status === 403) {
      throw new Error('You do not have permission to view orders.');
    }

    throw new Error(
      await getErrorMessage(res, 'Could not load orders.')
    );
  }

  return res.json();
}

export async function getAdminOrderDetails(orderId) {
  const res = await authFetch(`/api/admin/orders/${orderId}`);

  if (!res.ok) {
    if (res.status === 403) {
      throw new Error('You do not have permission to view this order.');
    }

    throw new Error(
      await getErrorMessage(res, 'Could not load order details.')
    );
  }

  return res.json();
}

export async function updateAdminOrderStatus(orderId, status) {
  const res = await authFetch(`/api/admin/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ status }),
  });

  if (!res.ok) {
    if (res.status === 403) {
      throw new Error('You do not have permission to update orders.');
    }

    throw new Error(
      await getErrorMessage(res, 'Could not update order status.')
    );
  }

  return res.json();
}

export async function getAdminUsers() {
  const res = await authFetch('/api/admin/users');

  if (!res.ok) {
    if (res.status === 403) {
      throw new Error('You do not have permission to view users.');
    }
    throw new Error(await getErrorMessage(res, 'Could not load users.'));
  }

  return res.json();
}