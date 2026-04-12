import React, { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { ArrowLeft, Package, Truck, CheckCircle, Clock, Zap } from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

const STEPS = [
  { key: "pending",    label: "ORDER PLACED",      icon: Package,      desc: "Your order has been received and payment confirmed." },
  { key: "processing", label: "MANUFACTURING",      icon: Zap,          desc: "Your custom streetwear is being manufactured." },
  { key: "shipped",    label: "SHIPPED",            icon: Truck,        desc: "Your order is on its way." },
  { key: "delivered",  label: "DELIVERED",          icon: CheckCircle,  desc: "Package delivered. Enjoy your drip!" },
];

const STATUS_ORDER = { pending: 0, processing: 1, shipped: 2, delivered: 3, cancelled: -1 };

function StepDot({ step, stepIndex, currentIndex, cancelled }) {
  const Icon = step.icon;
  const isDone    = !cancelled && stepIndex < currentIndex;
  const isCurrent = !cancelled && stepIndex === currentIndex;
  const isPending = cancelled || stepIndex > currentIndex;

  let borderColor = "#262626";
  let bgColor = "#0D0D0D";
  let iconColor = "#737373";
  if (isDone)    { borderColor = "#39FF14"; bgColor = "#39FF14"; iconColor = "#050505"; }
  if (isCurrent) { borderColor = "#FF0055"; bgColor = "#FF0055"; iconColor = "#ffffff"; }
  if (cancelled) { borderColor = "#FF0055"; bgColor = "#FF0055"; iconColor = "#ffffff"; }

  return (
    <div className="flex items-start gap-4">
      {/* Icon bubble */}
      <div className="flex flex-col items-center flex-shrink-0">
        <div
          className="w-10 h-10 flex items-center justify-center border-2 transition-all duration-500"
          style={{ borderColor, background: bgColor, boxShadow: isCurrent ? `0 0 16px ${borderColor}80` : "none" }}
          data-testid={`tracking-step-${step.key}`}
        >
          <Icon size={16} style={{ color: iconColor }} />
        </div>
        {stepIndex < STEPS.length - 1 && (
          <div
            className="w-px mt-1 transition-all duration-700"
            style={{ height: 40, background: isDone ? "#39FF14" : "#262626" }}
          />
        )}
      </div>
      {/* Content */}
      <div className="pt-1.5 pb-8">
        <p className={`font-mono text-xs tracking-widest uppercase mb-0.5 ${isCurrent ? "text-white" : isDone ? "text-[#39FF14]" : "text-[#737373]"}`}>
          {step.label}
          {isCurrent && !cancelled && (
            <span className="ml-2 font-mono text-xs text-[#FF0055]">← CURRENT</span>
          )}
        </p>
        <p className={`text-sm ${isCurrent ? "text-[#A3A3A3]" : isDone ? "text-[#A3A3A3]" : "text-[#404040]"}`}>
          {step.desc}
        </p>
      </div>
    </div>
  );
}

export default function OrderTracking() {
  const { orderId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!orderId) { navigate("/dashboard"); return; }
    axios.get(`${API}/orders/${orderId}`, { withCredentials: true })
      .then(({ data }) => setOrder(data))
      .catch(err => setError(err.response?.data?.detail || "Order not found."))
      .finally(() => setLoading(false));
  }, [orderId, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="flex gap-1.5">
          {[0,1,2].map(i=><div key={i} className="w-2 h-2 bg-[#FF0055]" style={{animation:`blink 0.8s ${i*0.2}s infinite`}}/>)}
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center gap-4" data-testid="order-not-found">
        <p className="font-heading text-xl uppercase tracking-tight text-white">Order Not Found</p>
        <p className="text-[#A3A3A3] text-sm">{error}</p>
        <Link to="/dashboard" className="glitch-btn-primary">BACK TO DASHBOARD</Link>
      </div>
    );
  }

  const cancelled  = order.status === "cancelled";
  const currentIdx = cancelled ? -1 : (STATUS_ORDER[order.status] ?? 0);

  return (
    <div className="min-h-screen bg-[#050505]" data-testid="order-tracking-page">
      <div className="max-w-4xl mx-auto px-6 md:px-12 py-12">
        {/* Header */}
        <div className="mb-10">
          <Link to="/dashboard" className="flex items-center gap-2 text-[#A3A3A3] hover:text-white font-mono text-xs tracking-widest uppercase mb-6 transition-colors group">
            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
            BACK TO DASHBOARD
          </Link>
          <p className="glitch-label mb-1">ORDER TRACKING</p>
          <h1 className="font-heading text-3xl font-black uppercase tracking-tighter text-white">
            #{order.order_id?.slice(-10)}
          </h1>
          <div className="flex flex-wrap items-center gap-4 mt-2">
            <span className="font-mono text-xs text-[#737373]">
              Placed {new Date(order.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
            </span>
            <span
              className={`font-mono text-xs px-2 py-0.5 border ${
                cancelled
                  ? "bg-[#FF0055]/10 text-[#FF0055] border-[#FF0055]/30"
                  : order.status === "delivered"
                  ? "bg-[#39FF14]/10 text-[#39FF14] border-[#39FF14]/30"
                  : "bg-[#FFEA00]/10 text-[#FFEA00] border-[#FFEA00]/30"
              }`}
              data-testid="order-status-badge"
            >
              {order.status?.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Timeline */}
          <div className="lg:col-span-3">
            <div className="bg-[#111111] border border-[#262626] p-6" data-testid="order-timeline">
              <p className="glitch-label mb-6">SHIPMENT TIMELINE</p>
              {cancelled ? (
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 flex items-center justify-center border-2 border-[#FF0055] bg-[#FF0055]" style={{ boxShadow: "0 0 16px rgba(255,0,85,0.3)" }}>
                    <span className="font-heading text-white font-black">!</span>
                  </div>
                  <div className="pt-1.5">
                    <p className="font-mono text-xs tracking-widest text-[#FF0055] mb-0.5">ORDER CANCELLED</p>
                    <p className="text-[#A3A3A3] text-sm">This order has been cancelled. Please contact support if you were charged.</p>
                  </div>
                </div>
              ) : (
                STEPS.map((step, i) => (
                  <StepDot key={step.key} step={step} stepIndex={i} currentIndex={currentIdx} cancelled={false} />
                ))
              )}
            </div>

            {/* Estimated delivery */}
            {!cancelled && order.status !== "delivered" && (
              <div className="mt-4 border border-[#00FFCC]/30 bg-[#00FFCC]/5 px-5 py-4 flex items-center gap-3" data-testid="order-estimated-delivery">
                <Clock size={16} className="text-[#00FFCC]" />
                <div>
                  <p className="font-mono text-xs text-[#00FFCC] tracking-widest">ESTIMATED DELIVERY</p>
                  <p className="text-white text-sm">7–14 business days from order date</p>
                </div>
              </div>
            )}
          </div>

          {/* Order details */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            {/* Items */}
            <div className="bg-[#111111] border border-[#262626] p-5" data-testid="order-items">
              <p className="glitch-label mb-4">ITEMS ({order.items?.length})</p>
              <div className="flex flex-col gap-3">
                {order.items?.map(item => (
                  <div key={item.item_id} className="flex items-center gap-3 border-b border-[#1A1A1A] pb-3 last:border-b-0 last:pb-0">
                    <div
                      className="w-10 h-10 border border-[#262626] flex-shrink-0"
                      style={{ background: (item.color_hex || "#111") + "60" }}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-xs font-medium truncate">{item.name}</p>
                      <p className="font-mono text-xs text-[#737373]">
                        {item.size} · ×{item.quantity}
                        {item.design_id && <span className="text-[#00FFCC] ml-1">AI</span>}
                      </p>
                    </div>
                    <span className="font-heading text-sm font-black text-white flex-shrink-0">
                      ${(item.price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-[#262626] mt-3 pt-3 flex justify-between">
                <span className="font-mono text-xs text-[#A3A3A3]">TOTAL</span>
                <span className="font-heading text-base font-black text-white">${order.total?.toFixed(2)}</span>
              </div>
            </div>

            {/* Shipping address */}
            {order.shipping_address && (
              <div className="bg-[#111111] border border-[#262626] p-5" data-testid="order-shipping-address">
                <p className="glitch-label mb-3">SHIPPING TO</p>
                <p className="text-white text-sm">{order.shipping_address.name}</p>
                <p className="font-mono text-xs text-[#A3A3A3] mt-1">
                  {order.shipping_address.line1}{order.shipping_address.line2 ? `, ${order.shipping_address.line2}` : ""}
                </p>
                <p className="font-mono text-xs text-[#A3A3A3]">
                  {order.shipping_address.city}, {order.shipping_address.state} {order.shipping_address.postal_code}
                </p>
                <p className="font-mono text-xs text-[#737373]">{order.shipping_address.country}</p>
              </div>
            )}

            <Link to="/dashboard" className="glitch-btn-secondary w-full justify-center text-xs py-3">
              BACK TO DASHBOARD
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
