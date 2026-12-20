// POST /api/checkout  { method: "stripe" | "paypal", items: [{ id, qty }] }
// Prices and shipping are worked out here from product.html, never taken from the browser.
// Answers { url } to send the buyer to Stripe or PayPal, or { error } with a message to show.
import { loadCatalog, priceCart, SHIPS_TO } from '../../js/shop.js';
import { stripeOn, paypalOn } from './shop-status.js';

const json = (body, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const OFF = 'Online payment is not switched on yet. Please text or call +1 313-729-1534, or email agents@getservices.ai, and we will take your order.';

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Something went wrong. Please try again.' }, 400);
  }
  const method = body && body.method;
  if (method !== 'stripe' && method !== 'paypal') return json({ error: 'Please choose a way to pay.' }, 400);
  if ((method === 'stripe' && !stripeOn(env)) || (method === 'paypal' && !paypalOn(env))) return json({ error: OFF, off: true }, 503);

  let cart;
  try {
    cart = priceCart(await loadCatalog(env, request.url), body.items);
  } catch (err) {
    console.error('catalog load failed', err);
    return json({ error: 'We could not load the product list. Please try again shortly.' }, 500);
  }
  if (cart.error) return json({ error: cart.error }, 400);

  const origin = new URL(request.url).origin;
  try {
    const url = method === 'stripe' ? await stripeSession(env, cart, origin) : await paypalOrder(env, cart, origin);
    return json({ url });
  } catch (err) {
    console.error(method + ' checkout failed', err);
    return json({ error: 'The payment page could not be opened. Please try again, or text or call +1 313-729-1534.' }, 502);
  }
}

// Stripe Checkout: https://docs.stripe.com/api/checkout/sessions/create
async function stripeSession(env, cart, origin) {
  const f = new URLSearchParams();
  f.set('mode', 'payment');
  f.set('success_url', origin + '/order-complete?provider=stripe&session_id={CHECKOUT_SESSION_ID}');
  f.set('cancel_url', origin + '/cart');
  SHIPS_TO.forEach((c, i) => f.set(`shipping_address_collection[allowed_countries][${i}]`, c));
  f.set('phone_number_collection[enabled]', 'true');
  cart.lines.forEach((l, i) => {
    f.set(`line_items[${i}][quantity]`, String(l.qty));
    f.set(`line_items[${i}][price_data][currency]`, 'usd');
    f.set(`line_items[${i}][price_data][unit_amount]`, String(l.cents));
    f.set(`line_items[${i}][price_data][product_data][name]`, l.name);
    f.set(`line_items[${i}][price_data][product_data][metadata][id]`, l.id);
  });
  f.set('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
  f.set('shipping_options[0][shipping_rate_data][display_name]', 'Standard US shipping');
  f.set('shipping_options[0][shipping_rate_data][fixed_amount][amount]', String(cart.ship));
  f.set('shipping_options[0][shipping_rate_data][fixed_amount][currency]', 'usd');
  f.set('metadata[weight_kg]', cart.kg.toFixed(2));
  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: f,
  });
  const out = await res.json();
  if (!res.ok || !out.url) throw new Error('stripe ' + res.status + ' ' + (out.error && out.error.message));
  return out.url;
}

// PayPal Orders v2: https://developer.paypal.com/docs/api/orders/v2/
export function paypalBase(env) {
  return env.PAYPAL_ENV === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
}
export async function paypalToken(env) {
  const res = await fetch(paypalBase(env) + '/v1/oauth2/token', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(env.PAYPAL_CLIENT_ID + ':' + env.PAYPAL_CLIENT_SECRET), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  const out = await res.json();
  if (!res.ok || !out.access_token) throw new Error('paypal token ' + res.status);
  return out.access_token;
}
const dollars = (c) => (c / 100).toFixed(2);

async function paypalOrder(env, cart, origin) {
  const order = {
    intent: 'CAPTURE',
    purchase_units: [{
      amount: {
        currency_code: 'USD',
        value: dollars(cart.total),
        breakdown: { item_total: { currency_code: 'USD', value: dollars(cart.sub) }, shipping: { currency_code: 'USD', value: dollars(cart.ship) } },
      },
      items: cart.lines.map((l) => ({ name: l.name.slice(0, 127), sku: l.id.slice(0, 127), quantity: String(l.qty), unit_amount: { currency_code: 'USD', value: dollars(l.cents) }, category: 'PHYSICAL_GOODS' })),
    }],
    payment_source: { paypal: { experience_context: {
      brand_name: 'AuthenticPak Global',
      shipping_preference: 'GET_FROM_FILE',
      user_action: 'PAY_NOW',
      return_url: origin + '/api/paypal-return',
      cancel_url: origin + '/cart',
    } } },
  };
  const res = await fetch(paypalBase(env) + '/v2/checkout/orders', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + (await paypalToken(env)), 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  });
  const out = await res.json();
  const link = (out.links || []).find((l) => l.rel === 'payer-action' || l.rel === 'approve');
  if (!res.ok || !link) throw new Error('paypal order ' + res.status + ' ' + JSON.stringify(out.details || out.message || ''));
  return link.href;
}
