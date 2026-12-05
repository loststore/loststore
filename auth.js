import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const config = window.LOSTSTORE_FIREBASE_CONFIG || {};
const fields = ["apiKey", "authDomain", "projectId", "appId"];
const configured = fields.every((key) => typeof config[key] === "string" && config[key].trim());
const status = document.querySelector("#accountStatus");
const googleButton = document.querySelector("#googleButton");
const identity = document.querySelector("#accountIdentity");
const signOutButton = document.querySelector("#accountSignout");

function setStatus(message) {
  if (status) status.textContent = message;
}
function showUser(user) {
  if (!identity || !googleButton || !signOutButton) return;
  identity.hidden = !user;
  googleButton.hidden = Boolean(user);
  signOutButton.hidden = !user;
  if (!user) {
    setStatus("Google sign-in is connected. Choose an account to continue.");
    return;
  }
  document.querySelector("#accountName").textContent = user.displayName || "Google account";
  document.querySelector("#accountEmail").textContent = user.email || "";
  const avatar = document.querySelector("#accountAvatar");
  if (user.photoURL) avatar.src = user.photoURL;
  else avatar.removeAttribute("src");
  setStatus("You are signed in with Google. Checkout still needs to be connected.");
}

if (!configured) {
  setStatus("Google sign-in is prepared, but not active yet. Add the Firebase web app settings to firebase-config.js and enable Google in Firebase Authentication.");
  window.googleSignIn = () => setStatus("To activate sign-in: create a Firebase project, add a web app, enable Google as a provider, then fill in firebase-config.js.");
  window.signOutGoogle = () => setStatus("Google sign-in is not connected.");
} else {
  try {
    const app = initializeApp(config);
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    onAuthStateChanged(auth, showUser);
    getRedirectResult(auth).catch((error) => {
      if (error?.code) setStatus("Google sign-in could not finish (" + error.code + "). Check Firebase's authorized domains and try again.");
    });
    window.googleSignIn = async () => {
      setStatus("Connecting securely to Google…");
      try {
        if (window.matchMedia("(max-width: 760px)").matches) {
          await signInWithRedirect(auth, provider);
        } else {
          await signInWithPopup(auth, provider);
        }
      } catch (error) {
        const messages = {
          "auth/popup-closed-by-user": "The sign-in window was closed before finishing.",
          "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups and try again.",
          "auth/unauthorized-domain": "This website domain is not authorized in Firebase Authentication yet."
        };
        setStatus(messages[error?.code] || "Google sign-in failed. Check Firebase settings and try again.");
      }
    };
    window.signOutGoogle = async () => {
      try {
        await signOut(auth);
        setStatus("You have signed out.");
      } catch {
        setStatus("Sign-out failed. Please try again.");
      }
    };
  } catch {
    setStatus("Firebase settings could not be loaded. Check the web app configuration and refresh.");
  }
}
