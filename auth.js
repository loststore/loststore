import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const config = window.LOSTSTORE_FIREBASE_CONFIG || {};
const fields = ["apiKey", "authDomain", "projectId", "appId"];
const configured = fields.every((key) => typeof config[key] === "string" && config[key].trim());
const status = document.querySelector("#accountStatus");
const googleButton = document.querySelector("#googleButton");
const authOptions = document.querySelector("#authOptions");
const identity = document.querySelector("#accountIdentity");
const signOutButton = document.querySelector("#accountSignout");
const emailInput = document.querySelector("#accountEmailInput");
const passwordInput = document.querySelector("#accountPasswordInput");
const emailSubmitButton = document.querySelector("#emailSubmitButton");
const modeToggle = document.querySelector("#authModeToggle");
const passwordResetButton = document.querySelector("#passwordResetButton");
let emailMode = "signin";
let authInstance = null;
let isBusy = false;

function setStatus(message) {
  if (status) status.textContent = message;
}

function setBusy(value) {
  isBusy = value;
  [googleButton, emailSubmitButton, modeToggle, passwordResetButton, signOutButton]
    .filter(Boolean)
    .forEach((button) => { button.disabled = value; });
}

function updateEmailMode() {
  if (!emailSubmitButton || !modeToggle) return;
  emailSubmitButton.textContent = emailMode === "signup" ? "Create account" : "Sign in with email";
  modeToggle.textContent = emailMode === "signup"
    ? "Already have an account? Sign in"
    : "New here? Create an account";
  if (passwordResetButton) passwordResetButton.hidden = emailMode === "signup";
  if (passwordInput) passwordInput.autocomplete = emailMode === "signup" ? "new-password" : "current-password";
}

function friendlyError(error, action) {
  const messages = {
    "auth/account-exists-with-different-credential": "This email already uses another sign-in method. Try the method you used before.",
    "auth/email-already-in-use": "An account already uses this email. Switch to sign in instead.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/weak-password": "Choose a stronger password with at least 6 characters.",
    "auth/invalid-credential": "The email or password is incorrect.",
    "auth/user-not-found": "The email or password is incorrect.",
    "auth/wrong-password": "The email or password is incorrect.",
    "auth/operation-not-allowed": "This sign-in method is not enabled in Firebase yet.",
    "auth/unauthorized-domain": "This website domain is not authorized in Firebase Authentication yet.",
    "auth/too-many-requests": "Too many attempts. Wait a little and try again.",
    "auth/popup-closed-by-user": "The Google sign-in window was closed before finishing.",
    "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups and try again.",
    "auth/network-request-failed": "The connection failed. Check your internet and try again."
  };
  if (error?.code === "auth/weak-password" && action === "reset") {
    return "Choose a stronger password after opening the reset link in your email.";
  }
  return messages[error?.code] || "Sign-in could not be completed. Check your details and Firebase settings, then try again.";
}

function showUser(user) {
  if (!identity || !authOptions || !signOutButton) return;
  identity.hidden = !user;
  authOptions.hidden = Boolean(user);
  signOutButton.hidden = !user;
  if (!user) {
    setStatus("Sign in with Google or use your email and password.");
    return;
  }
  document.querySelector("#accountName").textContent = user.displayName || user.email || "Your account";
  document.querySelector("#accountEmail").textContent = user.email || "";
  const avatar = document.querySelector("#accountAvatar");
  if (user.photoURL) avatar.src = user.photoURL;
  else avatar.removeAttribute("src");
  const usesEmailPassword = user.providerData.some((provider) => provider.providerId === "password");
  setStatus(usesEmailPassword && !user.emailVerified
    ? "You are signed in. Check your email to verify your address."
    : "You are signed in. Checkout still needs to be connected.");
}

updateEmailMode();

if (!configured) {
  setStatus("Account sign-in is ready in the site, but Firebase still needs to be connected and its sign-in methods enabled.");
  window.googleSignIn = () => setStatus("Google sign-in will work after the Firebase project and Google provider are enabled.");
  window.handleEmailAuth = (event) => {
    event?.preventDefault();
    setStatus("Email accounts will work after the Firebase project and Email/Password provider are enabled.");
    return false;
  };
  window.toggleEmailAuthMode = () => {
    emailMode = emailMode === "signin" ? "signup" : "signin";
    updateEmailMode();
  };
  window.resetAccountPassword = () => setStatus("Password reset will be available after Firebase is connected.");
  window.signOutAccount = () => setStatus("No account is connected yet.");
} else {
  try {
    const app = initializeApp(config);
    const auth = getAuth(app);
    authInstance = auth;
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    onAuthStateChanged(auth, showUser);
    window.googleSignIn = async () => {
      if (isBusy) return;
      setBusy(true);
      setStatus("Connecting securely to Google…");
      try {
        await signInWithPopup(auth, provider);
      } catch (error) {
        setStatus(friendlyError(error, "google"));
      } finally {
        setBusy(false);
      }
    };
    window.handleEmailAuth = async (event) => {
      event?.preventDefault();
      if (isBusy) return false;
      const email = emailInput?.value.trim();
      const password = passwordInput?.value;
      if (!email || !password) {
        setStatus("Enter your email and password to continue.");
        return false;
      }
      setBusy(true);
      try {
        if (emailMode === "signup") {
          const credential = await createUserWithEmailAndPassword(auth, email, password);
          try {
            await sendEmailVerification(credential.user);
            setStatus("Your account is ready. Check your inbox for an email verification link.");
          } catch {
            setStatus("Your account is ready, but the verification email could not be sent. You can try again later.");
          }
        } else {
          await signInWithEmailAndPassword(auth, email, password);
          setStatus("You are signed in. Checkout still needs to be connected.");
        }
      } catch (error) {
        setStatus(friendlyError(error, emailMode));
      } finally {
        setBusy(false);
      }
      return false;
    };
    window.toggleEmailAuthMode = () => {
      emailMode = emailMode === "signin" ? "signup" : "signin";
      if (passwordInput) passwordInput.value = "";
      updateEmailMode();
      setStatus(emailMode === "signup" ? "Create an account with your email and a password." : "Sign in with your email and password.");
    };
    window.resetAccountPassword = async () => {
      if (!authInstance) return;
      const email = emailInput?.value.trim();
      if (!email) {
        setStatus("Enter your email address first, then choose Forgot password.");
        emailInput?.focus();
        return;
      }
      setBusy(true);
      try {
        await sendPasswordResetEmail(auth, email);
        setStatus("If an account exists for that address, a password reset link has been sent.");
      } catch (error) {
        setStatus(friendlyError(error, "reset"));
      } finally {
        setBusy(false);
      }
    };
    window.signOutAccount = async () => {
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
