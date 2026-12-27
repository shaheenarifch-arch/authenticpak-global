// Runs on Cloudflare Pages for /product?p=<slug>.
// Writes the product's title, description, canonical, social tags and main content into the
// HTML before it is sent, so search engines see it without running JavaScript.
// Product data comes from the JSON block in product.html (nothing to keep in sync here).
// Help: https://developers.cloudflare.com/pages/functions/
const SITE = 'https://global.authenticpakusa.com';

const esc = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function renderProduct(html, slug) {
  const data = html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);
  if (!data || !slug) return html;

  let group = null;
  let item = null;
  for (const g of JSON.parse(data[1])) {
    if (g.hidden) continue; // listed but waiting for real photos
    if (g.slug === slug) group = g;
    for (const i of g.items) if (i.slug === slug) { group = g; item = i; }
  }
  if (!group) return html; // unknown product: the page shows "Product not found"

  const name = item ? `${item.name} — ${group.title}` : group.title;
  const text = group.desc || group.lead;
  const description = ((item ? `${item.name}: ` : '') + text).slice(0, 155); // same rule as product.html
  // Grades of one salt (powder, fine...) are the same page, so they point to the main salt page.
  const canonical = `${SITE}/product?p=${encodeURIComponent(item && !group.grouped ? item.slug : group.slug)}`;
  const list = (title, rows) => `<h2>${title}</h2><ul>${rows.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`;

  // Social share tags (Facebook, WhatsApp, X). Help: https://ogp.me/
  const photo = (item && item.img) || (group.items.find((i) => i.img) || {}).img;
  const image = photo ? new URL(photo, SITE).href : `${SITE}/img/share-authenticpak-global.jpg`;
  const social = [
    ['property', 'og:type', 'website'], ['property', 'og:url', canonical],
    ['property', 'og:site_name', 'AuthenticPak Global'], ['property', 'og:title', name],
    ['property', 'og:description', description], ['property', 'og:image', image],
    ['name', 'twitter:card', 'summary'], ['name', 'twitter:site', '@authenticpakusa'], ['name', 'twitter:title', name],
    ['name', 'twitter:description', description], ['name', 'twitter:image', image],
  ].map(([attr, key, value]) => `<meta ${attr}="${key}" content="${esc(value)}">`).join('');

  const main = `<h1>${esc(item ? item.name : group.title)}</h1>`
    + `<p class="sub">${esc(item ? group.title : group.sectionTitle || '')}</p>`
    + `<p>${esc(text)}</p>`
    + list('Uses', group.uses) + list('Benefits', group.benefits);

  return html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(name)} | AuthenticPak Global</title><link rel="canonical" href="${esc(canonical)}">${social}`)
    .replace(/<meta name="description" content="[^"]*">/, () => `<meta name="description" content="${esc(description)}">`)
    .replace('<p>Loading product…</p>', () => main);
}

export async function onRequestGet(context) {
  context.passThroughOnException(); // if anything fails, serve the plain page as before
  // Ask for the full file: a cached "304 Not Modified" has no HTML to fill in.
  const request = new Request(context.request);
  request.headers.delete('If-None-Match');
  request.headers.delete('If-Modified-Since');
  const res = await context.next(request);
  if (res.status !== 200) return res;

  const html = await res.text();
  const headers = new Headers(res.headers);
  headers.delete('ETag');
  headers.delete('Content-Length');
  let out = html;
  try {
    out = renderProduct(html, new URL(context.request.url).searchParams.get('p'));
  } catch (err) {
    console.error('product render failed', err);
  }
  return new Response(out, { status: 200, headers });
}
