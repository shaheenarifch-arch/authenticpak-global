// Shared shop rules for the cart page (browser) and the checkout functions (server).
// The product list and prices come from the JSON block in product.html, so a price
// changed there is the price charged here. Nothing to keep in sync.
//
// To change shipping, edit SHIPPING below. Rates are US dollars, by the order's
// total weight in kg. Orders heavier than the last band can't be paid online:
// the cart asks the buyer for a quote instead.
export const SHIPPING = [
  { upToKg: 1, usd: 7.99 },
  { upToKg: 3, usd: 12.99 },
  { upToKg: 5, usd: 17.99 },
  { upToKg: 10, usd: 24.99 },
  { upToKg: 20, usd: 39.99 },
  { upToKg: 30, usd: 59.99 },
];
export const SHIPS_TO = ['US']; // country codes the checkout accepts
export const MAX_QTY = 20; // per line
export const DEFAULT_KG = 0.5; // used when a product has no weight listed

const PACKS = { '1 lb': 0.454, '2.2 lb': 0.998, '5 lb': 2.268, '25 kg': 25 };

const money = (s) => {
  const m = /^\$(\d+(?:\.\d{1,2})?)$/.exec(String(s).trim());
  return m ? Math.round(parseFloat(m[1]) * 100) : null;
};

// Every product that can be bought online, keyed by id ("group|row|pack").
export function buildCatalog(groups) {
  const cat = {};
  for (const g of groups) {
    if (g.hidden) continue; // not on sale until it has real photos
    const pi = g.specHead.indexOf('US price (USD)');
    g.specRows.forEach((r, ri) => {
      const price = pi >= 0 ? r[pi] : '';
      const kg = parseFloat(r[1]);
      const one = money(price);
      if (one !== null) {
        cat[`${g.slug}|${ri}|0`] = { name: r[0], cents: one, kg: kg > 0 ? kg : DEFAULT_KG, group: g.title };
        return;
      }
      // Bagged salt: "$5.99 / 1 lb · $15.99 / 5 lb"
      String(price).split('·').forEach((part, pk) => {
        const m = /^\s*(\$[\d.]+)\s*\/\s*(.+?)\s*$/.exec(part);
        if (!m || money(m[1]) === null || !PACKS[m[2]]) return;
        cat[`${g.slug}|${ri}|${pk}`] = { name: `${r[0]}, ${m[2]} bag`, cents: money(m[1]), kg: PACKS[m[2]], group: g.title, pack: m[2] };
      });
    });
    if (!g.specRows.length) {
      g.items.forEach((it, ii) => {
        const c = money(it.price || '');
        if (c !== null) cat[`${g.slug}|i${ii}|0`] = { name: it.name, cents: c, kg: DEFAULT_KG, group: g.title };
      });
    }
  }
  return cat;
}

export function shippingCents(kg) {
  for (const b of SHIPPING) if (kg <= b.upToKg + 1e-9) return Math.round(b.usd * 100);
  return null; // too heavy to ship at a flat rate
}

// Checks a cart [{id, qty}] against the catalog and works out the totals.
export function priceCart(cat, items) {
  if (!Array.isArray(items) || !items.length) return { error: 'Your cart is empty.' };
  if (items.length > 40) return { error: 'Too many lines in the cart.' };
  const lines = [];
  let sub = 0;
  let kg = 0;
  for (const x of items) {
    const p = cat[x && x.id];
    const qty = Math.floor(Number(x && x.qty));
    if (!p) return { error: 'An item in your cart is no longer sold online. Please remove it.' };
    if (!(qty >= 1 && qty <= MAX_QTY)) return { error: `Quantity must be 1 to ${MAX_QTY} for each item.` };
    lines.push({ id: x.id, name: p.name, cents: p.cents, qty, kg: p.kg });
    sub += p.cents * qty;
    kg += p.kg * qty;
  }
  const ship = shippingCents(kg);
  if (ship === null) {
    const max = SHIPPING[SHIPPING.length - 1].upToKg;
    return { lines, sub, kg, error: `This order weighs about ${Math.ceil(kg)} kg, over the ${max} kg we can ship at a flat rate. Please ask us for a quote.` };
  }
  return { lines, sub, kg, ship, total: sub + ship };
}

export const usd = (c) => '$' + (c / 100).toFixed(2);

// Server only: reads the product list from the site's own product.html.
export async function loadCatalog(env, requestUrl) {
  const origin = new URL(requestUrl).origin;
  let res = await env.ASSETS.fetch(new Request(origin + '/product'));
  if (res.status !== 200) res = await env.ASSETS.fetch(new Request(origin + '/product.html'));
  const html = await res.text();
  const m = html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('product data not found');
  return buildCatalog(JSON.parse(m[1]));
}
