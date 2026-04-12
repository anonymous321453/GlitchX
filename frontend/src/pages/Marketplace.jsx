import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { motion } from "framer-motion";
import { ShoppingBag, Filter, Star, TrendingUp, Check } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import Footer from "../components/Footer";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

const CATEGORIES = [
  { id: "all", label: "ALL" },
  { id: "sneakers", label: "SNEAKERS" },
  { id: "tshirt", label: "T-SHIRTS" },
  { id: "hoodie", label: "HOODIES" },
  { id: "sweatshirt", label: "SWEATSHIRTS" },
  { id: "cap", label: "CAPS" },
];

/** Lazy-loads the published design image from the marketplace image endpoint */
function MarketplaceImage({ designId, colorHex, productType }) {
  const [imgSrc, setImgSrc] = useState(null);
  const [loadState, setLoadState] = useState("loading");

  useEffect(() => {
    if (!designId) { setLoadState("error"); return; }
    let cancelled = false;
    axios.get(`${API}/marketplace/image/${designId}`)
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
      <div className="w-full h-full flex flex-col items-center justify-center p-4" style={{ background: (colorHex || "#111") + "30" }}>
        <span className="font-heading text-sm font-bold uppercase text-white/50">{productType?.slice(0,4)}</span>
        <span className="font-mono text-xs text-[#737373] mt-1">AI DESIGN</span>
      </div>
    );
  }
  return <img src={imgSrc} alt="Design" className="w-full h-full object-cover" />;
}

export default function Marketplace() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (searchParams.get("success") === "1") {
      setSuccessMsg("Purchase successful! You now own this design.");
      setTimeout(() => setSuccessMsg(""), 5000);
    }
    fetchListings();
  }, [activeFilter]);

  const fetchListings = async () => {
    setLoading(true);
    try {
      const params = activeFilter !== "all" ? `?product_type=${activeFilter}` : "";
      const { data } = await axios.get(`${API}/marketplace${params}`);
      setListings(data);
    } catch {
      setListings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBuy = async (listingId) => {
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      const { data } = await axios.post(
        `${API}/marketplace/buy/${listingId}`,
        { origin_url: window.location.origin },
        { withCredentials: true }
      );
      if (data.url) window.location.href = data.url;
    } catch (err) {
      alert(err.response?.data?.detail || "Purchase failed");
    }
  };

  return (
    <div className="bg-[#050505] min-h-screen">
      {/* Hero */}
      <section
        className="relative py-24 border-b border-[#262626] overflow-hidden"
        style={{
          backgroundImage: `url(https://images.unsplash.com/photo-1770513632261-5fa6ee3bfa9d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDJ8MHwxfHNlYXJjaHw0fHxjeWJlcnB1bmslMjBzdHJlZXR3ZWFyfGVufDB8fHx8MTc3NTk5MjcxOHww&ixlib=rb-4.1.0&q=85)`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-[#050505]/80" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12">
          <p className="glitch-label mb-3">PROOF OF DRIP</p>
          <h1 className="font-heading text-4xl md:text-6xl font-black uppercase tracking-tighter text-white leading-none mb-4">
            MARKETPLACE
          </h1>
          <p className="text-[#A3A3A3] max-w-md text-sm">
            Community-designed streetwear. Buy a design, wear it, earn royalties when others do the same.
          </p>
          <div className="flex gap-6 mt-8">
            {[
              { icon: <TrendingUp size={14} className="text-[#00FFCC]" />, label: "Earn 15% Royalty" },
              { icon: <Star size={14} className="text-[#FFEA00]" />, label: "Proof of Drip" },
              { icon: <Check size={14} className="text-[#39FF14]" />, label: "Manufacturing Ready" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                {item.icon}
                <span className="font-mono text-xs text-[#A3A3A3]">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {successMsg && (
        <div className="bg-[#39FF14]/10 border-b border-[#39FF14]/30 px-6 py-3 text-center">
          <span className="font-mono text-xs text-[#39FF14] tracking-widest">{successMsg}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-6 md:px-12 py-12">
        {/* Filters */}
        <div className="flex items-center gap-3 mb-8 flex-wrap">
          <Filter size={14} className="text-[#737373]" />
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveFilter(cat.id)}
              className={`font-mono text-xs tracking-wider px-4 py-2 transition-all ${
                activeFilter === cat.id
                  ? "bg-[#FF0055] text-white"
                  : "border border-[#262626] text-[#A3A3A3] hover:border-white hover:text-white"
              }`}
              data-testid={`marketplace-filter-${cat.id}`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-24">
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className="w-2 h-2 bg-[#FF0055]" style={{ animation: `blink 0.8s ${i * 0.2}s infinite` }} />
              ))}
            </div>
          </div>
        ) : listings.length === 0 ? (
          <div className="border border-[#262626] p-16 text-center">
            <ShoppingBag size={32} className="text-[#737373] mx-auto mb-4" />
            <p className="font-heading text-xl uppercase tracking-tight text-white mb-2">No listings yet</p>
            <p className="text-[#A3A3A3] text-sm mb-6">Be the first to publish a design. Buy your creation in the Studio, then list it here.</p>
            <button onClick={() => navigate("/studio")} className="glitch-btn-primary text-xs" data-testid="marketplace-create-btn">
              CREATE IN STUDIO
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6" data-testid="marketplace-grid">
            {listings.map((listing, i) => (
              <motion.div
                key={listing.listing_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glitch-card overflow-hidden"
                data-testid={`listing-card-${listing.listing_id}`}
              >
                {/* Design thumbnail */}
                <div className="aspect-square bg-[#1A1A1A] relative overflow-hidden">
                  <MarketplaceImage
                    designId={listing.design_id}
                    colorHex={listing.design?.color_info?.hex}
                    productType={listing.product_type}
                  />
                  <div className="absolute top-2 left-2">
                    <span className="font-mono text-xs px-2 py-1 bg-[#050505]/80 text-[#00FFCC] border border-[#262626]">
                      {listing.product_type?.toUpperCase()}
                    </span>
                  </div>
                </div>
                {/* Info */}
                <div className="p-4">
                  <p className="text-white font-medium text-sm truncate">{listing.name}</p>
                  <p className="text-[#A3A3A3] text-xs mt-0.5">by {listing.creator_name}</p>
                  <div className="flex items-center justify-between mt-3">
                    <div>
                      <span className="font-heading text-lg font-black text-white">${listing.price?.toFixed(2)}</span>
                      <p className="font-mono text-xs text-[#00FFCC]">{listing.sales_count} sold</p>
                    </div>
                    <button
                      onClick={() => handleBuy(listing.listing_id)}
                      className="glitch-btn-primary text-xs px-4 py-2.5"
                      data-testid={`buy-listing-${listing.listing_id}`}
                    >
                      BUY
                    </button>
                  </div>
                  <p className="font-mono text-xs text-[#737373] mt-2">Earn {listing.royalty_percentage}% royalty if you resell</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
