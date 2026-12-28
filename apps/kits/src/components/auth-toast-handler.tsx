"use client";

import { useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";
import { SESSION_LOGGED_OUT_KEY } from "@/lib/auth-toast";

export function AuthToastHandler() {
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_LOGGED_OUT_KEY)) {
      sessionStorage.removeItem(SESSION_LOGGED_OUT_KEY);
      toast("Session logged out", { position: "top-right" });
    }
  }, []);

  return (
    <Toaster
      position="top-right"
      toastOptions={{
        className: "text-sm font-medium",
      }}
    />
  );
}
