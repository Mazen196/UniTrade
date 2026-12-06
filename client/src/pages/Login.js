import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Field from "../components/Field";
import { useAuth } from "../context/AuthContext";
import { validateEmail } from "../utils/validators";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [touched, setTouched] = useState({});
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const errors = {
    email: validateEmail(form.email),
    password: form.password ? "" : "Password is required",
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const handleChange = (e) => {
    setForm((current) => ({ ...current, [e.target.name]: e.target.value }));
    if (serverError) setServerError("");
  };
  const handleBlur = (e) => setTouched((current) => ({ ...current, [e.target.name]: true }));
  const show = (field) => (touched[field] ? errors[field] : "");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (hasErrors || isSubmitting) return;

    setIsSubmitting(true);
    setServerError("");
    try {
      const result = await login(form);
      if (!result.ok) {
        setServerError(result.error || "We couldn't sign you in. Please try again.");
        return;
      }
      navigate("/profile");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="login-page" aria-label="Sign in to UniTrade">
      <div className="login-shell">
        <aside className="login-showcase">
          <div className="login-showcase-glow login-glow-one" />
          <div className="login-showcase-glow login-glow-two" />
          <Link to="/" className="login-brand" aria-label="UniTrade home">
            <span className="login-brand-mark">U</span>
            <span>Uni<span>Trade</span></span>
          </Link>

          <div className="login-showcase-copy">
            <span className="login-eyebrow"><span className="login-eyebrow-dot" /> YOUR CAMPUS MARKETPLACE</span>
            <h1>Good to see<br />you <em>again.</em></h1>
            <p>Find what you need. Give your unused things a new home. Trade smarter with your university community.</p>
          </div>

          <div className="login-art" aria-hidden="true">
            <div className="login-art-orbit orbit-one" />
            <div className="login-art-orbit orbit-two" />
            <div className="login-art-card art-card-back">
              <span className="art-card-tag">CAMPUS FINDS</span>
              <div className="art-product art-product-book"><span>✦</span></div>
              <div className="art-lines"><i /><i /><b /></div>
            </div>
            <div className="login-art-card art-card-front">
              <div className="art-product art-product-headphones"><span>◖</span></div>
              <div className="art-card-details"><b>Good finds. Great deals.</b><small>Made for campus life</small></div>
              <span className="art-sparkle sparkle-one">✦</span>
              <span className="art-sparkle sparkle-two">✧</span>
            </div>
            <div className="login-floating-pill"><span>✦</span> Your campus, connected</div>
          </div>

          <div className="login-showcase-footer">
            <span>Buy · Sell · Exchange</span>
            <span className="login-footer-dot" />
            <span>All in one place</span>
          </div>
        </aside>

        <div className="login-form-panel">
          <div className="login-form-topline">
            <span>WELCOME BACK</span>
            <span className="login-secure-note"><span>♢</span> Secure sign in</span>
          </div>

          <div className="login-form-content">
            <div className="login-heading-icon" aria-hidden="true">↗</div>
            <h2>Welcome back!</h2>
            <p className="login-intro">Sign in to pick up right where you left off.</p>

            {serverError && (
              <div className="login-alert" role="alert">
                <span className="login-alert-icon">!</span>
                <span>{serverError}</span>
              </div>
            )}

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <Field
                label="University email"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                onBlur={handleBlur}
                error={show("email")}
                placeholder="you@university.edu"
              />

              <div className="login-password-field">
                <Field
                  label="Password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={show("password")}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <button type="submit" className="login-submit" disabled={isSubmitting}>
                {isSubmitting ? <><span className="login-spinner" /> Signing you in...</> : <>Sign in <span aria-hidden="true">→</span></>}
              </button>
            </form>

            <div className="login-divider"><span>NEW TO UNITRADE?</span></div>
            <p className="login-signup-prompt">Join your campus community <Link to="/register">Create an account <span aria-hidden="true">↗</span></Link></p>
          </div>

          <div className="login-form-footer">
            <span>© {new Date().getFullYear()} UniTrade</span>
            <span>Built for students, by students.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
