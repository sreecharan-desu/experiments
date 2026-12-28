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

const EyeIcon = ({ show }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
    {!show && <line x1="1" y1="1" x2="23" y2="23"/>}
  </svg>
);

const Field = ({ label, name, id, type = "text", placeholder, value, onChange, error }) => (
  <div className="vs-auth-field">
    <label htmlFor={id || name} className="vs-auth-label">{label}</label>
    <input
      id={id || name}
      type={type}
      name={name}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      className={`vs-auth-input${error ? " is-error" : ""}`}
      autoComplete={type === "password" ? "current-password" : type === "email" ? "email" : "name"}
    />
    {error && <p className="vs-auth-error" role="alert">{error}</p>}
  </div>
);

export default function Signup() {
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [form, setForm] = useState({ firstName: "", middleName: "", lastName: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [focusedField, setFocusedField] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const navigate = useNavigate();

  const validate = () => {
    const e = {};
    if (!form.firstName.trim()) e.firstName = "First name is required";
    if (!form.lastName.trim()) e.lastName = "Last name is required";
    
    // Check for valid email with proper domain
    const emailRegex = /^[^\s@]+@(gmail\.com|yahoo\.com|outlook\.com|hotmail\.com|icloud\.com|aol\.com|protonmail\.com|zoho\.com)$/i;
    if (!form.email.includes("@")) {
      e.email = "Enter a valid email";
    } else if (!emailRegex.test(form.email)) {
      e.email = "Please use Gmail, Yahoo, Outlook, Hotmail, iCloud, AOL, ProtonMail, or Zoho";
    }
    
    if (form.password.length < 6) e.password = "At least 6 characters";
    if (form.password !== form.confirm) e.confirm = "Passwords don't match";
    return e;
  };

  const handleInputChange = useCallback((name, value) => {
    setForm(prev => ({ ...prev, [name]: value }));
    // Clear error for this field if it exists
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: "" }));
    }
  }, [errors]);

  const handleFocus = useCallback((name) => {
    setFocusedField(name);
  }, []);

  const handleBlur = useCallback((name) => {
    setFocusedField(null);
  }, []);

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    
    setIsLoading(true);
    setSuccessMessage("");
    
    try {
      const response = await fetch(`${API_URL}/api/auth/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: form.firstName,
          middleName: form.middleName,
          lastName: form.lastName,
          email: form.email,
          password: form.password,
          confirm: form.confirm,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrors({ submit: data.message || "Registration failed" });
        setIsLoading(false);
        return;
      }

      // Success - store token and redirect
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      
      setSuccessMessage("Account created successfully! Redirecting...");
      
      setTimeout(() => {
        navigate("/dashboard", { replace: true });
      }, 2000);
    } catch (error) {
      console.error("Signup error:", error);
      setErrors({ submit: "An error occurred. Please try again." });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="vs-auth-page">
      <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:wght@400;500;600&display=swap" rel="stylesheet" />

      <div className="vs-auth-card">
        <BrandLogo />

        <h2 style={{ textAlign: "center", fontSize: "15px", color: "#6b7280", fontWeight: 400, marginBottom: "28px", marginTop: 0 }}>
          Create your account to get started
        </h2>

        {/* Google button */}
        <button
          onClick={() => window.location.href = GOOGLE_AUTH_URL}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "10px",
            padding: "11px",
            border: "1.5px solid #d1d5db",
            borderRadius: "8px",
            background: "#fff",
            fontSize: "14px",
            fontWeight: 500,
            color: "#374151",
            cursor: "pointer",
            marginBottom: "16px",
            transition: "background 0.15s",
          }}
          onMouseEnter={e => (e.currentTarget.style.background = "#f9fafb")}
          onMouseLeave={e => (e.currentTarget.style.background = "#fff")}
        >
          <GoogleIcon /> Continue with Google
        </button>

        {/* Divider */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
          <div style={{ flex: 1, height: "1px", background: "#e5e7eb" }} />
          <span style={{ fontSize: "12px", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.5px" }}>or</span>
          <div style={{ flex: 1, height: "1px", background: "#e5e7eb" }} />
        </div>

        {/* Toggle email form */}
        {!showEmailForm ? (
          <button
            onClick={() => setShowEmailForm(true)}
            style={{
              width: "100%",
              padding: "12px",
              background: "#16a34a",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer",
              marginBottom: "12px",
              letterSpacing: "0.3px",
              transition: "background 0.15s",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "#15803d")}
            onMouseLeave={e => (e.currentTarget.style.background = "#16a34a")}
          >
            Sign up with Email
          </button>
        ) : (
          <>
            <button
              onClick={() => setShowEmailForm(false)}
              style={{
                width: "100%",
                padding: "12px",
                background: "#16a34a",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
                marginBottom: "16px",
              }}
            >
              Hide email sign-up
            </button>

            <p style={{ textAlign: "center", fontSize: "13px", color: "#9ca3af", marginBottom: "16px" }}></p>
                
            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
                First Name *
              </label>
              <input
                type="text"
                placeholder="Your first name"
                value={form.firstName}
                onChange={(e) => handleInputChange("firstName", e.target.value)}
                onFocus={() => handleFocus("firstName")}
                onBlur={() => handleBlur("firstName")}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: errors.firstName ? "1.5px solid #111111" : focusedField === "firstName" ? "1.5px solid #16a34a" : "1.5px solid #d1d5db",
                  borderRadius: "8px",
                  fontSize: "14px",
                  color: "#111827",
                  outline: "none",
                  boxSizing: "border-box",
                  background: "#fff",
                  transition: "border 0.15s",
                  cursor: "text",
                }}
                autoComplete="given-name"
              />
              {errors.firstName && <p style={{ color: "#111111", fontSize: "12px", marginTop: "4px" }}>{errors.firstName}</p>}
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
                Middle Name
              </label>
              <input
                type="text"
                placeholder="Your middle name (optional)"
                value={form.middleName}
                onChange={(e) => handleInputChange("middleName", e.target.value)}
                onFocus={() => handleFocus("middleName")}
                onBlur={() => handleBlur("middleName")}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: errors.middleName ? "1.5px solid #111111" : focusedField === "middleName" ? "1.5px solid #16a34a" : "1.5px solid #d1d5db",
                  borderRadius: "8px",
                  fontSize: "14px",
                  color: "#111827",
                  outline: "none",
                  boxSizing: "border-box",
                  background: "#fff",
                  transition: "border 0.15s",
                  cursor: "text",
                }}
                autoComplete="additional-name"
              />
              {errors.middleName && <p style={{ color: "#111111", fontSize: "12px", marginTop: "4px" }}>{errors.middleName}</p>}
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
                Last Name *
              </label>
              <input
                type="text"
                placeholder="Your last name"
                value={form.lastName}
                onChange={(e) => handleInputChange("lastName", e.target.value)}
                onFocus={() => handleFocus("lastName")}
                onBlur={() => handleBlur("lastName")}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: errors.lastName ? "1.5px solid #111111" : focusedField === "lastName" ? "1.5px solid #16a34a" : "1.5px solid #d1d5db",
                  borderRadius: "8px",
                  fontSize: "14px",
                  color: "#111827",
                  outline: "none",
                  boxSizing: "border-box",
                  background: "#fff",
                  transition: "border 0.15s",
                  cursor: "text",
                }}
                autoComplete="family-name"
              />
              {errors.lastName && <p style={{ color: "#111111", fontSize: "12px", marginTop: "4px" }}>{errors.lastName}</p>}
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
                Email
              </label>
              <input
                type="email"
                placeholder="your@email.com"
                value={form.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                onFocus={() => handleFocus("email")}
                onBlur={() => handleBlur("email")}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: errors.email ? "1.5px solid #111111" : focusedField === "email" ? "1.5px solid #16a34a" : "1.5px solid #d1d5db",
                  borderRadius: "8px",
                  fontSize: "14px",
                  color: "#111827",
                  outline: "none",
                  boxSizing: "border-box",
                  background: "#fff",
                  transition: "border 0.15s",
                  cursor: "text",
                }}
                autoComplete="email"
              />
              {errors.email && <p style={{ color: "#111111", fontSize: "12px", marginTop: "4px" }}>{errors.email}</p>}
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
                Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={(e) => handleInputChange("password", e.target.value)}
                  onFocus={() => handleFocus("password")}
                  onBlur={() => handleBlur("password")}
                  style={{
                    width: "100%",
                    padding: "10px 40px 10px 12px",
                    border: errors.password ? "1.5px solid #111111" : focusedField === "password" ? "1.5px solid #16a34a" : "1.5px solid #d1d5db",
                    borderRadius: "8px",
                    fontSize: "14px",
                    color: "#111827",
                    outline: "none",
                    boxSizing: "border-box",
                    background: "#fff",
                    transition: "border 0.15s",
                    cursor: "text",
                  }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "4px",
                    color: "#6b7280",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <EyeIcon show={showPassword} />
                </button>
              </div>
              {errors.password && <p style={{ color: "#111111", fontSize: "12px", marginTop: "4px" }}>{errors.password}</p>}
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: 500, color: "#374151", marginBottom: "5px" }}>
                Confirm Password
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Re-enter your password"
                  value={form.confirm}
                  onChange={(e) => handleInputChange("confirm", e.target.value)}
                  onFocus={() => handleFocus("confirm")}
                  onBlur={() => handleBlur("confirm")}
                  style={{
                    width: "100%",
                    padding: "10px 40px 10px 12px",
                    border: errors.confirm ? "1.5px solid #111111" : focusedField === "confirm" ? "1.5px solid #16a34a" : "1.5px solid #d1d5db",
                    borderRadius: "8px",
                    fontSize: "14px",
                    color: "#111827",
                    outline: "none",
                    boxSizing: "border-box",
                    background: "#fff",
                    transition: "border 0.15s",
                    cursor: "text",
                  }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "4px",
                    color: "#6b7280",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <EyeIcon show={showConfirmPassword} />
                </button>
              </div>
              {errors.confirm && <p style={{ color: "#111111", fontSize: "12px", marginTop: "4px" }}>{errors.confirm}</p>}
            </div>

            <button
              onClick={handleSubmit}
              disabled={isLoading}
              style={{
                width: "100%",
                padding: "12px",
                background: isLoading ? "#9ca3af" : "#16a34a",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                fontSize: "14px",
                fontWeight: 600,
                cursor: isLoading ? "not-allowed" : "pointer",
                marginTop: "4px",
                transition: "background 0.15s",
                opacity: isLoading ? 0.7 : 1,
              }}
              onMouseEnter={e => !isLoading && (e.currentTarget.style.background = "#15803d")}
              onMouseLeave={e => !isLoading && (e.currentTarget.style.background = "#16a34a")}
            >
              {isLoading ? "Creating account..." : "Sign up with Email"}
            </button>

            {successMessage && (
              <div style={{
                marginTop: "12px",
                padding: "12px",
                background: "#dcfce7",
                border: "1px solid #22c55e",
                borderRadius: "8px",
                color: "#166534",
                fontSize: "13px",
                textAlign: "center",
              }}>
                {successMessage}
              </div>
            )}

            {errors.submit && (
              <div style={{
                marginTop: "12px",
                padding: "12px",
                background: "#fee2e2",
                border: "1px solid #111111",
                borderRadius: "8px",
                color: "#991b1b",
                fontSize: "13px",
                textAlign: "center",
              }}>
                {errors.submit}
              </div>
            )}
          </>
        )}

        <div style={{
          textAlign: "center",
          marginTop: "16px",
          fontSize: "14px",
          color: "#6b7280",
        }}>
          Already have an account?{" "}
          <button
            onClick={() => navigate("/signin")}
            style={{
              background: "none",
              border: "none",
              color: "#16a34a",
              cursor: "pointer",
              textDecoration: "underline",
              fontSize: "14px",
            }}
          >
            Sign in
          </button>
        </div>

        <div style={{ borderTop: "1px solid #f3f4f6", paddingTop: "16px", textAlign: "center" }}>
          <a href="/" style={{ fontSize: "13px", color: "#6b7280", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "5px" }}>
            Back to home
          </a>
        </div>
      </div>

      <p style={{
        position: "fixed", bottom: "16px",
        textAlign: "center", fontSize: "11px", color: "#9ca3af",
        width: "100%", left: 0,
      }}>
        By continuing, you agree to SportRevive's Terms of Service and Privacy Policy.
      </p>
    </div>
  );
}
