# LOSTSTORE.COM storefront

A static storefront with a Stripe Checkout integration scaffold. The site is hosted on GitHub Pages; Firebase Functions creates Stripe Checkout Sessions and stores verified payment events in Firestore.

## Preview

Open `index.html` in a browser. Product photography lives in `store-assets/products/` and is used only in product cards, product galleries, and the shopping bag. The hero and campaign artwork are original inline SVG and CSS illustrations.

## Included

- Eight product families with colour variants and size selection
- Shopping bag with a flat €5 worldwide shipping charge
- Hosted Stripe Checkout for one-time payments, with server-authoritative EUR prices and Stripe Tax
- 20 language choices with EUR-only pricing to match Checkout
- Violet, black and white visual design with a persistent light/dark mode toggle
- Responsive layout, animated winter effects, snowflake cursor, and motion-aware 3D interactions
- Google sign-in and email/password account creation, sign-in, email verification, and password reset UI
- Shipping, returns, privacy, and terms information

## Before launch

Checkout code is present, but orders cannot be accepted until the backend and Stripe account are configured. Account sign-in remains inactive until Firebase Authentication is configured. In Firebase Console:

1. Add a Firebase web app to the project.
2. Under Authentication → Sign-in method, enable Google and Email/Password.
3. Under Authentication → Settings → Authorized domains, add `loststore.github.io` (and any custom domain used by the store).
4. Copy the web app's `apiKey`, `authDomain`, `projectId`, and `appId` into `firebase-config.js`.

## Stripe checkout setup

The checkout backend is in `functions/`. It accepts one-time EUR payments, calculates tax through Stripe Tax, validates each cart item against a server-side price catalog, charges flat €5 shipping, and writes signed Checkout events and line items to the `stripeOrders` Firestore collection. The browser never receives a Stripe secret key. `firebase-config.js` contains only the public Functions endpoint.

Stripe account status checked on 2026-12-05: Stripe Tax is active in both the test and live accounts. The live account has one active Lithuania tax registration, but Stripe currently has charges disabled pending account-holder identity verification. Neither account has a webhook endpoint configured. The test account has no tax registrations. Complete the live verification in the Stripe Dashboard before attempting live checkout.

1. Add the legal business details and business address in Stripe.
2. The code uses Stripe’s `txcd_30011000` Clothing & Footwear tax code for general-use apparel, plus `txcd_92010001` for shipping. Confirm these fit the products and tax treatment. Stripe Tax collects only in jurisdictions with valid registrations; verify that Lithuania is the seller’s actual registration and add any other registrations before selling there.
3. The Checkout function charges a flat €5 EUR shipping rate to Stripe-supported destinations. Confirm the seller can fulfill orders to every enabled destination at that price.
4. Confirm the products and actual prices, and that you are authorized to sell any branded merchandise shown. The storefront no longer advertises unverified discounts or reference prices.
5. Complete the seller’s legal, privacy, returns, delivery and tax disclosures before accepting orders.

Create a webhook endpoint at `https://europe-west1-loststore-70c05.cloudfunctions.net/stripeWebhook` in the same Stripe mode as the Functions secret. Subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, and `checkout.session.async_payment_failed`; store its signing secret in Firebase Secrets. Install Functions dependencies, then deploy:

Before deploying Firestore rules, merge the restriction in `firestore.rules` into any existing rules. The file is intentionally minimal and deploying it as-is replaces the project’s current rules.

```powershell
firebase use loststore-70c05
firebase functions:secrets:set STRIPE_SECRET_KEY
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET
cd functions
npm install
cd ..
firebase deploy --only functions,firestore:rules
```

Shipping is fixed at €5 EUR in the Functions code; country selection uses Stripe’s supported destination list. No shipping-rate IDs or country parameters are required.

`firestore.rules` denies browser access to stored Stripe orders. Firebase Functions requires a billing-enabled Firebase project; costs depend on usage and are separate from Stripe transaction and Tax fees.

The checkout button is deliberately kept in preview mode (`LOSTSTORE_CHECKOUT_READY = false`) until the Functions and matching Stripe secrets are deployed. The live account is not ready to accept payments, and the Functions have not been deployed. Firebase Functions requires the pay-as-you-go Blaze plan and may incur Google Cloud charges; deployment is not performed until billing is explicitly authorized. Firebase CLI is not installed in the current environment. Never put a Stripe secret key in this repository or in a browser file.

Product prices and Checkout are both EUR; the storefront no longer displays converted estimates that could disagree with the Stripe total. Worldwide shipping is fixed at €5. Google sign-in uses a popup flow for the GitHub Pages hosted site. Email/password accounts send a verification link after sign-up and offer password reset by email. Firebase configuration values in the web app are public; never put OAuth client secrets or service-account keys in client-side files. Add the seller's verified business details and confirm published prices and delivery terms before launch.

Contact: [loststorelt@gmail.com](mailto:loststorelt@gmail.com). Social profile URLs should be updated if the store uses different official account names.

## GitHub Pages

To publish the static preview, enable GitHub Pages for the `main` branch and `/ (root)` in the repository's Pages settings. A custom domain also needs matching DNS records.
