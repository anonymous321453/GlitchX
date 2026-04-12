import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { Trash2, ShoppingBag, ArrowRight, Plus, Minus } from "lucide-react";

export default function CartPage() {
  const { cart, removeFromCart, updateCartItem } = useCart();
  const navigate = useNavigate();

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="text-center">
          <ShoppingBag size={48} className="text-[#737373] mx-auto mb-4" />
          <h2 className="font-heading text-2xl uppercase tracking-tight text-white mb-2">YOUR CART IS EMPTY</h2>
          <p className="text-[#A3A3A3] text-sm mb-8">Go create something in the Studio first.</p>
          <Link to="/studio" className="glitch-btn-primary" data-testid="cart-go-studio-btn">
            OPEN STUDIO
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505]">
      <div className="max-w-5xl mx-auto px-6 md:px-12 py-12">
        <div className="mb-10">
          <p className="glitch-label mb-1">SHOPPING</p>
          <h1 className="font-heading text-3xl font-black uppercase tracking-tighter text-white">
            YOUR CART
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Items */}
          <div className="lg:col-span-2 flex flex-col gap-4" data-testid="cart-items">
            {cart.items.map((item) => (
              <div
                key={item.item_id}
                className="border border-[#262626] bg-[#111111] p-5 flex items-center gap-5"
                data-testid={`cart-item-${item.item_id}`}
              >
                {/* Color swatch */}
                <div
                  className="w-16 h-16 flex-shrink-0 border border-[#262626] flex items-center justify-center"
                  style={{ backgroundColor: item.color_hex + "40" }}
                >
                  {item.design_id ? (
                    <span className="font-mono text-xs text-[#FF0055]">AI</span>
                  ) : (
                    <div className="w-8 h-8" style={{ backgroundColor: item.color_hex }} />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{item.name}</p>
                  <p className="font-mono text-xs text-[#A3A3A3] mt-0.5">
                    Size: {item.size} · {item.color_name}
                  </p>
                  {item.design_id && (
                    <span className="font-mono text-xs text-[#00FFCC]">Custom AI Design</span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {/* Quantity */}
                  <div className="flex items-center border border-[#262626]">
                    <button
                      onClick={() => updateCartItem(item.item_id, item.quantity - 1)}
                      className="px-2 py-1.5 text-[#A3A3A3] hover:text-white hover:bg-[#1A1A1A] transition-colors"
                      data-testid={`cart-decrease-${item.item_id}`}
                    >
                      <Minus size={12} />
                    </button>
                    <span className="px-3 py-1.5 font-mono text-xs text-white">{item.quantity}</span>
                    <button
                      onClick={() => updateCartItem(item.item_id, item.quantity + 1)}
                      className="px-2 py-1.5 text-[#A3A3A3] hover:text-white hover:bg-[#1A1A1A] transition-colors"
                      data-testid={`cart-increase-${item.item_id}`}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                  <span className="font-heading text-base font-black text-white w-16 text-right">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                  <button
                    onClick={() => removeFromCart(item.item_id)}
                    className="text-[#737373] hover:text-[#FF0055] transition-colors"
                    data-testid={`cart-remove-${item.item_id}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div>
            <div className="border border-[#262626] bg-[#111111] p-6 sticky top-24" data-testid="cart-summary">
              <p className="glitch-label mb-5">ORDER SUMMARY</p>
              <div className="flex flex-col gap-3 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-[#A3A3A3]">Subtotal</span>
                  <span className="text-white">${cart.total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[#A3A3A3]">Shipping</span>
                  <span className="text-[#00FFCC] font-mono text-xs">Calculated at checkout</span>
                </div>
                <div className="border-t border-[#262626] pt-3 flex justify-between">
                  <span className="text-white font-semibold">Total</span>
                  <span className="font-heading text-xl font-black text-white">${cart.total.toFixed(2)}</span>
                </div>
              </div>
              <button
                onClick={() => navigate("/checkout")}
                className="glitch-btn-primary w-full justify-center"
                data-testid="cart-checkout-btn"
              >
                CHECKOUT <ArrowRight size={16} />
              </button>
              <Link
                to="/studio"
                className="glitch-btn-secondary w-full justify-center mt-3 text-xs"
                data-testid="cart-continue-shopping-btn"
              >
                CONTINUE SHOPPING
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
