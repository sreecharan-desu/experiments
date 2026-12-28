import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata: Metadata = {
  title: "Log in",
  description: "Sign in to Vinirji Chess to play, train, and join your team.",
};

export default function LoginPage() {
  return <AuthPage mode="login" />;
}
