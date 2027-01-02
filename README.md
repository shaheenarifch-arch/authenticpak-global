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

## Home page: "Walk into the mine"
Each section of `index.html` is a chamber: gifts, kitchen, glow room, spa, build, animals, loading dock. Colours are the `.c0` to `.c7` rules in the page styles.
- **Entrance loop:** `media/mine-entrance.mp4` (with `mine-entrance.jpg` and `mine-glow.jpg`) is cut from `media/authenticpak-salt.mp4`. Replace all three to change it. Screens wider than 860px play `media/mine-film.mp4` instead: the whole 90-second film, cropped to the arch.
- **Glow room:** lamp photos need a plain white background; the page tints the white into lamp light.
- **Loading dock:** fills in the quote form. Packing choices are in `packs`, in the script near the end of the page.
- Heading font: Marcellus (`fonts/`, [SIL Open Font License](https://openfontlicense.org/)).

## Carousels
Product rows scroll sideways with left/right arrows (script at the end of `index.html`). Add the class `two` to a grid for two rows. Type buttons jump by card number (`data-jump`, counted from 0), so update them when you add products. Help: [CSS scroll snap](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll_snap)

## Live 3D room on the home page
The "Build a room of salt" section on `index.html` shows the live Salt Bath Designer room in an iframe (`/salt-bath?embed=1`). With `?embed=1`, `salt-bath.html` shows only the 3D room, so visitors can drag it to turn it. It uses the visitor's last saved design, or the default room.

## Designer add-ons
Step 4 of the designer has two add-ons, both on by default: **Glass front wall & door** and **Steam generator inside**. They show in the 3D room and are listed as "Add-ons (please quote)" in the quote request. They have no prices in the cost estimate; they are priced in the quote. Help: [CSS 3D transforms](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_transforms/Using_CSS_transforms#3d_specific_css_properties)
