// Draws the cart page (/cart) and sends the buyer to Stripe or PayPal.
import { buildCatalog, priceCart, usd, SHIPPING, MAX_QTY } from './shop.js';
import { getCart, saveCart, showCount } from './cart.js';

const box = document.getElementById('cart');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let cat = {};
let status = { stripe: false, paypal: false };
let message = '';

async function start() {
  showCount();
  try {
    const html = await (await fetch('/product')).text();
    cat = buildCatalog(JSON.parse(html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]));
  } catch {
    box.innerHTML = '<p class="err">We could not load the product list. Please refresh the page.</p>';
    return;
  }
  try { status = await (await fetch('/api/shop-status', { cache: 'no-store' })).json(); } catch { /* both stay off */ }
  draw();
}

function draw() {
  const items = getCart();
  if (!items.length) {
    box.innerHTML = '<p>Your cart is empty.</p><p><a class="btn" href="/#salt-lamps">Browse salt lamps</a> <a class="btn alt" href="/#edible-salt">Browse edible salt</a></p>';
    return;
  }
  const gone = items.filter((x) => !cat[x.id]);
  const ok = items.filter((x) => cat[x.id]);
  const c = priceCart(cat, ok);
  let h = '<table class="cartt"><thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Total</th></tr></thead><tbody>';
  for (const l of c.lines || []) {
    h += `<tr><td>${esc(l.name)}<br><span class="muted" style="font-size:13px">${esc(cat[l.id].group)} · about ${l.kg} kg each</span></td><td>${usd(l.cents)}</td>`
      + `<td><span class="qty"><button type="button" data-q="${esc(l.id)}" data-d="-1" aria-label="One less">−</button><span>${l.qty}</span>`
      + `<button type="button" data-q="${esc(l.id)}" data-d="1" aria-label="One more"${l.qty >= MAX_QTY ? ' disabled' : ''}>+</button></span>`
      + `<br><button type="button" class="rm" data-rm="${esc(l.id)}">Remove</button></td><td>${usd(l.cents * l.qty)}</td></tr>`;
  }
  h += '</tbody></table>';
  if (gone.length) h += `<p class="err">${gone.length} item${gone.length > 1 ? 's are' : ' is'} no longer sold online and ${gone.length > 1 ? 'were' : 'was'} left out. <button type="button" class="rm" data-clean="1">Remove from cart</button></p>`;
  h += '<div class="sum">';
  if (c.lines) h += `<p><span>Products</span><span>${usd(c.sub)}</span></p><p><span>Weight</span><span>about ${c.kg.toFixed(1)} kg</span></p>`;
  if (c.error) {
    h += `<p class="err">${esc(c.error)}</p></div><p style="text-align:right"><a class="btn" href="/#quote">Ask for a quote</a></p>`;
  } else {
    h += `<p><span>US shipping (flat rate)</span><span>${usd(c.ship)}</span></p><p class="tot"><span>Total</span><span>${usd(c.total)}</span></p>`
      + '<p class="muted" style="font-size:13px;display:block">Sales tax, if any, is not included. Delivery within the United States only.</p></div>';
    const off = !status.stripe && !status.paypal;
    h += '<div class="pay">'
      + `<button type="button" class="btn" data-pay="stripe"${status.stripe ? '' : ' disabled'}>Pay by card</button>`
      + `<button type="button" class="btn alt" data-pay="paypal"${status.paypal ? '' : ' disabled'}>Pay with PayPal</button></div>`;
    if (off) h += '<p class="err">Online payment is not switched on yet. Please text or call <a href="tel:+13137291534">+1 313-729-1534</a>, or email <a href="mailto:agents@getservices.ai">agents@getservices.ai</a>, with the items above and we will take your order.</p>';
  }
  if (message) h += `<p class="err" role="alert">${message}</p>`;
  h += `<details style="margin:16px 0"><summary>Shipping rates</summary><p class="help">Flat rate by the order&rsquo;s total weight: ${SHIPPING.map((b) => `up to ${b.upToKg} kg ${usd(Math.round(b.usd * 100))}`).join(' · ')}. Heavier orders are quoted.</p></details>`;
  box.innerHTML = h;
}

box.addEventListener('click', async (ev) => {
  const t = ev.target.closest('button');
  if (!t) return;
  let items = getCart();
  message = '';
  if (t.dataset.q) {
    const l = items.find((x) => x.id === t.dataset.q);
    if (l) l.qty = Math.max(0, Math.min(MAX_QTY, l.qty + Number(t.dataset.d)));
    items = items.filter((x) => x.qty > 0);
  } else if (t.dataset.rm) {
    items = items.filter((x) => x.id !== t.dataset.rm);
  } else if (t.dataset.clean) {
    items = items.filter((x) => cat[x.id]);
  } else if (t.dataset.pay) {
    t.disabled = true;
    t.textContent = 'Opening payment page…';
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ method: t.dataset.pay, items: items.filter((x) => cat[x.id]) }),
      });
      const out = await res.json();
      if (out.url) { location.href = out.url; return; }
      message = esc(out.error || 'Something went wrong. Please try again.');
    } catch {
      message = 'We could not reach the payment page. Check your connection and try again.';
    }
    draw();
    return;
  } else return;
  saveCart(items);
  draw();
});

start();
