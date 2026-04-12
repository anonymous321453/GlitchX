import React, { useEffect, useState, useRef } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { Check, ShoppingBag, ArrowRight, Zap } from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

export default function OrderSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const sessionId = searchParams.get("session_id");
  const [status, setStatus] = useState("checking");
  const [orderId, setOrderId] = useState(null);
  const pollRef = useRef(null);
  const attempts = useRef(0);

  useEffect(() => {
    if (!sessionId) {
      navigate("/dashboard");
      return;
    }
    pollStatus();
    return () => clearTimeout(pollRef.current);
  }, [sessionId]);

  const pollStatus = async () => {
    if (attempts.current >= 8) {
      setStatus("timeout");
      return;
    }
    attempts.current += 1;
    try {
      const { data } = await axios.get(`${API}/checkout/status/${sessionId}`, { withCredentials: true });
      if (data.payment_status === "paid") {
        setStatus("success");
        setOrderId(data.order_id);
        return;
      } else if (data.status === "expired") {
        setStatus("expired");
        return;
      }
      setStatus("processing");
      pollRef.current = setTimeout(pollStatus, 2500);
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        {status === "checking" || status === "processing" ? (
          <div>
            <div className="w-16 h-16 border border-[#262626] mx-auto mb-6 flex items-center justify-center">
              <div className="flex gap-1">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="w-1.5 h-1.5 bg-[#FF0055]" style={{ animation: `blink 0.8s ${i * 0.2}s infinite` }} />
                ))}
              </div>
            </div>
            <p className="font-heading text-xl uppercase tracking-tight text-white mb-2">PROCESSING PAYMENT</p>
            <p className="font-mono text-xs text-[#A3A3A3]">Verifying your transaction...</p>
          </div>
        ) : status === "success" ? (
          <div data-testid="order-success-view">
            <div
              className="w-20 h-20 mx-auto mb-6 flex items-center justify-center border border-[#39FF14]"
              style={{ boxShadow: "0 0 20px rgba(57,255,20,0.3)" }}
            >
              <Check size={36} className="text-[#39FF14]" />
            </div>
            <p className="font-heading text-3xl font-black uppercase tracking-tighter text-white mb-2">ORDER CONFIRMED</p>
            {orderId && (
              <p className="font-mono text-xs text-[#FFEA00] mb-4">
                Order #{orderId?.slice(-10)}
              </p>
            )}
            <p className="text-[#A3A3A3] text-sm mb-8">
              Your order is confirmed. We'll start manufacturing your custom streetwear. Track updates in your Dashboard.
            </p>
            <div className="flex flex-col gap-3">
              <Link to="/dashboard" className="glitch-btn-primary w-full justify-center" data-testid="order-success-dashboard-btn">
                <ShoppingBag size={16} /> VIEW ORDER IN DASHBOARD
              </Link>
              <Link to="/studio" className="glitch-btn-secondary w-full justify-center">
                <Zap size={16} /> CREATE ANOTHER DESIGN
              </Link>
            </div>
          </div>
        ) : (
          <div data-testid="order-failed-view">
            <div className="w-16 h-16 border border-[#FF0055] mx-auto mb-6 flex items-center justify-center" style={{ boxShadow: "0 0 20px rgba(255,0,85,0.3)" }}>
              <span className="font-heading text-2xl text-[#FF0055]">!</span>
            </div>
            <p className="font-heading text-2xl uppercase tracking-tight text-white mb-2">
              {status === "expired" ? "SESSION EXPIRED" : "PAYMENT ISSUE"}
            </p>
            <p className="text-[#A3A3A3] text-sm mb-8">
              {status === "expired"
                ? "Your payment session expired. Please try again."
                : "We couldn't verify your payment. If you were charged, contact support."}
            </p>
            <Link to="/checkout" className="glitch-btn-primary" data-testid="order-retry-btn">TRY AGAIN</Link>
          </div>
        )}
      </div>
    </div>
  );
}
