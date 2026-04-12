import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import { Eye, EyeOff, Zap, ArrowRight, Check } from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) navigate("/login");
  }, [token, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API}/auth/reset-password`, { token, new_password: password });
      setSuccess(true);
      setTimeout(() => navigate("/login"), 3000);
    } catch (err) {
      setError(err.response?.data?.detail || "Reset failed. The link may have expired.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex items-center gap-2 mb-10">
          <Zap size={20} className="text-[#FF0055]" />
          <span className="font-heading text-lg font-black tracking-tighter text-white">GLITCH</span>
        </div>

        {success ? (
          <div className="text-center" data-testid="reset-success-view">
            <div
              className="w-16 h-16 mx-auto mb-6 flex items-center justify-center border border-[#39FF14]"
              style={{ boxShadow: "0 0 20px rgba(57,255,20,0.3)" }}
            >
              <Check size={28} className="text-[#39FF14]" />
            </div>
            <h1 className="font-heading text-2xl font-black uppercase tracking-tighter text-white mb-2">
              PASSWORD UPDATED
            </h1>
            <p className="text-[#A3A3A3] text-sm mb-6">Your password has been reset. Redirecting to sign in...</p>
            <Link to="/login" className="glitch-btn-primary" data-testid="reset-go-login-btn">
              SIGN IN NOW
            </Link>
          </div>
        ) : (
          <>
            <h1 className="font-heading text-3xl font-black uppercase tracking-tighter text-white mb-2">
              NEW PASSWORD
            </h1>
            <p className="text-[#A3A3A3] text-sm mb-8">Choose a strong password for your GLITCH account.</p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div>
                <label className="glitch-label">New Password</label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(""); }}
                    required
                    placeholder="Min. 8 characters"
                    className="glitch-input pr-10"
                    data-testid="reset-password-input"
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

              <div>
                <label className="glitch-label">Confirm Password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setError(""); }}
                  required
                  placeholder="Repeat password"
                  className="glitch-input"
                  data-testid="reset-confirm-input"
                />
              </div>

              {/* Strength indicator */}
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className="flex-1 h-1 transition-all duration-300"
                    style={{
                      background:
                        password.length === 0 ? "#262626"
                        : password.length < 8 && level <= 1 ? "#FF0055"
                        : password.length >= 8 && password.length < 12 && level <= 2 ? "#FFEA00"
                        : password.length >= 12 && level <= 3 ? "#00FFCC"
                        : password.length >= 16 && level <= 4 ? "#39FF14"
                        : "#262626",
                    }}
                  />
                ))}
              </div>

              {error && (
                <div
                  className="border border-[#FF0055]/40 bg-[#FF0055]/10 px-4 py-3 text-[#FF0055] text-sm font-mono"
                  data-testid="reset-error-msg"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="glitch-btn-primary w-full justify-center mt-2"
                data-testid="reset-submit-btn"
              >
                {loading ? (
                  <span className="flex items-center gap-2"><span className="terminal-cursor" />Updating...</span>
                ) : (
                  <span className="flex items-center gap-2">SET NEW PASSWORD <ArrowRight size={16} /></span>
                )}
              </button>
            </form>

            <p className="text-center text-[#A3A3A3] text-sm mt-6">
              <Link to="/login" className="text-[#FF0055] hover:text-[#FF3377] font-semibold transition-colors" data-testid="reset-back-to-login">
                Back to Sign In
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
