import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { Zap, Star, Package, Copy, Check, Trash2, ShoppingBag, TrendingUp } from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

const PRODUCT_LABELS = {
  sneakers: "Sneakers", tshirt: "T-Shirt", hoodie: "Hoodie",
  sweatshirt: "Sweatshirt", cap: "Cap",
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [wallet, setWallet] = useState(null);
  const [designs, setDesigns] = useState([]);
  const [orders, setOrders] = useState([]);
  const [referral, setReferral] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [activeTab, setActiveTab] = useState("designs");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [walletRes, designsRes, ordersRes, referralRes] = await Promise.all([
          axios.get(`${API}/wallet`, { withCredentials: true }),
          axios.get(`${API}/designs/`, { withCredentials: true }),
          axios.get(`${API}/orders`, { withCredentials: true }),
          axios.get(`${API}/referral`, { withCredentials: true }),
        ]);
        setWallet(walletRes.data);
        setDesigns(designsRes.data);
        setOrders(ordersRes.data);
        setReferral(referralRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const copyReferral = () => {
    if (referral?.referral_link) {
      navigator.clipboard.writeText(referral.referral_link);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    }
  };

  const deleteDesign = async (designId) => {
    try {
      await axios.delete(`${API}/designs/${designId}`, { withCredentials: true });
      setDesigns((prev) => prev.filter((d) => d.design_id !== designId));
    } catch {}
  };

  const getNextReset = () => {
    if (!wallet?.tokens_reset_at) return "Sunday";
    const date = new Date(wallet.tokens_reset_at);
    return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="w-2 h-2 bg-[#FF0055]" style={{ animation: `blink 0.8s ${i * 0.2}s infinite` }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505]">
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-12">
        {/* Header */}
        <div className="mb-10">
          <p className="glitch-label mb-1">CREATOR HQ</p>
          <h1 className="font-heading text-3xl md:text-4xl font-black uppercase tracking-tighter text-white">
            DASHBOARD
          </h1>
          <p className="text-[#A3A3A3] text-sm mt-1">
            Welcome back, <span className="text-white font-semibold">{user?.name}</span>
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: "GLITCH TOKENS", value: wallet?.glitch_tokens ?? 0, unit: `/ 10 · resets ${getNextReset()}`, color: "#FFEA00", icon: <Zap size={18} className="text-[#FFEA00]" /> },
            { label: "GLITCH POINTS", value: wallet?.glitch_points ?? 0, unit: "pts", color: "#00FFCC", icon: <Star size={18} className="text-[#00FFCC]" /> },
            { label: "MY DESIGNS", value: designs.length, unit: "saved", color: "#FF0055", icon: <Package size={18} className="text-[#FF0055]" /> },
            { label: "TOTAL ORDERS", value: orders.length, unit: "orders", color: "#A3A3A3", icon: <ShoppingBag size={18} className="text-[#A3A3A3]" /> },
          ].map((stat) => (
            <div key={stat.label} className="bg-[#111111] border border-[#262626] p-5" data-testid={`stat-${stat.label.toLowerCase().replace(/\s/g, "-")}`}>
              <div className="flex items-center gap-2 mb-3">{stat.icon}<span className="glitch-label">{stat.label}</span></div>
              <div className="flex items-baseline gap-2">
                <span className="font-heading text-2xl font-black" style={{ color: stat.color }}>{stat.value}</span>
                <span className="font-mono text-xs text-[#737373]">{stat.unit}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left — Main content */}
          <div className="lg:col-span-2">
            {/* Tabs */}
            <div className="flex gap-0 border-b border-[#262626] mb-6">
              {["designs", "orders"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`font-mono text-xs tracking-widest uppercase px-6 py-3 border-b-2 transition-colors ${
                    activeTab === tab ? "border-[#FF0055] text-white" : "border-transparent text-[#A3A3A3] hover:text-white"
                  }`}
                  data-testid={`dashboard-tab-${tab}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {activeTab === "designs" && (
              <div>
                {designs.length === 0 ? (
                  <div className="border border-[#262626] p-12 text-center">
                    <Package size={32} className="text-[#737373] mx-auto mb-3" />
                    <p className="text-[#A3A3A3] text-sm mb-4">No designs yet. Head to the Studio to create your first.</p>
                    <Link to="/studio" className="glitch-btn-primary text-xs" data-testid="dashboard-create-design-btn">
                      OPEN STUDIO
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4" data-testid="designs-grid">
                    {designs.map((d) => (
                      <div key={d.design_id} className="glitch-card group relative" data-testid={`design-card-${d.design_id}`}>
                        <div className="aspect-square bg-[#1A1A1A] flex items-center justify-center border-b border-[#262626]">
                          <div className="text-center p-4">
                            <p className="font-mono text-xs text-[#737373] mb-1">{PRODUCT_LABELS[d.product_type]}</p>
                            <p className="font-heading text-sm font-bold uppercase text-white">{d.prompt?.slice(0, 20)}...</p>
                            <div
                              className="w-8 h-8 border border-[#262626] mx-auto mt-2"
                              style={{ background: d.color_info?.hex || "#111" }}
                            />
                          </div>
                        </div>
                        <div className="p-3">
                          <p className="text-white text-xs font-medium truncate">{d.name}</p>
                          <div className="flex items-center justify-between mt-2">
                            <div className="flex gap-1.5">
                              {d.is_purchased && <span className="font-mono text-xs px-1.5 py-0.5 bg-[#00FFCC]/10 text-[#00FFCC] border border-[#00FFCC]/30">BOUGHT</span>}
                              {d.is_published && <span className="font-mono text-xs px-1.5 py-0.5 bg-[#FF0055]/10 text-[#FF0055] border border-[#FF0055]/30">LISTED</span>}
                            </div>
                            <button
                              onClick={() => deleteDesign(d.design_id)}
                              className="text-[#737373] hover:text-[#FF0055] transition-colors"
                              data-testid={`delete-design-${d.design_id}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "orders" && (
              <div>
                {orders.length === 0 ? (
                  <div className="border border-[#262626] p-12 text-center">
                    <ShoppingBag size={32} className="text-[#737373] mx-auto mb-3" />
                    <p className="text-[#A3A3A3] text-sm mb-4">No orders yet.</p>
                    <Link to="/" className="glitch-btn-primary text-xs">SHOP NOW</Link>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3" data-testid="orders-list">
                    {orders.map((order) => (
                      <div key={order.order_id} className="border border-[#262626] p-4 bg-[#111111]" data-testid={`order-${order.order_id}`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-mono text-xs text-[#A3A3A3]">#{order.order_id?.slice(-8)}</span>
                          <span
                            className={`font-mono text-xs px-2 py-0.5 ${
                              order.payment_status === "paid"
                                ? "bg-[#39FF14]/10 text-[#39FF14] border border-[#39FF14]/30"
                                : "bg-[#FFEA00]/10 text-[#FFEA00] border border-[#FFEA00]/30"
                            }`}
                          >
                            {order.payment_status?.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-white font-semibold">${order.total?.toFixed(2)}</p>
                        <p className="text-[#737373] text-xs mt-1">
                          {order.items?.length} item(s) · {new Date(order.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right — Sidebar */}
          <div className="flex flex-col gap-6">
            {/* Referral */}
            <div className="bg-[#111111] border border-[#262626] p-5">
              <p className="glitch-label mb-3">REFERRAL PROGRAM</p>
              <p className="text-[#A3A3A3] text-xs mb-3">
                Earn <span className="text-[#FFEA00]">50 GLITCH Points</span> for every friend who joins.
              </p>
              <div className="flex items-center gap-2 bg-[#050505] border border-[#262626] px-3 py-2 mb-3">
                <span className="font-mono text-xs text-[#00FFCC] flex-1 truncate">{referral?.referral_code}</span>
                <button onClick={copyReferral} className="text-[#A3A3A3] hover:text-white transition-colors" data-testid="copy-referral-btn">
                  {copiedRef ? <Check size={14} className="text-[#39FF14]" /> : <Copy size={14} />}
                </button>
              </div>
              <p className="font-mono text-xs text-[#737373]">
                {referral?.referred_users_count ?? 0} users referred
              </p>
            </div>

            {/* Quick actions */}
            <div className="bg-[#111111] border border-[#262626] p-5">
              <p className="glitch-label mb-3">QUICK ACTIONS</p>
              <div className="flex flex-col gap-2">
                <Link to="/studio" className="glitch-btn-primary text-center text-xs py-3" data-testid="dashboard-studio-btn">
                  <Zap size={12} /> CREATE NEW DESIGN
                </Link>
                <Link to="/marketplace" className="glitch-btn-secondary text-center text-xs py-3">
                  <TrendingUp size={12} /> BROWSE MARKETPLACE
                </Link>
              </div>
            </div>

            {/* Points log */}
            {wallet?.transactions?.length > 0 && (
              <div className="bg-[#111111] border border-[#262626] p-5">
                <p className="glitch-label mb-3">POINTS HISTORY</p>
                <div className="flex flex-col gap-2">
                  {wallet.transactions.slice(0, 5).map((t) => (
                    <div key={t.txn_id} className="flex items-center justify-between">
                      <span className="text-[#A3A3A3] text-xs truncate flex-1">{t.description}</span>
                      <span className="font-mono text-xs text-[#00FFCC] ml-2">+{t.amount}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
