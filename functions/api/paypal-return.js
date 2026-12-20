// GET /api/paypal-return?token=<order id>: PayPal sends the buyer here after they approve.
// Takes the payment (capture), then shows the order-complete page.
import { paypalBase, paypalToken } from './checkout.js';
import { paypalOn } from './shop-status.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const id = url.searchParams.get('token') || '';
  const done = (status) => Response.redirect(url.origin + '/order-complete?provider=paypal&status=' + status, 303);
  if (!paypalOn(env) || !/^[A-Z0-9]{5,40}$/.test(id)) return done('failed');
  try {
    const res = await fetch(paypalBase(env) + '/v2/checkout/orders/' + id + '/capture', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + (await paypalToken(env)), 'Content-Type': 'application/json' },
    });
    const out = await res.json();
    if (res.ok && out.status === 'COMPLETED') return done('paid');
    console.error('paypal capture', res.status, JSON.stringify(out.details || out.message || ''));
  } catch (err) {
    console.error('paypal capture failed', err);
  }
  return done('failed');
}
