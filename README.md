# authenticpak-global
AuthenticPak Global site (global.authenticpakusa.com) - Himalayan salt products

## Adding a product
1. Add it to the JSON block in `product.html`. Its title, description and canonical tag are filled in by `functions/product.js`.
2. Link it from `index.html` as `/product?p=<slug>`. Leave `.html` off internal links: Cloudflare Pages redirects those addresses.
3. Add the same address to `sitemap.xml`.

Help: [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/) · [Google sitemaps guide](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)

## Shower & Spa Salt (hidden until photos arrive)
The `shower-spa-salt` group in `product.html` has `"hidden": true` because it has no real product photos yet. To launch it: put real photo URLs in each item's `img`, remove `"hidden": true`, add its cards to `index.html` and its addresses to `sitemap.xml`.

## Carousels
Category grids with more than 6 products turn into two-row carousels with left/right arrows (script at the end of `index.html`). Without JavaScript they stay a normal grid. Help: [CSS scroll snap](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll_snap)

## Live 3D room on the home page
The Bath Salt section on `index.html` shows the live Salt Bath Designer room in an iframe (`/salt-bath?embed=1`). With `?embed=1`, `salt-bath.html` shows only the 3D room, so visitors can drag it to turn it. It uses the visitor's last saved design, or the default room.

## Designer add-ons
Step 4 of the designer has two add-ons, both on by default: **Glass front wall & door** and **Steam generator inside**. They show in the 3D room and are listed as "Add-ons (please quote)" in the quote request. They have no prices in the cost estimate; they are priced in the quote. Help: [CSS 3D transforms](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_transforms/Using_CSS_transforms#3d_specific_css_properties)
