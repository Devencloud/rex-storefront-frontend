import { useEffect, useState } from 'react';
import { getProducts } from './api.js';
import ProductCard from './ProductCard.jsx';
import Header from './components/Header.jsx';

export default function App() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [slow, setSlow] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setStatus('loading'); setSlow(false);
    const t = setTimeout(() => setSlow(true), 4000); // free-tier backends can take a while to wake up
    getProducts(ctrl.signal)
      .then((data) => { setProducts(data); setStatus('ready'); })
      .catch((e) => { if (e.name !== 'AbortError') setStatus('error'); })
      .finally(() => clearTimeout(t));
    return () => { ctrl.abort(); clearTimeout(t); };
  }, [attempt]);

  return (
    <>
      <Header />
      <section className="hero">
        <svg viewBox="0 0 1100 600" aria-hidden="true">
          <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stopColor="#e6c79c" /><stop offset="1" stopColor="#9db8ff" /></linearGradient></defs>
          <path className="arc" d="M0 540 C 260 100, 780 -60, 1100 320" />
        </svg>
        <div className="wrap">
          <p className="eyebrow">The collection</p>
          <h1>Precision, <span>lit from within.</span></h1>
          <p className="sub">Browse the lineup. Sign in when you are ready to add something to your cart.</p>
        </div>
      </section>
      <main className="wrap">
        {status === 'error' ? (
          <div className="note">Could not reach the store right now. <button onClick={() => setAttempt((n) => n + 1)}>Try again</button></div>
        ) : (
          <>
            {status === 'loading' && slow && <div className="note">Waking up the server, this can take up to a minute on the first visit…</div>}
            <div className="grid">
              {status === 'loading'
                ? Array.from({ length: 6 }, (_, i) => (<div key={i} className="card sk" style={{ '--i': i }}><div className="media" /><div className="body"><div className="bar w60" /><div className="bar" /></div></div>))
                : products.map((p, i) => <ProductCard key={p.id} p={p} i={i} />)}
            </div>
          </>
        )}
      </main>
    </>
  );
}