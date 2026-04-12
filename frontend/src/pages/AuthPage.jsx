import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, useLocation, Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { Eye, EyeOff, Zap, ArrowRight } from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

function formatError(detail) {
  if (!detail) return "Something went wrong.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((e) => e?.msg || JSON.stringify(e)).join(" ");
  return String(detail);
}

export default function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, login, register } = useAuth();

  const isSignup = location.pathname === "/signup";
  const [mode, setMode] = useState(isSignup ? "signup" : "login");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState("");

  const [form, setForm] = useState({
    email: "", password: "", name: "", phone: "",
    referral_code: searchParams.get("ref") || "",
  });

  useEffect(() => {
    if (user) navigate("/dashboard");
  }, [user, navigate]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setForgotSuccess("");
    try {
      if (mode === "forgot") {
        const { data } = await axios.post(`${API}/auth/forgot-password`, { email: form.email });
        setForgotSuccess(data.message);
        setLoading(false);
        return;
      }
      if (mode === "login") {
        await login(form.email, form.password);
      } else {
        await register(form.email, form.password, form.name, form.phone, form.referral_code);
      }
      const from = location.state?.from?.pathname || "/dashboard";
      navigate(from, { replace: true });
    } catch (err) {
      setError(formatError(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen bg-[#050505] flex">
      {/* Left panel — decorative */}
      <div
        className="hidden lg:flex flex-1 relative overflow-hidden"
        style={{
          backgroundImage: `url(https://static.prod-images.emergentagent.com/jobs/602166bd-96b0-4af5-9289-c16fd8c822ae/images/006d8064775db9f20b9f9eb87d9f4b67c84fea798d1f405a9d9c4ce44cf861be.png)`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/80 to-transparent" />
        <div className="relative z-10 p-16 flex flex-col justify-between">
          <span className="font-heading text-2xl font-black tracking-tighter text-white">GLITCH</span>
          <div>
            <h2 className="font-heading text-4xl font-black uppercase tracking-tighter text-white leading-none mb-4">
              DESIGN YOUR<br /><span className="text-[#FF0055]">DRIP</span>
            </h2>
            <p className="text-[#A3A3A3] text-sm leading-relaxed max-w-xs">
              One prompt. Manufacturing-ready designs for sneakers, apparel, and caps. Powered by AI.
            </p>
          </div>
          <div className="flex gap-3">
            {["AI GENERATION", "PROOF OF DRIP", "GLITCH WALLET"].map((tag) => (
              <span key={tag} className="font-mono text-xs tracking-wider px-3 py-1.5 border border-[#262626] text-[#A3A3A3]">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-16">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2 mb-10 lg:hidden">
            <Zap size={20} className="text-[#FF0055]" />
            <span className="font-heading text-lg font-black tracking-tighter text-white">GLITCH</span>
          </div>

          <h1 className="font-heading text-3xl font-black uppercase tracking-tighter text-white mb-2">
            {mode === "login" ? "SIGN IN" : mode === "signup" ? "CREATE ACCOUNT" : "RESET PASSWORD"}
          </h1>
          <p className="text-[#A3A3A3] text-sm mb-8">
            {mode === "login" ? "Welcome back to the lab." : mode === "signup" ? "Join the GLITCH ecosystem." : "Enter your email to receive a reset link."}
          </p>

          {/* Google OAuth — only on login/signup */}
          {mode !== "forgot" && (
            <>
              <button
                onClick={handleGoogleLogin}
                className="w-full flex items-center justify-center gap-3 py-3.5 mb-6 border border-[#262626] bg-[#111111] text-white font-semibold text-sm hover:border-white hover:bg-[#1A1A1A] transition-all"
                data-testid="google-auth-btn"
              >
                <svg width="18" height="18" viewBox="0 0 18 18">
                  <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.48h4.844a4.14 4.14 0 01-1.796 2.717v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
                  <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.859-3.048.859-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z"/>
                  <path fill="#FBBC05" d="M3.964 10.705A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.705V4.963H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.037l3.007-2.332z"/>
                  <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.963L3.964 7.295C4.672 5.163 6.656 3.58 9 3.58z"/>
                </svg>
                Continue with Google
              </button>
              <div className="flex items-center gap-3 mb-6">
                <div className="flex-1 h-px bg-[#262626]" />
                <span className="font-mono text-xs text-[#737373] tracking-widest">OR</span>
                <div className="flex-1 h-px bg-[#262626]" />
              </div>
            </>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === "signup" && (
              <div>
                <label className="glitch-label">Full Name</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  placeholder="Your name"
                  className="glitch-input"
                  data-testid="auth-name-input"
                />
              </div>
            )}

            <div>
              <label className="glitch-label">Email</label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="your@email.com"
                className="glitch-input"
                data-testid="auth-email-input"
              />
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="glitch-label">Password</label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={() => { setMode("forgot"); setError(""); setForgotSuccess(""); }}
                      className="font-mono text-xs text-[#737373] hover:text-[#FF0055] transition-colors"
                      data-testid="forgot-password-link"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    name="password"
                    type={showPass ? "text" : "password"}
                    value={form.password}
                    onChange={handleChange}
                    required
                    placeholder="••••••••"
                    className="glitch-input pr-10"
                    data-testid="auth-password-input"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A3A3A3] hover:text-white transition-colors"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {mode === "signup" && (
              <>
                <div>
                  <label className="glitch-label">Phone (Optional)</label>
                  <input
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+1 (555) 000-0000"
                    className="glitch-input"
                    data-testid="auth-phone-input"
                  />
                </div>
                <div>
                  <label className="glitch-label">Referral Code (Optional)</label>
                  <input
                    name="referral_code"
                    value={form.referral_code}
                    onChange={handleChange}
                    placeholder="GLITCHXXXXXX"
                    className="glitch-input font-mono"
                    data-testid="auth-referral-input"
                  />
                </div>
              </>
            )}

            {error && (
              <div
                className="border border-[#FF0055]/40 bg-[#FF0055]/10 px-4 py-3 text-[#FF0055] text-sm font-mono"
                data-testid="auth-error-msg"
              >
                {error}
              </div>
            )}

            {forgotSuccess && (
              <div
                className="border border-[#39FF14]/40 bg-[#39FF14]/10 px-4 py-3 text-[#39FF14] text-sm font-mono"
                data-testid="forgot-success-msg"
              >
                {forgotSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="glitch-btn-primary w-full justify-center mt-2"
              data-testid="auth-submit-btn"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="terminal-cursor" />
                  Processing...
                </span>
              ) : mode === "forgot" ? (
                <span className="flex items-center gap-2">SEND RESET LINK <ArrowRight size={16} /></span>
              ) : mode === "login" ? (
                <span className="flex items-center gap-2">SIGN IN <ArrowRight size={16} /></span>
              ) : (
                <span className="flex items-center gap-2">CREATE ACCOUNT <ArrowRight size={16} /></span>
              )}
            </button>
          </form>

          <p className="text-center text-[#A3A3A3] text-sm mt-6">
            {mode === "login" && <>No account yet? <button onClick={() => { setMode("signup"); setError(""); setForgotSuccess(""); }} className="text-[#FF0055] hover:text-[#FF3377] font-semibold" data-testid="auth-toggle-mode-btn">Sign Up</button></>}
            {mode === "signup" && <>Already a member? <button onClick={() => { setMode("login"); setError(""); setForgotSuccess(""); }} className="text-[#FF0055] hover:text-[#FF3377] font-semibold" data-testid="auth-toggle-mode-btn">Sign In</button></>}
            {mode === "forgot" && <>Remember your password? <button onClick={() => { setMode("login"); setError(""); setForgotSuccess(""); }} className="text-[#FF0055] hover:text-[#FF3377] font-semibold" data-testid="auth-toggle-mode-btn">Sign In</button></>}
          </p>
        </div>
      </div>
    </div>
  );
}
