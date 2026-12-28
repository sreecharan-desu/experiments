import admin from "firebase-admin";
import { readFileSync } from "fs";
import { join } from "path";

/**
 * Initialize Firebase Admin once. In production, set FIREBASE_SERVICE_ACCOUNT
 * to the full JSON string of your service account key (e.g. in Vercel env).
 */
function loadServiceAccount(): admin.ServiceAccount | null {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (serviceAccountJson) {
    try {
      return JSON.parse(serviceAccountJson) as admin.ServiceAccount;
    } catch (e) {
      console.error("Firebase Admin: invalid FIREBASE_SERVICE_ACCOUNT JSON", e);
    }
  }

  if (process.env.NODE_ENV !== "production") {
    try {
      const filePath = join(process.cwd(), "firebase-service-account.json");
      return JSON.parse(readFileSync(filePath, "utf8")) as admin.ServiceAccount;
    } catch {
      // Local file optional when using application default credentials
    }
  }

  return null;
}

function getFirebaseAdmin() {
  if (admin.apps.length > 0) return admin;

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const serviceAccount = loadServiceAccount();

  if (serviceAccount) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId,
    });
  } else {
    admin.initializeApp({ projectId });
  }

  return admin;
}

export const firebaseAdmin = getFirebaseAdmin();
