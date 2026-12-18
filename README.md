# authenticpak-global
AuthenticPak Global site (global.authenticpakusa.com) - Himalayan salt products

## Adding a product
1. Add it to the JSON block in `product.html`. Its title, description and canonical tag are filled in by `functions/product.js`.
2. Link it from `index.html` as `/product?p=<slug>`. Leave `.html` off internal links: Cloudflare Pages redirects those addresses.
3. Add the same address to `sitemap.xml`.

Help: [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/) · [Google sitemaps guide](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## Online shop (small orders)
Buyers add priced products to a cart (`/cart`) and pay by card (Stripe Checkout) or PayPal. US delivery only.
- Prices come from the `US price (USD)` column in `product.html`. A row priced "Quote", or with no price, can't be bought online.
- Shipping is a flat rate by total weight, set in `SHIPPING` in `js/shop.js`. Orders over the last band (30 kg) are sent to the quote route.
- The server (`functions/api/checkout.js`) works out prices and shipping itself; it never trusts prices from the browser.
- Paid orders show in your Stripe and PayPal dashboards with the buyer's US shipping address and phone.

### Switching on payments
Payments stay off, and the cart says so, until you add your own business keys. Never put keys in this repository.
1. In Cloudflare, open Workers & Pages › **authenticpak-global-v2** › Settings › Variables and Secrets.
2. Add these for **Production** as type **Secret**:
   - `STRIPE_SECRET_KEY`: your Stripe secret key (starts `sk_live_`). Stripe Dashboard › Developers › API keys.
   - `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET`: from a PayPal REST app. PayPal Developer Dashboard › Apps & Credentials › Live.
   - Optional `PAYPAL_ENV` = `sandbox` to test with PayPal sandbox keys.
3. Redeploy (Deployments › latest › Retry deployment), then open `/cart`: the pay buttons turn on.

You can switch on just one of the two. Test first with Stripe test keys (`sk_test_`) as a Preview secret.

Help: [Cloudflare Pages secrets](https://developers.cloudflare.com/pages/functions/bindings/#environment-variables) · [Stripe API keys](https://docs.stripe.com/keys) · [PayPal REST apps](https://developer.paypal.com/api/rest/)

### Delivery dates (later)
Delivery dates are not shown yet. With a DHL Express account, the MyDHL API can give a rate and an estimated delivery date: [DHL Express API](https://developer.dhl.com/api-reference/dhl-express-mydhl-api).

## Shower & Spa Salt (hidden until photos arrive)
The `shower-spa-salt` group in `product.html` has `"hidden": true` because it has no real product photos yet. To launch it: put real photo URLs in each item's `img`, remove `"hidden": true`, add its cards to `index.html` and its addresses to `sitemap.xml`.

## Carousels
Category grids with more than 6 products turn into two-row carousels with left/right arrows (script at the end of `index.html`). Without JavaScript they stay a normal grid. Help: [CSS scroll snap](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll_snap)
