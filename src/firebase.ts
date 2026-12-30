import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from "firebase/auth";
import { doc, getDocFromServer, getFirestore, type Firestore } from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

export const BOOTSTRAP_ADMIN_EMAIL = "kizitofahad665@gmail.com";

export const app: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);

// Always bind explicitly to the provisioned named database ID.
export const db: Firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const auth: Auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export function isBootstrapAdminUser(user: User | null | undefined): boolean {
  if (!user) return false;
  return (
    user.emailVerified === true &&
    typeof user.email === "string" &&
    user.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL
  );
}

export async function signInWithGoogle(): Promise<User> {
  if (typeof window === "undefined") {
    throw new Error("Sign-in is only available in the browser.");
  }
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFromFirebase(): Promise<void> {
  if (typeof window === "undefined") return;
  await signOut(auth);
}

let connectionTested = false;

export async function testFirestoreConnection(): Promise<boolean> {
  if (typeof window === "undefined" || connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, "meta", "seedStatus"));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes("offline")) {
      console.warn("Firestore client appears offline; using cached state.");
    }
    return false;
  }
}
