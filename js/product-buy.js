// Adds "Add to cart" buttons to a product page once product.html has drawn it.
// Rows priced "Quote", or with no price, keep the quote route only.
import { buildCatalog, usd } from './shop.js';
import { addToCart, showCount, toast } from './cart.js';

const G = JSON.parse(document.getElementById('data').textContent);
const cat = buildCatalog(G);
const q = new URLSearchParams(location.search).get('p') || '';
let g = null;
let it = null;
for (const x of G) {
  if (x.slug === q) g = x;
  x.items.forEach((y) => { if (y.slug === q) { g = x; it = y; } });
}
showCount();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const idsFor = (prefix) => Object.keys(cat).filter((k) => k.startsWith(prefix));
const btn = (id, label, cls) => `<button type="button" class="btn ${cls}" data-buy="${esc(id)}">${esc(label)}</button>`;
const label = (id) => (cat[id].pack ? `Add ${cat[id].pack} bag · ${usd(cat[id].cents)}` : `Add to cart · ${usd(cat[id].cents)}`);

if (g) {
  // One button set per table row.
  const rows = document.querySelectorAll('#app table.spec tbody tr');
  if (rows.length) {
    const head = document.querySelector('#app table.spec thead tr');
    if (head) head.insertAdjacentHTML('beforeend', '<th>Buy online</th>');
    rows.forEach((tr, ri) => {
      const ids = idsFor(`${g.slug}|${ri}|`);
      tr.insertAdjacentHTML('beforeend', '<td class="buycell">' + (ids.length ? ids.map((id) => btn(id, cat[id].pack ? `+ ${cat[id].pack}` : '+ Add', 'sm buy')).join(' ') : '<span class="muted">Quote</span>') + '</td>');
    });
  }

  // Main buttons beside the quote buttons.
  let main = [];
  if (g.grouped) main = idsFor(`${g.slug}|0|`); // first grade; follows the grade picker below
  else if (!g.specRows.length && it) main = idsFor(`${g.slug}|i${g.items.indexOf(it)}|`);
  else if (it) {
    const nn = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const hits = g.specRows.map((r, ri) => (nn(r[0]) === nn(it.name) ? ri : -1)).filter((ri) => ri >= 0);
    if (hits.length === 1) main = idsFor(`${g.slug}|${hits[0]}|`);
  }
  const actions = document.querySelector('#app .actions');
  const drawMain = (ids) => {
    let box = document.getElementById('buymain');
    if (!box) {
      if (!actions) return;
      actions.insertAdjacentHTML('beforebegin', '<div class="actions" id="buymain"></div>');
      box = document.getElementById('buymain');
    }
    box.innerHTML = ids.length
      ? ids.map((id) => btn(id, label(id), 'buy')).join('')
      : (rows.length ? '<p class="help" style="margin:0">Pick a size in the table below and tap Add, or ask us for a quote.</p>' : '');
  };
  drawMain(main);
  if (g.grouped) {
    document.querySelectorAll('.thumbs button,.grades button').forEach((b) => b.addEventListener('click', () => drawMain(idsFor(`${g.slug}|${b.getAttribute('data-i')}|`))));
  }
  if (actions) actions.insertAdjacentHTML('beforebegin', '<p class="help" style="margin:10px 0 0">Buying a few pieces? Add them to your cart and pay by card or PayPal (US delivery only). Buying in bulk or a container? Ask us for a quote.</p>');

  document.getElementById('app').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-buy]');
    if (!b || !cat[b.dataset.buy]) return;
    addToCart(b.dataset.buy, 1);
    toast(`Added: ${esc(cat[b.dataset.buy].name)}. <a href="/cart" style="color:#fff;font-weight:700">View cart</a>`);
  });
}
