// The cart lives in the buyer's browser (localStorage), as [{ id, qty }].
// Prices are always worked out again on the server at checkout.
import { MAX_QTY } from './shop.js';

const KEY = 'apg_cart_v1';

export function getCart() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(c) ? c.filter((x) => x && typeof x.id === 'string' && x.qty > 0) : [];
  } catch {
    return [];
  }
}
export function saveCart(c) {
  try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* private mode: cart lasts this page only */ }
  showCount();
}
export function addToCart(id, qty = 1) {
  const c = getCart();
  const line = c.find((x) => x.id === id);
  if (line) line.qty = Math.min(MAX_QTY, line.qty + qty);
  else c.push({ id, qty: Math.min(MAX_QTY, qty) });
  saveCart(c);
}
export function clearCart() { saveCart([]); }

// Puts a "Cart (n)" link in the site header, before "Get a quote".
export function showCount() {
  const nav = document.querySelector('header nav');
  if (!nav) return;
  let a = document.getElementById('cartlink');
  if (!a) {
    a = document.createElement('a');
    a.id = 'cartlink';
    a.href = '/cart';
    nav.insertBefore(a, nav.querySelector('.navcta'));
  }
  const n = getCart().reduce((s, x) => s + x.qty, 0);
  a.textContent = n ? `Cart (${n})` : 'Cart';
  a.setAttribute('aria-label', n ? `Cart, ${n} item${n > 1 ? 's' : ''}` : 'Cart, empty');
}

export function toast(html) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.setAttribute('role', 'status');
    t.style.cssText = 'position:fixed;left:50%;bottom:86px;transform:translateX(-50%);background:#1d2321;color:#fff;padding:10px 16px;border-radius:10px;z-index:60;font-size:15px;box-shadow:0 6px 20px rgba(0,0,0,.2);max-width:90vw';
    document.body.appendChild(t);
  }
  t.innerHTML = html;
  t.style.display = 'block';
  clearTimeout(t._h);
  t._h = setTimeout(() => { t.style.display = 'none'; }, 4000);
}
