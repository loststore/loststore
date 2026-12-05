# LOSTSTORE.COM storefront

A static storefront preview built from the product image packs supplied for LOSTSTORE.COM.

## Preview

Open `index.html` in a browser. Product photography lives in `store-assets/products/` and is used only in product cards, product galleries, and the shopping bag. The hero and campaign artwork are original inline SVG and CSS illustrations.

## Included

- Eight product families with colour variants and size selection
- Shopping bag with a €100 free-shipping threshold
- 20 language choices and 25 currency choices
- Responsive layout, animated winter effects, snowflake cursor, and motion-aware 3D interactions
- Google account sign-in UI with Firebase Authentication integration
- Shipping, returns, privacy, and terms information

## Before launch

This is a front-end preview. Checkout is not connected. Google sign-in is prepared but remains inactive until Firebase is configured. In Firebase Console, create a project and web app, enable Google under Authentication providers, copy the web app values into firebase-config.js, then add the deployed site domain to Firebase's authorized domains. Add the seller's verified business details and confirm reference prices and delivery terms before launch. Never put OAuth client secrets or service-account keys in client-side files.

Contact: [loststorelt@gmail.com](mailto:loststorelt@gmail.com). Social profile URLs should be updated if the store uses different official account names.

## GitHub Pages

To publish the static preview, enable GitHub Pages for the `main` branch and `/ (root)` in the repository's Pages settings. A custom domain also needs matching DNS records.
