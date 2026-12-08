import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Field from "../components/Field";
import { useAuth } from "../context/AuthContext";
import { validateName, validateEmail, validatePhone, validatePassword, validateConfirm } from "../utils/validators";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [touched, setTouched] = useState({});
  const [serverError, setServerError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Phone is required at signup (unlike the profile page, where it's optional):
  // it's how a buyer reaches this person on WhatsApp once a request is accepted.
  const validatePhoneRequired = (value) => {
    if (!value || !value.trim()) return "Phone number is required";
    return validatePhone(value);
  };

  const errors = {
    name: validateName(form.name),
    email: validateEmail(form.email),
    phone: validatePhoneRequired(form.phone),
    password: validatePassword(form.password),
    confirm: validateConfirm(form.password, form.confirm),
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
    setTouched({ name: true, email: true, phone: true, password: true, confirm: true });
    if (hasErrors || isSubmitting) return;
    setIsSubmitting(true);
    setServerError("");
    try {
      const result = await register(form);
      if (!result.ok) {
        setServerError(result.error || "We couldn't create your account. Please try again.");
        return;
      }
      navigate("/profile");
    } catch (error) {
      setServerError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="login-page register-page" aria-label="Create your UniTrade account">
      <div className="login-shell register-shell">
        <aside className="login-showcase register-showcase">
          <div className="login-showcase-glow login-glow-one" />
          <div className="login-showcase-glow login-glow-two" />
          <Link to="/" className="login-brand" aria-label="UniTrade home">
            <span className="login-brand-mark">U</span>
            <span>Uni<span>Trade</span></span>
          </Link>
          <div className="login-showcase-copy">
            <span className="login-eyebrow"><span className="login-eyebrow-dot" /> YOUR CAMPUS MARKETPLACE</span>
            <h1>Your campus.<br />Your <em>community.</em></h1>
            <p>Create your free account and discover a smarter way to buy, sell, and exchange with students around you.</p>
          </div>
          <div className="login-art" aria-hidden="true">
            <div className="login-art-orbit orbit-one" />
            <div className="login-art-orbit orbit-two" />
            <div className="login-art-card art-card-back">
              <span className="art-card-tag">JOIN THE COMMUNITY</span>
              <div className="art-product art-product-book"><span>✦</span></div>
              <div className="art-lines"><i /><i /><b /></div>
            </div>
            <div className="login-art-card art-card-front">
              <div className="art-product art-product-headphones"><span>◖</span></div>
              <div className="art-card-details"><b>Your next great find.</b><small>Starts with one account</small></div>
              <span className="art-sparkle sparkle-one">✦</span>
              <span className="art-sparkle sparkle-two">✧</span>
            </div>
            <div className="login-floating-pill"><span>✦</span> Make campus life easier</div>
          </div>
          <div className="login-showcase-footer">
            <span>Buy · Sell · Exchange</span><span className="login-footer-dot" /><span>All in one place</span>
          </div>
        </aside>

        <div className="login-form-panel register-form-panel">
          <div className="login-form-topline">
            <span>GET STARTED</span>
            <span className="login-secure-note"><span>♢</span> Your account, your campus</span>
          </div>
          <div className="login-form-content register-form-content">
            <div className="login-heading-icon" aria-hidden="true">✦</div>
            <h2>Create your account</h2>
            <p className="login-intro">Join your student marketplace and get started today.</p>
            {serverError && <div className="login-alert" role="alert"><span className="login-alert-icon">!</span><span>{serverError}</span></div>}
            <form className="login-form register-form" onSubmit={handleSubmit} noValidate>
              <Field label="Full name" name="name" value={form.name} onChange={handleChange} onBlur={handleBlur} error={show("name")} placeholder="Your full name" />
              <Field label="University email" name="email" type="email" value={form.email} onChange={handleChange} onBlur={handleBlur} error={show("email")} placeholder="you@university.edu" />

              <Field
                label="Phone number"
                name="phone"
                type="tel"
                value={form.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                error={show("phone")}
                placeholder="01012345678"
              />
              <p className="login-field-hint" style={{ margin: "-10px 0 14px", fontSize: "13px", color: "#64748b" }}>
                Preferably your WhatsApp number — buyers will use it to contact you after a purchase request is accepted.
              </p>

              <div className="login-password-field">
                <Field label="Password" name="password" type={showPassword ? "text" : "password"} value={form.password} onChange={handleChange} onBlur={handleBlur} error={show("password")} placeholder="At least 6 characters" />
                <button type="button" className="login-password-toggle" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? "Hide" : "Show"}</button>
              </div>
              <div className="login-password-field">
                <Field label="Confirm password" name="confirm" type={showConfirm ? "text" : "password"} value={form.confirm} onChange={handleChange} onBlur={handleBlur} error={show("confirm")} placeholder="Enter your password again" />
                <button type="button" className="login-password-toggle" onClick={() => setShowConfirm((visible) => !visible)} aria-label={showConfirm ? "Hide confirmation" : "Show confirmation"} aria-pressed={showConfirm}>{showConfirm ? "Hide" : "Show"}</button>
              </div>
              <button type="submit" className="login-submit register-submit" disabled={isSubmitting}>
                {isSubmitting ? <><span className="login-spinner" /> Creating your account...</> : <>Create account <span aria-hidden="true">→</span></>}
              </button>
            </form>
            <div className="login-divider"><span>ALREADY A MEMBER?</span></div>
            <p className="login-signup-prompt">Welcome back <Link to="/login">Sign in <span aria-hidden="true">↗</span></Link></p>
          </div>
          <div className="login-form-footer"><span>© {new Date().getFullYear()} UniTrade</span><span>Built for students, by students.</span></div>
        </div>
      </div>
    </section>
  );
}
