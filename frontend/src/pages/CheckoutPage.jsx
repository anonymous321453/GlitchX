import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { useCart } from "../context/CartContext";
import { ChevronRight, MapPin, CreditCard, Check } from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

const STEPS = ["SHIPPING", "REVIEW", "PAYMENT"];

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart } = useCart();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [address, setAddress] = useState({
    full_name: "", line1: "", line2: "", city: "",
    state: "", zip_code: "", country: "US", phone: "",
  });

  useEffect(() => {
    if (!cart.items || cart.items.length === 0) {
      navigate("/cart");
    }
  }, [cart, navigate]);

  const handleAddressChange = (e) => {
    setAddress((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleAddressSubmit = (e) => {
    e.preventDefault();
    if (!address.full_name || !address.line1 || !address.city || !address.state || !address.zip_code) {
      setError("Please fill in all required fields.");
      return;
    }
    setStep(1);
  };

  const handleCheckout = async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await axios.post(
        `${API}/checkout/create`,
        {
          origin_url: window.location.origin,
          shipping_address: address,
        },
        { withCredentials: true }
      );
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setError(err.response?.data?.detail || "Checkout failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505]">
      <div className="max-w-4xl mx-auto px-6 md:px-12 py-12">
        {/* Header */}
        <div className="mb-10">
          <p className="glitch-label mb-1">PURCHASE</p>
          <h1 className="font-heading text-3xl font-black uppercase tracking-tighter text-white">CHECKOUT</h1>
        </div>

        {/* Steps */}
        <div className="flex items-center gap-0 mb-10">
          {STEPS.map((s, i) => (
            <React.Fragment key={s}>
              <div className={`flex items-center gap-2 ${i <= step ? "text-white" : "text-[#737373]"}`}>
                <div
                  className={`w-6 h-6 flex items-center justify-center font-mono text-xs border ${
                    i < step ? "bg-[#FF0055] border-[#FF0055]" : i === step ? "border-[#FF0055] text-[#FF0055]" : "border-[#262626]"
                  }`}
                  data-testid={`checkout-step-${i}`}
                >
                  {i < step ? <Check size={12} /> : i + 1}
                </div>
                <span className="font-mono text-xs tracking-wider">{s}</span>
              </div>
              {i < STEPS.length - 1 && (
                <ChevronRight size={14} className="mx-3 text-[#262626]" />
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-2">
            {step === 0 && (
              <form onSubmit={handleAddressSubmit} className="flex flex-col gap-4" data-testid="shipping-form">
                <div className="border border-[#262626] bg-[#111111] p-6">
                  <div className="flex items-center gap-2 mb-5">
                    <MapPin size={16} className="text-[#FF0055]" />
                    <p className="glitch-label">SHIPPING ADDRESS</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="glitch-label">Full Name *</label>
                      <input name="full_name" value={address.full_name} onChange={handleAddressChange} required placeholder="John Doe" className="glitch-input" data-testid="shipping-name" />
                    </div>
                    <div>
                      <label className="glitch-label">Address Line 1 *</label>
                      <input name="line1" value={address.line1} onChange={handleAddressChange} required placeholder="123 Street Ave" className="glitch-input" data-testid="shipping-line1" />
                    </div>
                    <div>
                      <label className="glitch-label">Address Line 2</label>
                      <input name="line2" value={address.line2} onChange={handleAddressChange} placeholder="Apt, Suite, etc." className="glitch-input" data-testid="shipping-line2" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="glitch-label">City *</label>
                        <input name="city" value={address.city} onChange={handleAddressChange} required placeholder="New York" className="glitch-input" data-testid="shipping-city" />
                      </div>
                      <div>
                        <label className="glitch-label">State *</label>
                        <input name="state" value={address.state} onChange={handleAddressChange} required placeholder="NY" className="glitch-input" data-testid="shipping-state" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="glitch-label">ZIP Code *</label>
                        <input name="zip_code" value={address.zip_code} onChange={handleAddressChange} required placeholder="10001" className="glitch-input" data-testid="shipping-zip" />
                      </div>
                      <div>
                        <label className="glitch-label">Country</label>
                        <input name="country" value={address.country} onChange={handleAddressChange} placeholder="US" className="glitch-input" data-testid="shipping-country" />
                      </div>
                    </div>
                    <div>
                      <label className="glitch-label">Phone (for SMS updates)</label>
                      <input name="phone" type="tel" value={address.phone} onChange={handleAddressChange} placeholder="+1 (555) 000-0000" className="glitch-input" data-testid="shipping-phone" />
                    </div>
                  </div>
                </div>
                {error && <div className="border border-[#FF0055]/40 bg-[#FF0055]/10 px-4 py-3 text-[#FF0055] text-sm font-mono" data-testid="checkout-error">{error}</div>}
                <button type="submit" className="glitch-btn-primary justify-center" data-testid="checkout-next-btn">
                  CONTINUE TO REVIEW <ChevronRight size={16} />
                </button>
              </form>
            )}

            {step === 1 && (
              <div data-testid="checkout-review">
                <div className="border border-[#262626] bg-[#111111] p-6 mb-4">
                  <div className="flex items-center gap-2 mb-5">
                    <MapPin size={16} className="text-[#FF0055]" />
                    <p className="glitch-label">SHIPPING TO</p>
                  </div>
                  <p className="text-white font-medium">{address.full_name}</p>
                  <p className="text-[#A3A3A3] text-sm">{address.line1}{address.line2 ? `, ${address.line2}` : ""}</p>
                  <p className="text-[#A3A3A3] text-sm">{address.city}, {address.state} {address.zip_code}, {address.country}</p>
                  <button onClick={() => setStep(0)} className="text-[#FF0055] text-xs font-mono mt-2 hover:underline" data-testid="checkout-edit-address-btn">EDIT ADDRESS</button>
                </div>

                {/* Items review */}
                <div className="border border-[#262626] bg-[#111111] p-6 mb-4">
                  <p className="glitch-label mb-4">ORDER ITEMS</p>
                  {cart.items?.map((item) => (
                    <div key={item.item_id} className="flex items-center justify-between py-2 border-b border-[#262626] last:border-0">
                      <div>
                        <p className="text-white text-sm">{item.name}</p>
                        <p className="text-[#A3A3A3] text-xs">Size: {item.size} · Qty: {item.quantity}</p>
                      </div>
                      <span className="text-white font-mono">${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>

                <div className="border border-[#262626] bg-[#111111] p-5 mb-4 flex items-center gap-2">
                  <CreditCard size={16} className="text-[#FF0055]" />
                  <p className="text-[#A3A3A3] text-sm">Payment secured by Stripe. Cards accepted.</p>
                </div>

                {error && <div className="border border-[#FF0055]/40 bg-[#FF0055]/10 px-4 py-3 text-[#FF0055] text-sm font-mono mb-4" data-testid="checkout-error">{error}</div>}

                <button
                  onClick={handleCheckout}
                  disabled={loading}
                  className="glitch-btn-primary w-full justify-center"
                  data-testid="checkout-pay-btn"
                >
                  {loading ? (
                    <span className="flex items-center gap-2"><span className="terminal-cursor" />Processing...</span>
                  ) : (
                    <><CreditCard size={16} /> PAY ${cart.total.toFixed(2)} WITH STRIPE</>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Order summary sidebar */}
          <div>
            <div className="border border-[#262626] bg-[#111111] p-5 sticky top-24" data-testid="checkout-summary">
              <p className="glitch-label mb-4">ORDER SUMMARY</p>
              {cart.items?.map((item) => (
                <div key={item.item_id} className="flex justify-between text-sm py-1.5">
                  <span className="text-[#A3A3A3] truncate flex-1">{item.name} ×{item.quantity}</span>
                  <span className="text-white ml-3">${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
              <div className="border-t border-[#262626] mt-3 pt-3 flex justify-between">
                <span className="text-white font-semibold">Total</span>
                <span className="font-heading text-lg font-black text-white">${cart.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
