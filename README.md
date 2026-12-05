# LOSTSTORE.COM storefront

A static storefront preview built from the product image packs supplied for LOSTSTORE.COM.

## Preview

Open `index.html` in a browser. Product photography lives in `store-assets/products/` and is used only in product cards, product galleries, and the shopping bag. The hero and campaign artwork are original inline SVG and CSS illustrations.

## Included

- Eight product families with colour variants and size selection
- Shopping bag with a €100 free-shipping threshold
- 20 language choices and 25 currency choices
- Responsive layout, animated winter effects, snowflake cursor, and motion-aware 3D interactions
- Google sign-in and email/password account creation, sign-in, email verification, and password reset UI
- Shipping, returns, privacy, and terms information

## Before launch

This is a front-end preview. Checkout is not connected. Account sign-in remains inactive until the Firebase project is configured. In Firebase Console:

1. Add a Firebase web app to the project.
2. Under Authentication → Sign-in method, enable Google and Email/Password.
3. Under Authentication → Settings → Authorized domains, add `loststore.github.io` (and any custom domain used by the store).
4. Copy the web app's `apiKey`, `authDomain`, `projectId`, and `appId` into `firebase-config.js`.

Google sign-in uses a popup flow for the GitHub Pages hosted site. Email/password accounts send a verification link after sign-up and offer password reset by email. Firebase configuration values in the web app are public; never put OAuth client secrets or service-account keys in client-side files. Add the seller's verified business details and confirm reference prices and delivery terms before launch.

Contact: [loststorelt@gmail.com](mailto:loststorelt@gmail.com). Social profile URLs should be updated if the store uses different official account names.

## GitHub Pages

To publish the static preview, enable GitHub Pages for the `main` branch and `/ (root)` in the repository's Pages settings. A custom domain also needs matching DNS records.
