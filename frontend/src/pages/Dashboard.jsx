import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import {
  Zap, Star, Package, Copy, Check, Trash2, ShoppingBag, TrendingUp, X,
  Download, Store, DollarSign, Award, ExternalLink, ChevronRight, Camera,
  Share2, Heart, MapPin, ArrowRight,
} from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

const PRODUCT_LABELS = {
  sneakers: "Sneakers", tshirt: "T-Shirt", hoodie: "Hoodie",
  sweatshirt: "Sweatshirt", cap: "Cap",
};

const PRODUCT_PRICES = {
  sneakers: 149.99, tshirt: 49.99, hoodie: 89.99, sweatshirt: 79.99, cap: 39.99,
};

// Points tier system
const TIERS = [
  { name: "ROOKIE",  min: 0,    max: 499,  color: "#A3A3A3" },
  { name: "HUSTLER", min: 500,  max: 1999, color: "#FFEA00" },
  { name: "CREATOR", min: 2000, max: 4999, color: "#00FFCC" },
  { name: "LEGEND",  min: 5000, max: Infinity, color: "#FF0055" },
];

function getTier(pts) {
  return TIERS.find(t => pts >= t.min && pts <= t.max) || TIERS[0];
}

const TXN_ICONS = {
  royalty:          <DollarSign size={11} className="text-[#39FF14]" />,
  referral:         <Star size={11} className="text-[#FFEA00]" />,
  referral_signup:  <Award size={11} className="text-[#00FFCC]" />,
};

// ── COUNTDOWN HOOK ─────────────────────────────────────────
function useCountdown(targetIso) {
  const [label, setLabel] = useState("");
  useEffect(() => {
    if (!targetIso) return;
    const tick = () => {
      const diff = new Date(targetIso) - Date.now();
      if (diff <= 0) { setLabel("Resetting…"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setLabel(`${h}h ${m}m`);
    };
    tick();
    const id = setInterval(tick, 60000);
    return () => clearInterval(id);
  }, [targetIso]);
  return label;
}

// ── TOKEN METER ────────────────────────────────────────────
function TokenMeter({ tokens, resetAt }) {
  const countdown = useCountdown(resetAt);
  const pct = Math.max(0, Math.min(100, (tokens / 10) * 100));
  const barColor = tokens >= 7 ? "#39FF14" : tokens >= 4 ? "#FFEA00" : "#FF0055";
  return (
    <div className="bg-[#111111] border border-[#262626] p-5">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Zap size={14} className="text-[#FFEA00]" />
          <span className="glitch-label">GLITCH ENERGY</span>
        </div>
        <span className="font-heading text-lg font-black" style={{ color: barColor }}>
          {tokens}<span className="text-[#737373] text-xs font-mono ml-1">/ 10</span>
        </span>
      </div>
      {/* Bar */}
      <div className="w-full h-2 bg-[#1A1A1A] border border-[#262626] mb-2 overflow-hidden">
        <div
          className="h-full transition-all duration-700"
          style={{ width: `${pct}%`, background: barColor, boxShadow: `0 0 8px ${barColor}60` }}
        />
      </div>
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs text-[#737373]">1 token per AI generation</p>
        {countdown && (
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-[#39FF14]" style={{ animation: "blink 2s infinite" }} />
            <span className="font-mono text-xs text-[#A3A3A3]">Resets in {countdown}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ── POINTS TIER ────────────────────────────────────────────
function PointsTier({ points }) {
  const tier = getTier(points);
  const nextTier = TIERS.find(t => t.min > tier.min);
  const progress = nextTier
    ? Math.min(100, ((points - tier.min) / (nextTier.min - tier.min)) * 100)
    : 100;
  return (
    <div className="bg-[#111111] border border-[#262626] p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Award size={14} style={{ color: tier.color }} />
          <span className="glitch-label">CREATOR RANK</span>
        </div>
        <span className="font-heading text-sm font-black" style={{ color: tier.color }}>{tier.name}</span>
      </div>
      <div className="flex items-baseline gap-2 mb-2">
        <span className="font-heading text-2xl font-black text-[#00FFCC]">{points.toLocaleString()}</span>
        <span className="font-mono text-xs text-[#737373]">GLITCH PTS</span>
      </div>
      {nextTier && (
        <>
          <div className="w-full h-1.5 bg-[#1A1A1A] mb-1.5 overflow-hidden">
            <div
              className="h-full transition-all duration-700"
              style={{ width: `${progress}%`, background: tier.color }}
            />
          </div>
          <p className="font-mono text-xs text-[#737373]">
            {(nextTier.min - points).toLocaleString()} pts to <span style={{ color: nextTier.color }}>{nextTier.name}</span>
          </p>
        </>
      )}
      {!nextTier && (
        <p className="font-mono text-xs" style={{ color: tier.color }}>MAX TIER REACHED</p>
      )}
    </div>
  );
}

// ── LAZY DESIGN IMAGE ──────────────────────────────────────
function DesignImage({ designId, colorHex, prompt }) {
  const [imgSrc, setImgSrc] = useState(null);
  const [loadState, setLoadState] = useState("loading");

  useEffect(() => {
    let cancelled = false;
    axios.get(`${API}/designs/${designId}`, { withCredentials: true })
      .then(({ data }) => {
        if (!cancelled) { setImgSrc(data.image_data || null); setLoadState("done"); }
      })
      .catch(() => { if (!cancelled) setLoadState("error"); });
    return () => { cancelled = true; };
  }, [designId]);

  if (loadState === "loading") {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#1A1A1A]">
        <div className="flex gap-1">
          {[0,1,2].map(i => <div key={i} className="w-1.5 h-1.5 bg-[#FF0055]" style={{ animation: `blink 0.8s ${i*0.2}s infinite` }} />)}
        </div>
      </div>
    );
  }
  if (!imgSrc) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center" style={{ background: (colorHex || "#111") + "30" }}>
        <p className="font-heading text-xs uppercase text-white/60">{prompt?.slice(0, 18)}</p>
      </div>
    );
  }
  return <img src={imgSrc} alt="AI Design" className="w-full h-full object-cover" />;
}

// ── SHARE BUTTON ───────────────────────────────────────────
function ShareButton({ designId }) {
  const [copied, setCopied] = useState(false);
  const shareUrl = `${window.location.origin}/share/${designId}`;

  const handleShare = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleShare}
      className="glitch-btn-secondary text-xs py-2.5 px-4 flex items-center gap-2"
      data-testid={`design-share-btn-${designId}`}
    >
      {copied ? <Check size={13} className="text-[#39FF14]" /> : <Share2 size={13} />}
      {copied ? "COPIED!" : "SHARE"}
    </button>
  );
}

// ── WISHLIST TAB ───────────────────────────────────────────
function WishlistTab({ wishlist, onMoveToCart, onRemove }) {
  const SIZES_MAP = {
    sneakers: ["6","7","8","9","10","11","12"],
    tshirt: ["XS","S","M","L","XL","2XL"],
    hoodie: ["XS","S","M","L","XL","2XL"],
    sweatshirt: ["XS","S","M","L","XL","2XL"],
    cap: ["One Size"],
  };

  const [sizeSelections, setSizeSelections] = useState({});
  const [moving, setMoving] = useState({});
  const [movedIds, setMovedIds] = useState([]);

  const handleMove = async (item) => {
    const size = sizeSelections[item.item_id] || SIZES_MAP[item.product_type]?.[0] || "M";
    setMoving(prev => ({ ...prev, [item.item_id]: true }));
    await onMoveToCart(item, size);
    setMovedIds(prev => [...prev, item.item_id]);
    setMoving(prev => ({ ...prev, [item.item_id]: false }));
  };

  if (!wishlist || wishlist.length === 0) {
    return (
      <div className="border border-[#262626] p-12 text-center" data-testid="empty-wishlist">
        <Heart size={32} className="text-[#737373] mx-auto mb-3" />
        <p className="text-[#A3A3A3] text-sm mb-4">Your wishlist is empty.</p>
        <Link to="/" className="glitch-btn-primary text-xs">BROWSE PRODUCTS</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3" data-testid="wishlist-items">
      {wishlist.map(item => {
        const sizes = SIZES_MAP[item.product_type] || ["M"];
        const isMoved = movedIds.includes(item.item_id);
        return (
          <div
            key={item.item_id}
            className={`border border-[#262626] bg-[#111111] p-4 flex items-center gap-4 transition-opacity ${isMoved ? "opacity-40" : ""}`}
            data-testid={`wishlist-item-${item.item_id}`}
          >
            <div className="w-12 h-12 border border-[#262626] flex-shrink-0" style={{ background: (item.color_hex || "#111") + "60" }} />
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{item.name}</p>
              <p className="font-mono text-xs text-[#737373] mt-0.5">${item.price?.toFixed(2)}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {sizes.length > 1 && !isMoved && (
                <select
                  value={sizeSelections[item.item_id] || sizes[0]}
                  onChange={e => setSizeSelections(prev => ({ ...prev, [item.item_id]: e.target.value }))}
                  className="bg-[#1A1A1A] border border-[#262626] text-white font-mono text-xs px-2 py-1 outline-none"
                  data-testid={`wishlist-size-${item.item_id}`}
                >
                  {sizes.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              )}
              {isMoved ? (
                <span className="font-mono text-xs text-[#39FF14] flex items-center gap-1">
                  <Check size={12} /> MOVED
                </span>
              ) : (
                <button
                  onClick={() => handleMove(item)}
                  disabled={moving[item.item_id]}
                  className="font-mono text-xs px-3 py-1.5 bg-[#FF0055] text-white hover:bg-[#E0004A] transition-colors disabled:opacity-50 flex items-center gap-1.5"
                  data-testid={`wishlist-move-to-cart-${item.item_id}`}
                >
                  <ShoppingBag size={11} />
                  {moving[item.item_id] ? "..." : "MOVE TO CART"}
                </button>
              )}
              <button
                onClick={() => onRemove(item.item_id)}
                className="text-[#737373] hover:text-[#FF0055] transition-colors"
                data-testid={`wishlist-remove-${item.item_id}`}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── PUBLISH MODAL ──────────────────────────────────────────
function PublishModal({ design, imgSrc, onClose, onSuccess }) {
  const [name, setName] = useState(design?.name || "");
  const [price, setPrice] = useState(49);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const royaltyEarned = (price * 0.15).toFixed(2);

  const handlePublish = async () => {
    if (price < 10 || price > 500) { setError("Price must be $10–$500"); return; }
    setPublishing(true);
    setError("");
    try {
      await axios.post(
        `${API}/marketplace/publish/${design.design_id}`,
        { price, name: name.trim() || design.name },
        { withCredentials: true }
      );
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.detail || "Publish failed. Please try again.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4" onClick={onClose}>
      <div
        className="bg-[#0D0D0D] border border-[#262626] max-w-md w-full max-h-[90vh] overflow-auto"
        onClick={e => e.stopPropagation()}
        data-testid="publish-modal"
        style={{ boxShadow: "0 0 60px rgba(255,0,85,0.15)" }}
      >
        {/* Header */}
        <div className="border-b border-[#262626] px-5 py-4 flex items-center justify-between">
          <div>
            <p className="glitch-label text-xs mb-0.5">PROOF OF DRIP</p>
            <p className="text-white font-semibold text-sm">Publish to Marketplace</p>
          </div>
          <button onClick={onClose} className="text-[#A3A3A3] hover:text-white transition-colors" data-testid="publish-modal-close">
            <X size={18} />
          </button>
        </div>

        {done ? (
          /* Success State */
          <div className="p-8 text-center" data-testid="publish-success">
            <div
              className="w-16 h-16 mx-auto mb-4 flex items-center justify-center border border-[#39FF14]/30 bg-[#39FF14]/10"
              style={{ boxShadow: "0 0 30px rgba(57,255,20,0.2)" }}
            >
              <Check size={28} className="text-[#39FF14]" />
            </div>
            <h3 className="font-heading text-xl font-black uppercase tracking-tighter text-white mb-2">
              DESIGN LISTED!
            </h3>
            <p className="font-mono text-xs text-[#A3A3A3] mb-6">
              Your design is now live on the GLITCH Marketplace.<br />
              You'll earn <span className="text-[#39FF14]">15% royalties</span> on every sale.
            </p>
            <div className="flex gap-3">
              <Link
                to="/marketplace"
                className="flex-1 glitch-btn-primary text-center text-xs py-3 justify-center"
                data-testid="publish-view-marketplace-btn"
                onClick={onSuccess}
              >
                <Store size={13} /> VIEW MARKETPLACE
              </Link>
              <button onClick={onSuccess} className="flex-1 glitch-btn-secondary text-xs py-3 justify-center">
                CLOSE
              </button>
            </div>
          </div>
        ) : (
          <div className="p-5">
            {/* Design preview strip */}
            <div className="flex gap-3 mb-5 p-3 border border-[#262626] bg-[#111111]">
              {imgSrc ? (
                <img src={imgSrc} alt="design" className="w-14 h-14 object-cover border border-[#262626] flex-shrink-0" />
              ) : (
                <div className="w-14 h-14 bg-[#1A1A1A] border border-[#262626] flex-shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-white text-xs font-medium truncate">{design?.name}</p>
                <p className="font-mono text-xs text-[#737373] mt-0.5 capitalize">
                  {PRODUCT_LABELS[design?.product_type]} · {design?.base_color}
                </p>
                <span className="inline-block mt-1 font-mono text-xs px-1.5 py-0.5 bg-[#00FFCC]/10 text-[#00FFCC] border border-[#00FFCC]/30">
                  PURCHASED
                </span>
              </div>
            </div>

            {/* Name field */}
            <div className="mb-4">
              <label className="glitch-label text-xs block mb-2">LISTING NAME</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder={design?.name}
                className="w-full bg-[#111111] border border-[#262626] text-white font-mono text-sm px-3 py-2.5 outline-none focus:border-[#FF0055] transition-colors"
                data-testid="publish-name-input"
              />
            </div>

            {/* Price slider */}
            <div className="mb-5">
              <div className="flex items-center justify-between mb-2">
                <label className="glitch-label text-xs">SET YOUR PRICE</label>
                <span className="font-heading text-lg font-black text-white">${price}</span>
              </div>
              <input
                type="range"
                min={10}
                max={500}
                step={5}
                value={price}
                onChange={e => setPrice(Number(e.target.value))}
                className="w-full accent-[#FF0055] cursor-pointer"
                data-testid="publish-price-slider"
              />
              <div className="flex justify-between font-mono text-xs text-[#737373] mt-1">
                <span>$10</span><span>$500</span>
              </div>
            </div>

            {/* Royalty info */}
            <div className="mb-5 p-3 border border-[#39FF14]/30 bg-[#39FF14]/5">
              <div className="flex items-center gap-2 mb-1">
                <DollarSign size={12} className="text-[#39FF14]" />
                <span className="font-mono text-xs text-[#39FF14] tracking-wider">YOUR ROYALTY</span>
              </div>
              <p className="font-heading text-xl font-black text-[#39FF14]">
                ${royaltyEarned}
                <span className="text-xs font-mono text-[#A3A3A3] ml-2 font-normal">per sale (15%)</span>
              </p>
              <p className="font-mono text-xs text-[#737373] mt-1">
                Earned in GLITCH Points · Redeemable for future orders
              </p>
            </div>

            {/* Product price context */}
            <div className="mb-5 p-3 border border-[#262626] bg-[#111111]">
              <p className="font-mono text-xs text-[#737373] mb-1">MANUFACTURING PRICE</p>
              <p className="font-mono text-xs text-white">
                Base product costs <span className="text-[#FFEA00]">${PRODUCT_PRICES[design?.product_type]?.toFixed(2)}</span>.
                Your listing <span className={price < PRODUCT_PRICES[design?.product_type] ? "text-[#FF0055]" : "text-[#A3A3A3]"}>
                  {price < PRODUCT_PRICES[design?.product_type] ? "is below cost — buyers will be charged extra" : "is above cost — great margin!"}
                </span>
              </p>
            </div>

            {error && (
              <div className="mb-4 border border-[#FF0055]/40 bg-[#FF0055]/10 px-4 py-2 text-[#FF0055] text-xs font-mono" data-testid="publish-error">
                {error}
              </div>
            )}

            <button
              onClick={handlePublish}
              disabled={publishing}
              className="w-full glitch-btn-primary justify-center py-3.5 text-xs"
              data-testid="publish-submit-btn"
            >
              {publishing ? (
                <span className="flex items-center gap-2">
                  <span className="terminal-cursor" /> PUBLISHING...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Store size={14} /> PUBLISH TO MARKETPLACE
                </span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── DESIGN MODAL ───────────────────────────────────────────
function DesignModal({ design, onClose, onDelete, onPublishSuccess }) {
  const { addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [imgSrc, setImgSrc] = useState(null);
  const [showPublish, setShowPublish] = useState(false);

  useEffect(() => {
    if (!design) return;
    axios.get(`${API}/designs/${design.design_id}`, { withCredentials: true })
      .then(({ data }) => setImgSrc(data.image_data || null))
      .catch(() => {});
  }, [design]);

  if (!design) return null;

  const handleBuy = async () => {
    try {
      await addToCart(design.product_type, design.base_color, SIZES[design.product_type]?.[0], 1, design.design_id);
    } catch {}
    navigate("/cart");
    onClose();
  };

  return (
    <>
      {showPublish && (
        <PublishModal
          design={design}
          imgSrc={imgSrc}
          onClose={() => setShowPublish(false)}
          onSuccess={() => { setShowPublish(false); onPublishSuccess(design.design_id); onClose(); }}
        />
      )}
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
        <div className="relative bg-[#111111] border border-[#262626] max-w-2xl w-full max-h-[90vh] overflow-auto" onClick={e => e.stopPropagation()}>
          <div className="border-b border-[#262626] px-5 py-3 flex items-center justify-between">
            <div>
              <p className="text-white font-semibold text-sm">{design.name}</p>
              <p className="font-mono text-xs text-[#A3A3A3]">{PRODUCT_LABELS[design.product_type]} · {design.print_type?.replace(/_/g,' ')}</p>
            </div>
            <button onClick={onClose} className="text-[#A3A3A3] hover:text-white transition-colors" data-testid="design-modal-close">
              <X size={18} />
            </button>
          </div>
          <div className="p-5">
            {imgSrc ? (
              <img src={imgSrc} alt="Design" className="w-full border border-[#262626] mb-4" />
            ) : (
              <div className="w-full aspect-square bg-[#1A1A1A] flex items-center justify-center mb-4 border border-[#262626]">
                <div className="flex gap-1">{[0,1,2].map(i=><div key={i} className="w-2 h-2 bg-[#FF0055]" style={{animation:`blink 0.8s ${i*0.2}s infinite`}}/>)}</div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-sm mb-4">
              <div className="border border-[#262626] p-3">
                <p className="glitch-label text-xs mb-1">PROMPT</p>
                <p className="text-white">{design.prompt}</p>
              </div>
              <div className="border border-[#262626] p-3">
                <p className="glitch-label text-xs mb-1">BASE COLOR</p>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 border border-[#262626]" style={{ background: design.color_info?.hex }} />
                  <p className="text-white capitalize">{design.base_color}</p>
                </div>
              </div>
            </div>

            {/* Proof of Drip status strip */}
            <div className="mb-4 p-3 border border-[#262626] bg-[#0D0D0D]">
              <p className="glitch-label text-xs mb-2">PROOF OF DRIP STATUS</p>
              <div className="flex items-center gap-3">
                <div className={`flex items-center gap-1.5 font-mono text-xs px-2 py-1 border ${design.is_purchased ? "bg-[#00FFCC]/10 text-[#00FFCC] border-[#00FFCC]/30" : "bg-[#1A1A1A] text-[#737373] border-[#262626]"}`}>
                  {design.is_purchased ? <Check size={10} /> : <span className="w-2 h-2 rounded-full bg-[#737373]" />}
                  PURCHASED
                </div>
                <ChevronRight size={12} className="text-[#737373]" />
                <div className={`flex items-center gap-1.5 font-mono text-xs px-2 py-1 border ${design.is_published ? "bg-[#FF0055]/10 text-[#FF0055] border-[#FF0055]/30" : "bg-[#1A1A1A] text-[#737373] border-[#262626]"}`}>
                  {design.is_published ? <Check size={10} /> : <span className="w-2 h-2 rounded-full bg-[#737373]" />}
                  LISTED
                </div>
              </div>
            </div>

            {/* Contextual CTA row */}
            <div className="flex gap-3 mb-3 flex-wrap">
              {/* Download */}
              {imgSrc && (
                <a
                  href={imgSrc}
                  download={`glitch-${design.design_id}.png`}
                  className="glitch-btn-secondary text-xs py-2.5 px-4 flex items-center gap-2"
                  data-testid="design-download-btn"
                >
                  <Download size={13} /> DOWNLOAD
                </a>
              )}

              {/* VTO */}
              <Link
                to="/vto"
                onClick={onClose}
                className="glitch-btn-secondary text-xs py-2.5 px-4 flex items-center gap-2"
                data-testid="design-vto-btn"
              >
                <Camera size={13} /> TRY ON
              </Link>

              {/* Share */}
              <ShareButton designId={design.design_id} />

              {/* Proof of Drip CTA */}
              {!design.is_purchased && user?.role !== "admin" && (
                <button
                  onClick={handleBuy}
                  className="flex-1 glitch-btn-primary text-xs py-2.5 justify-center"
                  data-testid="design-buy-btn"
                >
                  <ShoppingBag size={13} /> BUY FIRST
                </button>
              )}
              {(design.is_purchased || user?.role === "admin") && !design.is_published && (
                <button
                  onClick={() => setShowPublish(true)}
                  className="flex-1 glitch-btn-primary text-xs py-2.5 justify-center"
                  data-testid="design-publish-btn"
                  style={{ background: "#39FF14", color: "#050505" }}
                >
                  <Store size={13} /> PUBLISH & SELL
                </button>
              )}
              {design.is_published && (
                <Link
                  to="/marketplace"
                  onClick={onClose}
                  className="flex-1 glitch-btn-secondary text-xs py-2.5 justify-center flex items-center gap-2"
                  data-testid="design-view-listing-btn"
                >
                  <ExternalLink size={13} /> VIEW LISTING
                </Link>
              )}
            </div>

            <button
              onClick={() => { onDelete(design.design_id); onClose(); }}
              className="w-full px-4 py-2 border border-[#FF0055]/40 text-[#FF0055] font-mono text-xs hover:bg-[#FF0055]/10 transition-colors"
              data-testid="design-modal-delete-btn"
            >
              DELETE DESIGN
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

const SIZES = {
  sneakers: ["9"], tshirt: ["M"], hoodie: ["M"], sweatshirt: ["M"], cap: ["One Size"],
};

// ── MAIN DASHBOARD ─────────────────────────────────────────
export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [wallet, setWallet] = useState(null);
  const [designs, setDesigns] = useState([]);
  const [orders, setOrders] = useState([]);
  const [referral, setReferral] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [copiedRef, setCopiedRef] = useState(false);
  const [activeTab, setActiveTab] = useState("designs");
  const [loading, setLoading] = useState(true);
  const [selectedDesign, setSelectedDesign] = useState(null);

  const fetchAll = async () => {
    try {
      const [walletRes, designsRes, ordersRes, referralRes, wishlistRes] = await Promise.all([
        axios.get(`${API}/wallet`, { withCredentials: true }),
        axios.get(`${API}/designs/`, { withCredentials: true }),
        axios.get(`${API}/orders`, { withCredentials: true }),
        axios.get(`${API}/referral`, { withCredentials: true }),
        axios.get(`${API}/wishlist`, { withCredentials: true }),
      ]);
      setWallet(walletRes.data);
      setDesigns(designsRes.data);
      setOrders(ordersRes.data);
      setReferral(referralRes.data);
      setWishlist(wishlistRes.data.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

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
      setDesigns(prev => prev.filter(d => d.design_id !== designId));
    } catch {}
  };

  const moveWishlistToCart = async (item, size) => {
    try {
      await axios.post(`${API}/wishlist/move-to-cart/${item.item_id}`, { size }, { withCredentials: true });
      setWishlist(prev => prev.filter(w => w.item_id !== item.item_id));
    } catch {}
  };

  const removeFromWishlist = async (itemId) => {
    try {
      await axios.delete(`${API}/wishlist/${itemId}`, { withCredentials: true });
      setWishlist(prev => prev.filter(w => w.item_id !== itemId));
    } catch {}
  };

  const handlePublishSuccess = (designId) => {
    setDesigns(prev => prev.map(d =>
      d.design_id === designId ? { ...d, is_published: true } : d
    ));
    fetchAll(); // refresh wallet for points
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="flex gap-1.5">
          {[0, 1, 2].map(i => <div key={i} className="w-2 h-2 bg-[#FF0055]" style={{ animation: `blink 0.8s ${i * 0.2}s infinite` }} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505]">
      {selectedDesign && (
        <DesignModal
          design={selectedDesign}
          onClose={() => setSelectedDesign(null)}
          onDelete={deleteDesign}
          onPublishSuccess={handlePublishSuccess}
        />
      )}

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

        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: "GLITCH TOKENS", value: wallet?.glitch_tokens ?? 0, unit: "/ 10", color: "#FFEA00", icon: <Zap size={18} className="text-[#FFEA00]" /> },
            { label: "GLITCH POINTS", value: wallet?.glitch_points ?? 0, unit: "pts", color: "#00FFCC", icon: <Star size={18} className="text-[#00FFCC]" /> },
            { label: "MY DESIGNS", value: designs.length, unit: "saved", color: "#FF0055", icon: <Package size={18} className="text-[#FF0055]" /> },
            { label: "TOTAL ORDERS", value: orders.length, unit: "orders", color: "#A3A3A3", icon: <ShoppingBag size={18} className="text-[#A3A3A3]" /> },
          ].map(stat => (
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
            <div className="flex gap-0 border-b border-[#262626] mb-6">
              {[
                { key: "designs",  label: "DESIGNS" },
                { key: "orders",   label: "ORDERS" },
                { key: "wishlist", label: `WISHLIST${wishlist.length > 0 ? ` (${wishlist.length})` : ""}` },
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`font-mono text-xs tracking-widest uppercase px-6 py-3 border-b-2 transition-colors ${activeTab === tab.key ? "border-[#FF0055] text-white" : "border-transparent text-[#A3A3A3] hover:text-white"}`}
                  data-testid={`dashboard-tab-${tab.key}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === "designs" && (
              designs.length === 0 ? (
                <div className="border border-[#262626] p-12 text-center">
                  <Package size={32} className="text-[#737373] mx-auto mb-3" />
                  <p className="text-[#A3A3A3] text-sm mb-4">No designs yet. Head to the Studio to create your first.</p>
                  <Link to="/studio" className="glitch-btn-primary text-xs" data-testid="dashboard-create-design-btn">OPEN STUDIO</Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4" data-testid="designs-grid">
                  {designs.map(d => (
                    <div
                      key={d.design_id}
                      className="glitch-card group relative cursor-pointer"
                      onClick={() => setSelectedDesign(d)}
                      data-testid={`design-card-${d.design_id}`}
                    >
                      <div className="aspect-square bg-[#1A1A1A] overflow-hidden border-b border-[#262626]">
                        <DesignImage designId={d.design_id} colorHex={d.color_info?.hex} prompt={d.prompt} />
                      </div>
                      <div className="p-3">
                        <p className="text-white text-xs font-medium truncate">{d.name}</p>
                        <p className="font-mono text-xs text-[#737373] mt-0.5">{PRODUCT_LABELS[d.product_type]}</p>
                        <div className="flex items-center justify-between mt-2">
                          <div className="flex gap-1.5">
                            {d.is_purchased && <span className="font-mono text-xs px-1.5 py-0.5 bg-[#00FFCC]/10 text-[#00FFCC] border border-[#00FFCC]/30">BOUGHT</span>}
                            {d.is_published && <span className="font-mono text-xs px-1.5 py-0.5 bg-[#FF0055]/10 text-[#FF0055] border border-[#FF0055]/30">LISTED</span>}
                            {d.is_purchased && !d.is_published && (
                              <span className="font-mono text-xs px-1.5 py-0.5 bg-[#39FF14]/10 text-[#39FF14] border border-[#39FF14]/30">READY</span>
                            )}
                          </div>
                          <button
                            onClick={e => { e.stopPropagation(); deleteDesign(d.design_id); }}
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
              )
            )}

            {activeTab === "wishlist" && (
              <WishlistTab
                wishlist={wishlist}
                onMoveToCart={moveWishlistToCart}
                onRemove={removeFromWishlist}
              />
            )}

            {activeTab === "orders" && (
              orders.length === 0 ? (
                <div className="border border-[#262626] p-12 text-center">
                  <ShoppingBag size={32} className="text-[#737373] mx-auto mb-3" />
                  <p className="text-[#A3A3A3] text-sm mb-4">No orders yet.</p>
                  <Link to="/" className="glitch-btn-primary text-xs">SHOP NOW</Link>
                </div>
              ) : (
                <div className="flex flex-col gap-3" data-testid="orders-list">
                  {orders.map(order => (
                    <div key={order.order_id} className="border border-[#262626] p-4 bg-[#111111] flex items-center gap-4" data-testid={`order-${order.order_id}`}>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs text-[#A3A3A3]">#{order.order_id?.slice(-8)}</span>
                          <span className={`font-mono text-xs px-2 py-0.5 ${order.payment_status === "paid" ? "bg-[#39FF14]/10 text-[#39FF14] border border-[#39FF14]/30" : "bg-[#FFEA00]/10 text-[#FFEA00] border border-[#FFEA00]/30"}`}>
                            {order.payment_status?.toUpperCase()}
                          </span>
                          <span className={`font-mono text-xs px-2 py-0.5 border ${
                            order.status === "delivered" ? "bg-[#39FF14]/10 text-[#39FF14] border-[#39FF14]/30" :
                            order.status === "shipped"   ? "bg-[#A78BFA]/10 text-[#A78BFA] border-[#A78BFA]/30" :
                            "bg-[#FFEA00]/10 text-[#FFEA00] border-[#FFEA00]/30"
                          }`}>
                            {(order.status || "pending").toUpperCase()}
                          </span>
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-white font-semibold">${order.total?.toFixed(2)}</span>
                          <span className="text-[#737373] text-xs">{order.items?.length} item(s) · {new Date(order.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <Link
                        to={`/orders/${order.order_id}`}
                        className="flex items-center gap-1.5 font-mono text-xs text-[#A3A3A3] hover:text-[#FF0055] border border-[#262626] hover:border-[#FF0055] px-3 py-2 transition-colors flex-shrink-0"
                        data-testid={`track-order-${order.order_id}`}
                      >
                        <MapPin size={12} /> TRACK
                      </Link>
                    </div>
                  ))}
                </div>
              )
            )}
          </div>

          {/* Right — Sidebar */}
          <div className="flex flex-col gap-5">
            {/* Token Meter */}
            <TokenMeter tokens={wallet?.glitch_tokens ?? 0} resetAt={wallet?.tokens_reset_at} />

            {/* Points Tier */}
            <PointsTier points={wallet?.glitch_points ?? 0} />

            {/* Referral */}
            <div className="bg-[#111111] border border-[#262626] p-5">
              <p className="glitch-label mb-3">REFERRAL PROGRAM</p>
              <p className="text-[#A3A3A3] text-xs mb-3">
                Earn <span className="text-[#FFEA00]">50 pts</span> for every friend who joins using your code.
              </p>
              <div className="flex items-center gap-2 bg-[#050505] border border-[#262626] px-3 py-2 mb-2">
                <span className="font-mono text-xs text-[#00FFCC] flex-1 truncate">{referral?.referral_code}</span>
                <button onClick={copyReferral} className="text-[#A3A3A3] hover:text-white transition-colors" data-testid="copy-referral-btn">
                  {copiedRef ? <Check size={14} className="text-[#39FF14]" /> : <Copy size={14} />}
                </button>
              </div>
              <p className="font-mono text-xs text-[#737373]">{referral?.referred_users_count ?? 0} users referred</p>
            </div>

            {/* Quick actions */}
            <div className="bg-[#111111] border border-[#262626] p-5">
              <p className="glitch-label mb-3">QUICK ACTIONS</p>
              <div className="flex flex-col gap-2">
                <Link to="/studio" className="glitch-btn-primary text-center text-xs py-3 justify-center" data-testid="dashboard-studio-btn">
                  <Zap size={12} /> CREATE NEW DESIGN
                </Link>
                <Link to="/vto" className="glitch-btn-secondary text-center text-xs py-3 justify-center">
                  <Camera size={12} /> VIRTUAL TRY-ON
                </Link>
                <Link to="/marketplace" className="glitch-btn-secondary text-center text-xs py-3 justify-center">
                  <TrendingUp size={12} /> BROWSE MARKETPLACE
                </Link>
              </div>
            </div>

            {/* Points log */}
            {wallet?.transactions?.length > 0 && (
              <div className="bg-[#111111] border border-[#262626] p-5">
                <p className="glitch-label mb-3">POINTS HISTORY</p>
                <div className="flex flex-col gap-2">
                  {wallet.transactions.slice(0, 6).map(t => (
                    <div key={t.txn_id} className="flex items-center gap-2">
                      <div className="flex-shrink-0">{TXN_ICONS[t.type] || <Star size={11} className="text-[#737373]" />}</div>
                      <span className="text-[#A3A3A3] text-xs truncate flex-1">{t.description}</span>
                      <span className="font-mono text-xs text-[#00FFCC] ml-2 flex-shrink-0">+{t.amount}</span>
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
