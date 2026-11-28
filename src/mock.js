// Dev-only sample data (VITE_USE_MOCK=true). Names and prices are placeholders, not real catalog data.
const d = 'Sample data (mock mode)';
export default [
  { id: 1, name: 'REX Headphones', description: d, pricePaise: 2499900, imageUrl: '/images/rex-headphones.webp', available: true },
  { id: 2, name: 'REX Laptop', description: d, pricePaise: 8999900, imageUrl: '/images/rex-laptop.webp', available: true },
  { id: 3, name: 'REX Monitor', description: d, pricePaise: 3999900, imageUrl: '/images/rex-monitor.webp', available: true },
  { id: 4, name: 'REX Desktop', description: d, pricePaise: 6499900, imageUrl: '/images/rex-tower.webp', available: true },
  { id: 5, name: 'Sample item 5 (no image yet)', description: d, pricePaise: 199900, imageUrl: '/images/missing.webp', available: true },
  { id: 6, name: 'Sample item 6 (sold out)', description: d, pricePaise: 99900, imageUrl: '/images/missing.webp', available: false },
];
