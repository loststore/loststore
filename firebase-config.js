// Firebase web app settings are public client configuration, not private keys.
// Never place a Google OAuth client secret or service-account key in this file.
window.LOSTSTORE_FIREBASE_CONFIG = {
  apiKey: "AIzaSyD97tCYXyt3OwW_cUK5svJpw25agOa5bRM",
  authDomain: "loststore-70c05.firebaseapp.com",
  projectId: "loststore-70c05",
  storageBucket: "loststore-70c05.firebasestorage.app",
  messagingSenderId: "975430280499",
  appId: "1:975430280499:web:15ec393f0bbb055c37ca46",
  measurementId: "G-4JMNY68MK2"
};

// Set after deploying the Firebase checkout function; this is a public endpoint URL.
window.LOSTSTORE_CHECKOUT_ENDPOINT = "https://europe-west1-loststore-70c05.cloudfunctions.net/createCheckoutSession";

// Set to true only after Firebase Functions and the matching Stripe secrets are deployed.
window.LOSTSTORE_CHECKOUT_READY = false;
