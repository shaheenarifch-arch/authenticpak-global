// Quote request endpoint for the home-page quote form (POST /api/quote).
//
// What it does with each request:
//   1. Checks the fields, a hidden spam trap and (when TURNSTILE_SECRET is set) Cloudflare Turnstile.
//   2. Saves the request in the QUOTES KV namespace, so no request is lost even if email fails.
//   3. Asks the MAILER Worker (service binding) to email it to agents@getservices.ai, with Reply-To set to the buyer.
// It answers ok when the request was saved OR emailed. If neither worked, it answers 503 and the
// page offers WhatsApp/SMS with the request already written, so the buyer can still reach us.
//
// Cloudflare Pages settings this uses (Settings > Bindings / Variables and secrets):
//   QUOTES           KV namespace binding         https://developers.cloudflare.com/pages/functions/bindings/#kv-namespaces
//   MAILER           Service binding to the authenticpak-mailer Worker (see workers/mailer)
//                    https://developers.cloudflare.com/pages/functions/bindings/#service-bindings
//   TURNSTILE_SECRET Secret key of the Turnstile widget  https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
// Any of them can be missing; the function then skips that step.

const LIMITS = {
  name: 100, company: 120, email: 160, phone: 40, product: 200, size: 120,
  quantity: 40, unit: 30, packing: 40, destination: 160, message: 2000, page: 300,
};
const UNITS = ['lb', 'kg', 'pieces', 'cartons', 'pallets', '20 ft container', '40 ft container'];
const PACKING = ['Bulk (bags or jumbo bags)', 'Retail packs', 'Private label (your brand)', 'Not sure yet'];

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max);

export async function onRequestPost({ request, env }) {
  let body;
  try {
    const type = request.headers.get('content-type') || '';
    body = type.includes('application/json') ? await request.json() : Object.fromEntries(await request.formData());
  } catch {
    return json({ ok: false, error: 'We could not read the form. Please try again.' }, 400);
  }

  // Spam trap: a hidden field people never see. Bots that fill it get a quiet "ok".
  if (clean(body.website, 200)) return json({ ok: true, id: 'ok' });

  const q = {};
  for (const k of Object.keys(LIMITS)) q[k] = clean(body[k], LIMITS[k]);
  q.email = q.email.toLowerCase();

  const errors = {};
  if (q.name.length < 2) errors.name = 'Please enter your name.';
  if (!q.email && !q.phone) errors.email = 'Please give an email or a phone / WhatsApp number so we can reply.';
  if (q.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(q.email)) errors.email = 'Please check the email address.';
  if (q.phone && q.phone.replace(/\D/g, '').length < 7) errors.phone = 'Please check the phone number (include the country code).';
  if (!q.product) errors.product = 'Please choose a product.';
  if (!q.quantity) errors.quantity = 'Please enter a quantity.';
  if (q.unit && !UNITS.includes(q.unit)) q.unit = '';
  if (q.packing && !PACKING.includes(q.packing)) q.packing = '';
  if (q.destination.length < 2) errors.destination = 'Please enter the destination city and country.';
  if (Object.keys(errors).length) return json({ ok: false, error: 'Please fix the highlighted fields.', fields: errors }, 422);

  const ip = request.headers.get('cf-connecting-ip') || '';

  if (env.TURNSTILE_SECRET) {
    const token = clean(body['cf-turnstile-response'], 4096);
    let pass = false;
    if (token) {
      try {
        const fd = new FormData();
        fd.append('secret', env.TURNSTILE_SECRET);
        fd.append('response', token);
        if (ip) fd.append('remoteip', ip);
        const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: fd });
        pass = !!(await r.json()).success;
      } catch { pass = false; }
    }
    if (!pass) return json({ ok: false, error: 'The spam check did not pass. Please wait a moment and press Send again.', retry: true }, 403);
  }

  const now = new Date();
  const id = 'Q-' + now.toISOString().slice(0, 10).replace(/-/g, '') + '-' + crypto.randomUUID().slice(0, 6).toUpperCase();
  const record = {
    id, received: now.toISOString(), ...q,
    country: (request.cf && request.cf.country) || '',
    userAgent: clean(request.headers.get('user-agent'), 300),
  };

  let saved = false;
  if (env.QUOTES) {
    try {
      await env.QUOTES.put('quote:' + record.received + ':' + id, JSON.stringify(record));
      saved = true;
    } catch (e) { console.log('quote KV save failed', e && e.message); }
  }

  let emailed = false;
  if (env.MAILER) {
    try {
      const r = await env.MAILER.fetch('https://mailer/quote', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(record),
      });
      emailed = r.ok;
      if (!r.ok) console.log('mailer answered', r.status, await r.text());
    } catch (e) { console.log('mailer failed', e && e.message); }
  }

  if (!saved && !emailed) {
    return json({ ok: false, fallback: true, error: 'Our quote inbox is not answering right now. Please send the same request by WhatsApp or text below.' }, 503);
  }
  return json({ ok: true, id, saved, emailed });
}

export async function onRequestGet() {
  return json({ ok: false, error: 'Send the quote form with POST.' }, 405);
}
