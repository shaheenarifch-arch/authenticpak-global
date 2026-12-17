# authenticpak-global
AuthenticPak Global site (global.authenticpakusa.com) - Himalayan salt products

## Adding a product
1. Add it to the JSON block in `product.html`. Its title, description and canonical tag are filled in by `functions/product.js`.
2. Link it from `index.html` as `/product?p=<slug>`. Leave `.html` off internal links: Cloudflare Pages redirects those addresses.
3. Add the same address to `sitemap.xml`.

Help: [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/) · [Google sitemaps guide](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
