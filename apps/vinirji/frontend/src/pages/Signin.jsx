import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5001";
const GOOGLE_AUTH_URL = `${API_URL}/api/auth/google`;

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <circle cx="9" cy="9" r="8" stroke="#111111" strokeWidth="1.5" />
    <path d="M9 5v8M5 9h8" stroke="#111111" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const BrandLogo = () => (
  <div className="vs-auth-brand">
    <svg width="28" height="28" viewBox="0 0 26 26" fill="none" aria-hidden="true">
      <circle cx="13" cy="13" r="12" stroke="#1a1a1a" strokeWidth="2" />
      <circle cx="13" cy="13" r="6" fill="#1a1a1a" />
      <path d="M13 8v10M8 13h10" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
    <span className="vs-landing-logo-text">Vinirji</span>
  </div>
);

const EyeIcon = ({ show }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
    {!show && <line x1="1" y1="1" x2="23" y2="23"/>}
  </svg>
);

const Field = ({ label, type, name, id, placeholder, value, onChange, error, showToggle, onToggle }) => (
  <div className="vs-auth-field">
    <label htmlFor={id} className="vs-auth-label">
      {label}
    </label>
    <div className="vs-auth-input-wrap">
      <input
        id={id}
        type={type}
        name={name}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`vs-auth-input${error ? " is-error" : ""}`}
        style={{ paddingRight: showToggle ? "48px" : undefined }}
      />
      {showToggle && (
        <button
          type="button"
          onClick={onToggle}
          className="vs-auth-input-toggle"
          aria-label={type === "text" ? "Hide password" : "Show password"}
        >
          <EyeIcon show={type === "text"} />
        </button>
      )}
    </div>
    {error && <p className="vs-auth-error" role="alert">{error}</p>}
  </div>
);

export default function Signin() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();

  const handleInputChange = useCallback((name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }, [errors]);

  const validate = () => {
    const e = {};
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Invalid email format";
    if (!form.password) e.password = "Password is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        localStorage.setItem("token", data.token);
        navigate("/dashboard", { replace: true, state: { signedIn: true } });
      } else {
        setErrorMessage(data?.message || "Login failed");
      }
    } catch {
      setErrorMessage("Network error. Please try again.");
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
          Welcome back
        </h2>
        <p className="text-base text-slate-500 text-center mb-7">
          Sign in to your Vinirji account
        </p>

        <button
          type="button"
          onClick={() => { window.location.href = GOOGLE_AUTH_URL; }}
          className="w-full flex items-center justify-center gap-2.5 min-h-[44px] px-4 py-2.5 mb-4 border-[1.5px] border-slate-300 rounded-lg bg-white text-sm font-medium text-slate-700 cursor-pointer hover:bg-slate-50 transition-colors"
        >
          <GoogleIcon /> Continue with Google
        </button>

        {errorMessage && (
          <div className="vs-auth-banner-error" role="alert">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <Field
            id="signin-email"
            label="Email"
            type="email"
            name="email"
            placeholder="Enter your email"
            value={form.email}
            onChange={(ev) => handleInputChange("email", ev.target.value)}
            error={errors.email}
          />

          <Field
            id="signin-password"
            label="Password"
            type={showPassword ? "text" : "password"}
            name="password"
            placeholder="Enter your password"
            value={form.password}
            onChange={(ev) => handleInputChange("password", ev.target.value)}
            error={errors.password}
            showToggle
            onToggle={() => setShowPassword(!showPassword)}
          />

          <button
            type="submit"
            disabled={isLoading}
            className="w-full min-h-[48px] mt-2 px-4 py-3 border-0 rounded-lg text-base font-semibold text-white cursor-pointer transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed bg-[#16a34a] hover:bg-[#15803d]"
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="text-center mt-6 text-sm text-slate-500">
          Don&apos;t have an account?{" "}
          <button
            type="button"
            onClick={() => navigate("/signup")}
            className="border-0 bg-transparent text-[#16a34a] cursor-pointer underline text-sm"
          >
            Sign up
          </button>
        </div>

        <div className="text-center mt-4 text-sm text-slate-500">
          <button
            type="button"
            onClick={() => navigate("/forgot-password")}
            className="border-0 bg-transparent text-[#16a34a] cursor-pointer underline text-sm"
          >
            Forgot password?
          </button>
        </div>
      </div>
    </div>
  );
}
