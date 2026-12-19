// GET /api/shop-status: tells the cart page which ways to pay are switched on.
// A way to pay is on once its keys are added as Cloudflare Pages secrets
// (see README.md, "Switching on payments"). Keys are never sent to the browser.
export function stripeOn(env) {
  return Boolean(env.STRIPE_SECRET_KEY);
}
export function paypalOn(env) {
  return Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET);
}
export function onRequestGet({ env }) {
  return Response.json({ stripe: stripeOn(env), paypal: paypalOn(env) }, { headers: { 'Cache-Control': 'no-store' } });
}
