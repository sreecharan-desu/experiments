// src/app/utils/authErrors.ts

import { ApiError } from "@/lib/apiClient";

export const getAuthErrorMessage = (error: unknown): string => {
    if (error instanceof ApiError) {
      if (error.status === 429) return "Too many reset requests. Try again in a few minutes.";
      return error.message;
    }

    const { code, message } = (error ?? {}) as { code?: string; message?: string };
  
    switch (code) {
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        return "User doesn't exist or email/password is wrong. Create new?";
      
      case "auth/email-already-in-use":
        return "This email is already registered. Try logging in.";
      
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      
      case "auth/weak-password":
        return "Password must be at least 6 characters.";
        
      case "auth/too-many-requests":
        return "Too many failed attempts. Please try again later.";

      case "auth/invalid-continue-uri":
      case "auth/unauthorized-continue-uri":
        return "This site isn’t allowed for verification links. Add it in Firebase Console → Authentication → Settings → Authorized domains.";
        
      case "auth/popup-closed-by-user":
        return "Sign-in popup was closed before completion.";

      case "auth/unauthorized-domain":
        return "This domain isn’t allowed for sign-in. Add it in Firebase Console → Authentication → Settings → Authorized domains.";

      case "auth/operation-not-allowed":
        return "Google sign-in is not enabled. Ask the project owner to turn it on in Firebase Console → Authentication → Sign-in method → Google.";

      case "auth/popup-blocked":
        return "Your browser blocked the sign-in popup. Allow popups for this site, or try again — we will redirect you to Google instead.";

      case "auth/internal-error":
        return "Google sign-in failed (server config). In Google Cloud Console → Credentials, open the Firebase web OAuth client and add http://localhost and http://localhost:3000 under Authorized JavaScript origins. Also check the Firebase API key is not restricted away from localhost.";
  
      default:
        // Fallback: clean up the raw Firebase message
        return message ? message.replace("Firebase: ", "") : "An unknown error occurred.";
    }
  };