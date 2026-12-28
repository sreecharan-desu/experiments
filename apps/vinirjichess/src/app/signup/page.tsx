import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create an Vinirji Chess account to play, train, and join your team.",
};

export default function SignupPage() {
  return <AuthPage mode="signup" />;
}
