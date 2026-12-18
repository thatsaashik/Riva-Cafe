import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import RivaLogo from "./RivaLogo";
import api from "../api";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function validate() {
    const next = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      next.email = "Email is required";
    } else if (!EMAIL_RE.test(trimmedEmail)) {
      next.email = "Enter a valid email address";
    }
    if (!password) {
      next.password = "Password is required";
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!validate()) return;
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", {
        email: email.trim(),
        password,
      });
      localStorage.setItem("cafe_token", data.token);
      onLogin(data.user);
    } catch (err) {
      setError(err.response?.data?.message || "Could not log in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login card" onSubmit={submit} noValidate>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <RivaLogo size={56} />
        </div>
        <h1>
          Riva <span style={{ color: "#d97706" }}>Cafe</span>
        </h1>
        <p className="muted">Sign in to your private owner counter</p>
        <label>
          Email
          <input
            type="email"
            className={fieldErrors.email ? "input-invalid" : ""}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: "" }));
            }}
            placeholder="Enter admin email"
            autoComplete="email"
          />
          {fieldErrors.email && (
            <span className="field-error">{fieldErrors.email}</span>
          )}
        </label>
        <label>
          Password
          <div className="password-field">
            <input
              type={showPassword ? "text" : "password"}
              className={fieldErrors.password ? "input-invalid" : ""}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password)
                  setFieldErrors((p) => ({ ...p, password: "" }));
              }}
              placeholder="Enter password"
              autoComplete="current-password"
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {fieldErrors.password && (
            <span className="field-error">{fieldErrors.password}</span>
          )}
        </label>
        {error && <p className="error">{error}</p>}
        <button className="primary full" disabled={loading}>
          {loading ? "Signing in..." : "Login"}
        </button>
      </form>
    </div>
  );
}
