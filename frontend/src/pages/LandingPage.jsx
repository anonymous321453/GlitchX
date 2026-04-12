import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, Zap, Star, TrendingUp, Package, ShoppingBag } from "lucide-react";
import Footer from "../components/Footer";

const CATEGORIES = [
  { id: "sneakers", label: "SNEAKERS", emoji: "👟", price: "$149.99" },
  { id: "tshirt", label: "T-SHIRTS", emoji: "👕", price: "$49.99" },
  { id: "hoodie", label: "HOODIES", emoji: "🧥", price: "$89.99" },
  { id: "sweatshirt", label: "SWEATSHIRTS", emoji: "👔", price: "$79.99" },
  { id: "cap", label: "CAPS", emoji: "🧢", price: "$39.99" },
];

const COLORS = [
  { key: "obsidian", name: "Obsidian", hex: "#0a0a0a" },
  { key: "chalk", name: "Chalk", hex: "#f5f5f5" },
  { key: "cobalt", name: "Cobalt", hex: "#2563eb" },
  { key: "crimson", name: "Crimson", hex: "#dc2626" },
  { key: "forest", name: "Forest", hex: "#16a34a" },
  { key: "marigold", name: "Marigold", hex: "#f59e0b" },
  { key: "slate", name: "Slate", hex: "#64748b" },
  { key: "navy", name: "Navy", hex: "#1e40af" },
  { key: "sand", name: "Sand", hex: "#d4a574" },
  { key: "rose", name: "Rose", hex: "#f43f5e" },
];

const FEATURES = [
  {
    icon: <Zap size={24} className="text-[#FF0055]" />,
    title: "AI DESIGN ENGINE",
    desc: "Enter a theme. Our AI generates manufacturing-ready designs optimized for your product type and print method.",
  },
  {
    icon: <Star size={24} className="text-[#FFEA00]" />,
    title: "GLITCH WALLET",
    desc: "10 free AI generations per week. Earn more GLITCH Points through referrals and royalties.",
  },
  {
    icon: <TrendingUp size={24} className="text-[#00FFCC]" />,
    title: "PROOF OF DRIP",
    desc: "Purchase your design to publish it. Earn royalties every time someone buys your creation.",
  },
  {
    icon: <Package size={24} className="text-[#FF0055]" />,
    title: "FULL CATALOG",
    desc: "Sneakers, T-Shirts, Hoodies, Sweatshirts, and Caps — all in 10 core colorways, ready to print.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState("sneakers");

  return (
    <div className="bg-[#050505]">
      {/* ── HERO ──────────────────────────────────────────── */}
      <section
        className="relative min-h-screen flex items-center justify-center overflow-hidden"
        style={{
          backgroundImage: `url(https://static.prod-images.emergentagent.com/jobs/602166bd-96b0-4af5-9289-c16fd8c822ae/images/006d8064775db9f20b9f9eb87d9f4b67c84fea798d1f405a9d9c4ce44cf861be.png)`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-b from-[#050505]/60 via-[#050505]/40 to-[#050505]" />
        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 py-32 flex flex-col lg:flex-row items-center gap-16">
          {/* Text */}
          <div className="flex-1">
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="font-mono text-xs tracking-widest uppercase text-[#FF0055] mb-6"
            >
              AI-DRIVEN STREETWEAR ECOSYSTEM
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="font-heading font-black uppercase tracking-tighter leading-none text-white mb-6"
              style={{ fontSize: "clamp(52px, 8vw, 96px)" }}
            >
              DESIGN<br />YOUR<br /><span className="text-[#FF0055]">DRIP.</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-[#A3A3A3] text-lg leading-relaxed max-w-md mb-10"
            >
              One prompt. Manufacturing-ready designs for a synchronized wardrobe — sneakers, apparel, and caps.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <button
                onClick={() => navigate("/studio")}
                className="glitch-btn-primary"
                data-testid="hero-enter-studio-btn"
              >
                ENTER STUDIO <ArrowRight size={16} />
              </button>
              <button
                onClick={() => navigate("/marketplace")}
                className="glitch-btn-secondary"
                data-testid="hero-marketplace-btn"
              >
                EXPLORE MARKETPLACE
              </button>
            </motion.div>
          </div>

          {/* Hero image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
            className="flex-1 flex justify-center"
          >
            <img
              src="https://static.prod-images.emergentagent.com/jobs/602166bd-96b0-4af5-9289-c16fd8c822ae/images/d84b453fb341c605c1d25b99238e6c7200bf8291f657c80cc06b80790143fb73.png"
              alt="GLITCH Sneaker"
              className="w-80 lg:w-96 object-contain drop-shadow-2xl"
            />
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
          <span className="font-mono text-xs tracking-widest text-[#737373]">SCROLL</span>
          <div className="w-px h-12 bg-gradient-to-b from-[#737373] to-transparent" />
        </div>
      </section>

      {/* ── PRODUCT SELECTION HUB ─────────────────────────── */}
      <section className="py-24 max-w-7xl mx-auto px-6 md:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-12"
        >
          <p className="glitch-label mb-3">CANVAS SELECTION</p>
          <h2 className="font-heading text-3xl md:text-4xl font-bold uppercase tracking-tight text-white">
            CHOOSE YOUR CANVAS
          </h2>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4" data-testid="product-category-grid">
          {CATEGORIES.map((cat, i) => (
            <motion.button
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              onClick={() => { setActiveCategory(cat.id); navigate("/studio"); }}
              className={`glitch-card p-6 flex flex-col items-center gap-3 cursor-pointer text-center ${activeCategory === cat.id ? "neon-border-primary" : ""}`}
              data-testid={`category-card-${cat.id}`}
            >
              <span className="text-4xl">{cat.emoji}</span>
              <span className="font-heading text-sm font-bold uppercase tracking-tight text-white">{cat.label}</span>
              <span className="font-mono text-xs text-[#00FFCC]">{cat.price}</span>
            </motion.button>
          ))}
        </div>
      </section>

      {/* ── ASSET SHOWROOM ────────────────────────────────── */}
      <section className="py-24 bg-[#111111] border-y border-[#262626]">
        <div className="max-w-7xl mx-auto px-6 md:px-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-12"
          >
            <p className="glitch-label mb-3">ASSET SHOWROOM</p>
            <h2 className="font-heading text-3xl md:text-4xl font-bold uppercase tracking-tight text-white">
              50 BASE SAMPLES
            </h2>
            <p className="text-[#A3A3A3] text-sm mt-2">10 products × 10 colorways. Your canvas awaits.</p>
          </motion.div>

          {/* Color filter tabs */}
          <div className="flex gap-2 flex-wrap mb-8">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`font-mono text-xs tracking-wider px-4 py-2 transition-all ${
                  activeCategory === cat.id
                    ? "bg-[#FF0055] text-white"
                    : "border border-[#262626] text-[#A3A3A3] hover:border-white hover:text-white"
                }`}
                data-testid={`showroom-filter-${cat.id}`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Color swatches grid */}
          <div className="grid grid-cols-5 md:grid-cols-10 gap-3" data-testid="color-swatch-grid">
            {COLORS.map((color, i) => (
              <motion.div
                key={color.key}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="group cursor-pointer"
                onClick={() => navigate("/studio")}
                data-testid={`swatch-${color.key}`}
              >
                <div
                  className="aspect-square border border-[#262626] group-hover:border-[#FF0055] transition-all"
                  style={{ backgroundColor: color.hex }}
                />
                <p className="font-mono text-xs text-[#737373] mt-1.5 text-center truncate">{color.name}</p>
              </motion.div>
            ))}
          </div>
          <div className="mt-6 text-center">
            <span className="font-mono text-xs text-[#737373]">
              Showing {activeCategory} in 10 colorways. Click to customize in Studio.
            </span>
          </div>
        </div>
      </section>

      {/* ── LIFESTYLE IMAGE ───────────────────────────────── */}
      <section className="relative h-96 overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1770513632261-5fa6ee3bfa9d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDJ8MHwxfHNlYXJjaHw0fHxjeWJlcnB1bmslMjBzdHJlZXR3ZWFyfGVufDB8fHx8MTc3NTk5MjcxOHww&ixlib=rb-4.1.0&q=85"
          alt="Streetwear lifestyle"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-[#050505]/60 flex items-center justify-center">
          <div className="text-center">
            <p className="font-mono text-xs tracking-widest text-[#00FFCC] mb-3 uppercase">Proof of Drip Marketplace</p>
            <h2 className="font-heading text-3xl md:text-5xl font-black uppercase tracking-tighter text-white">
              BUY IT. OWN IT.<br />EARN FROM IT.
            </h2>
          </div>
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────────── */}
      <section className="py-24 max-w-7xl mx-auto px-6 md:px-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-12"
        >
          <p className="glitch-label mb-3">PLATFORM</p>
          <h2 className="font-heading text-3xl md:text-4xl font-bold uppercase tracking-tight text-white">
            THE ECOSYSTEM
          </h2>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((feat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glitch-card p-6"
            >
              <div className="mb-4">{feat.icon}</div>
              <h3 className="font-heading text-sm font-bold uppercase tracking-tight text-white mb-2">{feat.title}</h3>
              <p className="text-[#A3A3A3] text-sm leading-relaxed">{feat.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── WALLET FEATURE ───────────────────────────────── */}
      <section className="py-24 bg-[#111111] border-y border-[#262626]">
        <div className="max-w-7xl mx-auto px-6 md:px-12 flex flex-col lg:flex-row items-center gap-16">
          <div className="flex-1">
            <p className="glitch-label mb-3">TOKENOMICS</p>
            <h2 className="font-heading text-3xl md:text-4xl font-bold uppercase tracking-tight text-white mb-6">
              THE GLITCH WALLET
            </h2>
            <div className="flex flex-col gap-4 mb-8">
              {[
                { label: "10 FREE TOKENS", desc: "AI generations per week, resets every Sunday.", color: "#FFEA00" },
                { label: "REFERRAL POINTS", desc: "Earn 50 GLITCH Points for every friend you bring in.", color: "#00FFCC" },
                { label: "ROYALTY INCOME", desc: "Earn 15% on every sale of your published design.", color: "#FF0055" },
              ].map((item) => (
                <div key={item.label} className="flex gap-4 items-start">
                  <div className="w-1.5 h-1.5 mt-2 flex-shrink-0" style={{ background: item.color }} />
                  <div>
                    <span className="font-mono text-xs tracking-wider" style={{ color: item.color }}>{item.label}</span>
                    <p className="text-[#A3A3A3] text-sm mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={() => navigate("/signup")} className="glitch-btn-primary" data-testid="wallet-cta-btn">
              START EARNING <ArrowRight size={16} />
            </button>
          </div>
          <div className="flex-1 flex justify-center">
            <img
              src="https://static.prod-images.emergentagent.com/jobs/602166bd-96b0-4af5-9289-c16fd8c822ae/images/dbcd18d4fe8f134302f7860da2493bac00d120045c92680fffbf3e620847f5a4.png"
              alt="GLITCH Wallet Token"
              className="w-72 lg:w-80 object-contain"
            />
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────── */}
      <section className="py-32 max-w-7xl mx-auto px-6 md:px-12 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <p className="glitch-label mb-4">READY?</p>
          <h2
            className="font-heading font-black uppercase tracking-tighter text-white leading-none mb-8"
            style={{ fontSize: "clamp(40px, 7vw, 80px)" }}
          >
            TIME TO<br /><span className="text-[#FF0055]">GLITCH.</span>
          </h2>
          <button onClick={() => navigate("/studio")} className="glitch-btn-primary text-base px-12 py-5" data-testid="footer-cta-btn">
            ENTER THE STUDIO <ArrowRight size={18} />
          </button>
        </motion.div>
      </section>

      <Footer />
    </div>
  );
}
