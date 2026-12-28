import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";

const BrandLogo = () => (
  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "32px", justifyContent: "center" }}>
    <svg width="28" height="28" viewBox="0 0 26 26" fill="none">
      <circle cx="13" cy="13" r="12" stroke="#1a1a1a" strokeWidth="2" />
      <circle cx="13" cy="13" r="6" fill="#1a1a1a" />
      <path d="M13 8v10M8 13h10" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
    <span style={{ fontFamily: "'Bebas Neue', 'Arial Black', sans-serif", fontSize: "22px", letterSpacing: "2px", color: "#1a1a1a", fontWeight: 700 }}>
      Vinirji
    </span>
  </div>
);

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Email is required");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError("Invalid email format");
      return;
    }
    setError("");
    setIsLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();
      if (response.ok) {
        setSuccess("If an account with that email exists, a password reset link has been sent.");
      } else {
        setError(data.message || "Failed to send reset email");
      }
    } catch (error) {
      setError("Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="vs-auth-page">
      <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />

      <div className="vs-auth-card">
        <BrandLogo />

        <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">
          Forgot Password
        </h2>
        <p className="text-base text-slate-500 text-center mb-8">
          Enter your email to reset your password
        </p>

        {error && (
          <div className="vs-auth-banner-error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 p-3 rounded-lg bg-green-50 border border-green-200 text-green-800 text-sm" role="status">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="vs-auth-field">
            <label htmlFor="forgot-email" className="vs-auth-label">
              Email
            </label>
            <input
              id="forgot-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="vs-auth-input"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[48px] mt-2 px-4 py-3 border-0 rounded-lg text-base font-semibold text-white cursor-pointer transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed bg-[#16a34a] hover:bg-[#15803d]"
          >
            {isLoading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <div className="text-center mt-6 text-sm text-slate-500">
          Remember your password?{" "}
          <button
            type="button"
            onClick={() => navigate("/signin")}
            className="border-0 bg-transparent text-[#16a34a] cursor-pointer underline text-sm"
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
}