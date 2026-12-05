const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret, defineString } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const Stripe = require("stripe");

initializeApp();
const db = getFirestore();
const stripeSecretKey = defineSecret("STRIPE_SECRET_KEY");
const stripeWebhookSecret = defineSecret("STRIPE_WEBHOOK_SECRET");
const worldwideShippingCountries = "AC,AD,AE,AF,AG,AI,AL,AM,AO,AQ,AR,AT,AU,AW,AX,AZ,BA,BB,BD,BE,BF,BG,BH,BI,BJ,BL,BM,BN,BO,BQ,BR,BS,BT,BV,BW,BY,BZ,CA,CD,CF,CG,CH,CI,CK,CL,CM,CN,CO,CR,CV,CW,CY,CZ,DE,DJ,DK,DM,DO,DZ,EC,EE,EG,EH,ER,ES,ET,FI,FJ,FK,FO,FR,GA,GD,GE,GF,GG,GH,GI,GL,GM,GN,GP,GQ,GR,GS,GT,GU,GW,GY,HK,HN,HR,HT,HU,ID,IE,IL,IM,IN,IO,IQ,IS,IT,JE,JM,JO,JP,KE,KG,KH,KI,KM,KN,KR,KW,KY,KZ,LA,LB,LC,LI,LK,LR,LS,LT,LU,LV,LY,MA,MC,MD,ME,MF,MG,MK,ML,MM,MN,MO,MQ,MR,MS,MT,MU,MV,MW,MX,MY,MZ,NA,NC,NE,NG,NI,NL,NO,NP,NR,NU,NZ,OM,PA,PE,PF,PG,PH,PK,PL,PM,PN,PR,PS,PT,PY,QA,RE,RO,RS,RU,RW,SA,SB,SC,SD,SE,SG,SH,SI,SJ,SK,SL,SM,SN,SO,SR,SS,ST,SV,SX,SZ,TA,TC,TD,TF,TG,TH,TJ,TK,TL,TM,TN,TO,TR,TT,TV,TW,TZ,UA,UG,US,UY,UZ,VA,VC,VE,VG,VN,VU,WF,WS,XK,YE,YT,ZA,ZM,ZW".split(",");
const storefrontOrigin = "https://loststore.github.io";
const flatShippingAmount = 500;
// Stripe's Clothing & Footwear code for apparel made for general use.
const apparelTaxCode = "txcd_30011000";
const shippingTaxCode = "txcd_92010001";
const validSizes = new Set(["S", "M", "L", "XL", "2XL"]);

// Prices are authoritative here. Never use amounts submitted by the browser.
const catalog = {
  supreme: { name: "Hoodie & Sweatpants Set", unitAmount: 4995, colors: ["Black", "Grey", "Pink", "Sky blue", "Purple", "Brown", "Tan", "Navy", "Red", "Olive", "Dark green", "Orange"] },
  warmth: { name: "Men’s Warmth Set", unitAmount: 6995, colors: ["Black", "Navy", "Stone", "Cocoa", "Olive", "Charcoal", "Cream"] },
  classic: { name: "Classic Casual Men Set", unitAmount: 6995, colors: ["Black", "Burgundy", "Brown", "Grey", "Navy", "Olive", "Sand", "Slate"] },
  complete: { name: "Complete Winter Set", unitAmount: 7495, colors: ["Black", "Grey", "Sand", "Navy", "Olive"] },
  essential: { name: "5-Piece Puffer Set", unitAmount: 8495, colors: ["Grey", "Black", "White", "Navy", "Forest", "Beige", "Red"] },
  fleece: { name: "Fleece Tracksuit Winter Set", unitAmount: 7995, colors: ["White", "Grey", "Cream", "Orange", "Red", "Navy", "Black", "Brown", "Yellow", "Mint", "Pink", "Lilac", "Sky blue"] },
  premium: { name: "Urban Comfort Collection", unitAmount: 7995, colors: ["Red + black", "Navy + white", "Brown", "Olive", "White", "Black"] },
  rl: { name: "Timeless Comfort Set", unitAmount: 6495, colors: ["Sand", "Grey", "Navy", "Green", "Red", "Black"] },
};

function stripeClient() {
  return new Stripe(stripeSecretKey.value());
}

function sendJson(res, status, body) {
  res.status(status).set("Content-Type", "application/json").send(body);
}

exports.createCheckoutSession = onRequest({
  region: "europe-west1",
  secrets: [stripeSecretKey],
  cors: [storefrontOrigin],
}, async (req, res) => {
  if (req.method !== "POST") return sendJson(res, 405, { error: "Method not allowed." });

  const inputItems = req.body?.items;
  if (!Array.isArray(inputItems) || inputItems.length < 1 || inputItems.length > 50) {
    return sendJson(res, 400, { error: "Your bag could not be validated." });
  }

  const aggregated = new Map();
  let totalQuantity = 0;
  for (const item of inputItems) {
    const product = catalog[item?.productId];
    const quantity = Number(item?.quantity);
    if (!product || !product.colors.includes(item?.color) || !validSizes.has(item?.size) || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      return sendJson(res, 400, { error: "Your bag contains an invalid item. Refresh the page and try again." });
    }
    totalQuantity += quantity;
    if (totalQuantity > 50) return sendJson(res, 400, { error: "Your bag exceeds the maximum quantity allowed." });
    const key = `${item.productId}|${item.color}|${item.size}`;
    aggregated.set(key, (aggregated.get(key) || 0) + quantity);
  }

  const lineItems = [...aggregated.entries()].map(([key, quantity]) => {
    const [productId, color, size] = key.split("|");
    const product = catalog[productId];
    return {
      quantity,
      price_data: {
        currency: "eur",
        unit_amount: product.unitAmount,
        // Let Stripe Tax apply this account's configured default behavior.
        product_data: {
          name: product.name,
          description: `${color} · Size ${size}`,
          tax_code: apparelTaxCode,
          metadata: { product_id: productId, color, size },
        },
      },
    };
  });
  try {
    const session = await stripeClient().checkout.sessions.create({
      mode: "payment",
      integration_identifier: "loststore_web_qvnraksm",
      line_items: lineItems,
      automatic_tax: { enabled: true },
      shipping_address_collection: { allowed_countries: worldwideShippingCountries },
      shipping_options: [{
        shipping_rate_data: {
          type: "fixed_amount",
          display_name: "Worldwide standard shipping",
          fixed_amount: { amount: flatShippingAmount, currency: "eur" },
          tax_code: shippingTaxCode,
        },
      }],
      success_url: `${storefrontOrigin}/loststore/checkout-success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${storefrontOrigin}/loststore/?checkout=cancelled#shop`,
      metadata: { cart_version: "1" },
    });
    return sendJson(res, 200, { url: session.url });
  } catch (error) {
    console.error("Stripe Checkout session creation failed", error.message);
    return sendJson(res, 502, { error: "Secure checkout could not be started. Please try again." });
  }
});

exports.stripeWebhook = onRequest({
  region: "europe-west1",
  secrets: [stripeSecretKey, stripeWebhookSecret],
}, async (req, res) => {
  if (req.method !== "POST") return res.status(405).send("Method not allowed.");
  let event;
  try {
    event = stripeClient().webhooks.constructEvent(req.rawBody, req.get("stripe-signature"), stripeWebhookSecret.value());
  } catch (error) {
    console.warn("Rejected Stripe webhook signature", error.message);
    return res.status(400).send("Invalid webhook signature.");
  }

  const session = event.data.object;
  if (["checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed"].includes(event.type)) {
    const paid = event.type === "checkout.session.async_payment_succeeded" || (event.type === "checkout.session.completed" && session.payment_status === "paid");
    const status = event.type === "checkout.session.async_payment_failed" ? "payment_failed" : paid ? "paid" : "payment_pending";
    try {
      const stripe = stripeClient();
      const lineItems = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100 });
      const orderRef = db.collection("stripeOrders").doc(session.id);
      await db.runTransaction(async (transaction) => {
        const existing = await transaction.get(orderRef);
        const previousStatus = existing.data()?.paymentStatus;
        const finalStatus = previousStatus === "paid" ? "paid" : status;
        transaction.set(orderRef, {
          checkoutSessionId: session.id,
          paymentIntentId: session.payment_intent || null,
          paymentStatus: finalStatus,
          currency: session.currency || "eur",
          amountSubtotal: session.amount_subtotal ?? null,
          amountTotal: session.amount_total ?? null,
          customerEmail: session.customer_details?.email || null,
          customerName: session.customer_details?.name || null,
          shippingDetails: session.shipping_details || null,
          items: lineItems.data.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            amountSubtotal: item.amount_subtotal,
            amountTotal: item.amount_total,
            currency: item.currency,
          })),
          updatedAt: FieldValue.serverTimestamp(),
          ...(existing.exists ? {} : { createdAt: FieldValue.serverTimestamp() }),
        }, { merge: true });
      });
    } catch (error) {
      console.error("Could not store Stripe order", session.id, error.message);
      return res.status(500).send("Order record could not be saved.");
    }
  }
  return res.status(200).json({ received: true });
});
