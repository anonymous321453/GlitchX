import React, { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { Copy, Check, Twitter, Share2, Zap, Store } from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

const PRODUCT_LABELS = {
  sneakers: "Sneakers", tshirt: "T-Shirt", hoodie: "Hoodie",
  sweatshirt: "Sweatshirt", cap: "Cap",
};

export default function DesignShare() {
  const { designId } = useParams();
  const [design, setDesign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl = window.location.href;

  useEffect(() => {
    axios.get(`${API}/designs/share/${designId}`)
      .then(({ data }) => setDesign(data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [designId]);

  const copyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const tweetLink = () => {
    const text = encodeURIComponent(`Check out this custom ${PRODUCT_LABELS[design?.product_type] || "design"} I created with GLITCH AI 🔥`);
    const url = encodeURIComponent(shareUrl);
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, "_blank", "noopener");
  };

  const nativeShare = async () => {
    if (!navigator.share) return;
    await navigator.share({
      title: design?.name || "GLITCH Design",
      text: `Check out my custom AI streetwear design on GLITCH`,
      url: shareUrl,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="flex gap-1.5">
          {[0,1,2].map(i=><div key={i} className="w-2 h-2 bg-[#FF0055]" style={{animation:`blink 0.8s ${i*0.2}s infinite`}}/>)}
        </div>
      </div>
    );
  }

  if (notFound || !design) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center gap-4 px-6 text-center" data-testid="share-not-found">
        <p className="font-heading text-2xl uppercase tracking-tighter text-white">Design Not Found</p>
        <p className="text-[#A3A3A3] text-sm">This design may have been removed or the link is invalid.</p>
        <Link to="/" className="glitch-btn-primary">GO TO GLITCH</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505]" data-testid="design-share-page">
      {/* Slim top bar */}
      <div className="border-b border-[#262626] bg-[#0A0A0A] px-6 py-3 flex items-center justify-between">
        <Link to="/" className="font-heading text-lg font-black uppercase tracking-tighter text-white">
          GLITCH<span className="text-[#FF0055]">.</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-[#737373]">AI STREETWEAR</span>
          <span className="w-1 h-1 rounded-full bg-[#737373]" />
          <span className="font-mono text-xs text-[#737373]">POWERED BY GEMINI</span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
          {/* Design image */}
          <div className="relative" data-testid="share-design-image">
            <div
              className="border border-[#262626] overflow-hidden"
              style={{
                background: (design.color_info?.hex || "#111") + "20",
                boxShadow: "0 0 60px rgba(255,0,85,0.08)",
              }}
            >
              {design.image_data ? (
                <img
                  src={design.image_data}
                  alt={design.name}
                  className="w-full aspect-square object-cover"
                />
              ) : (
                <div className="w-full aspect-square flex items-center justify-center">
                  <p className="font-heading text-sm uppercase tracking-tight text-white/40">{design.name}</p>
                </div>
              )}
            </div>

            {/* Watermark / branding corner */}
            <div className="absolute bottom-3 right-3 flex items-center gap-1.5 bg-[#050505]/80 px-2.5 py-1.5 border border-[#262626]">
              <div className="w-1.5 h-1.5 rounded-full bg-[#FF0055]" />
              <span className="font-heading text-xs font-black text-white">GLITCH</span>
            </div>
          </div>

          {/* Info panel */}
          <div className="flex flex-col gap-6">
            {/* Design info */}
            <div>
              <p className="glitch-label mb-2">AI DESIGN</p>
              <h1 className="font-heading text-2xl md:text-3xl font-black uppercase tracking-tighter text-white mb-2" data-testid="share-design-name">
                {design.name}
              </h1>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className="font-mono text-xs px-2 py-1 border border-[#262626] text-[#A3A3A3] capitalize">
                  {PRODUCT_LABELS[design.product_type]}
                </span>
                <div className="flex items-center gap-1.5">
                  <div className="w-4 h-4 border border-[#262626]" style={{ background: design.color_info?.hex }} />
                  <span className="font-mono text-xs text-[#A3A3A3] capitalize">{design.base_color}</span>
                </div>
                {design.is_published && (
                  <span className="font-mono text-xs px-2 py-1 border border-[#FF0055]/40 text-[#FF0055] bg-[#FF0055]/10">
                    ON MARKETPLACE
                  </span>
                )}
              </div>
              <div className="border-l-2 border-[#FF0055] pl-3">
                <p className="font-mono text-xs text-[#737373] mb-0.5">PROMPT</p>
                <p className="text-[#A3A3A3] text-sm italic">"{design.prompt}"</p>
              </div>
            </div>

            {/* Creator */}
            <div className="flex items-center gap-3 bg-[#111111] border border-[#262626] px-4 py-3">
              <div className="w-8 h-8 bg-[#FF0055]/20 border border-[#FF0055]/30 flex items-center justify-center font-heading text-sm font-black text-[#FF0055]">
                {design.creator_name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-mono text-xs text-[#737373]">CREATED BY</p>
                <p className="text-white text-sm font-semibold">{design.creator_name}</p>
              </div>
            </div>

            {/* Share buttons */}
            <div>
              <p className="glitch-label mb-3">SHARE THIS DESIGN</p>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={tweetLink}
                  className="flex items-center gap-2 px-4 py-2.5 border border-[#262626] bg-[#111111] font-mono text-xs text-white hover:border-white transition-colors"
                  data-testid="share-twitter-btn"
                >
                  <Twitter size={13} /> TWEET
                </button>
                <button
                  onClick={copyLink}
                  className="flex items-center gap-2 px-4 py-2.5 border border-[#262626] bg-[#111111] font-mono text-xs text-white hover:border-[#00FFCC] transition-colors"
                  data-testid="share-copy-btn"
                >
                  {copied ? <Check size={13} className="text-[#39FF14]" /> : <Copy size={13} />}
                  {copied ? "COPIED!" : "COPY LINK"}
                </button>
                {typeof navigator.share === "function" && (
                  <button
                    onClick={nativeShare}
                    className="flex items-center gap-2 px-4 py-2.5 border border-[#262626] bg-[#111111] font-mono text-xs text-white hover:border-white transition-colors"
                    data-testid="share-native-btn"
                  >
                    <Share2 size={13} /> SHARE
                  </button>
                )}
              </div>
              {/* URL display */}
              <div className="mt-3 flex items-center gap-2 bg-[#0D0D0D] border border-[#1A1A1A] px-3 py-2">
                <span className="font-mono text-xs text-[#737373] truncate flex-1">{shareUrl}</span>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-col gap-2">
              <Link to="/studio" className="glitch-btn-primary text-center justify-center text-xs py-3" data-testid="share-create-btn">
                <Zap size={13} /> CREATE YOUR OWN
              </Link>
              {design.is_published && (
                <Link to="/marketplace" className="glitch-btn-secondary text-center justify-center text-xs py-3" data-testid="share-marketplace-btn">
                  <Store size={13} /> SHOP MARKETPLACE
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
