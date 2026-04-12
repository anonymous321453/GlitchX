import React, { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { Zap, RefreshCw, ShoppingBag, Heart, Download, ChevronRight, ChevronLeft } from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

const PRODUCT_TYPES = [
  { id: "sneakers", label: "SNEAKERS", short: "SHOES", price: 149.99 },
  { id: "tshirt", label: "T-SHIRT", short: "TEE", price: 49.99 },
  { id: "hoodie", label: "HOODIE", short: "HOOD", price: 89.99 },
  { id: "sweatshirt", label: "SWEATSHIRT", short: "CREW", price: 79.99 },
  { id: "cap", label: "CAP", short: "CAP", price: 39.99 },
];

const PRINT_TYPES = {
  sneakers: [{ id: "all_over_wrap", label: "All-Over Wrap" }, { id: "side_tongue", label: "Side & Tongue" }],
  tshirt: [{ id: "dtg", label: "DTG Print" }, { id: "embroidery", label: "Embroidery" }],
  hoodie: [{ id: "dtg", label: "DTG Print" }, { id: "embroidery", label: "Embroidery" }],
  sweatshirt: [{ id: "dtg", label: "DTG Print" }, { id: "embroidery", label: "Embroidery" }],
  cap: [{ id: "3d_embroidery", label: "3D Embroidery" }],
};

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

const SIZES = {
  sneakers: ["6", "7", "8", "9", "10", "11", "12"],
  tshirt: ["XS", "S", "M", "L", "XL", "2XL"],
  hoodie: ["XS", "S", "M", "L", "XL", "2XL"],
  sweatshirt: ["XS", "S", "M", "L", "XL", "2XL"],
  cap: ["One Size"],
};

const LOADER_FRAMES = [
  "INITIALIZING NEURAL MESH...",
  "ANALYZING THEME VECTOR...",
  "REMIXING DESIGN PROMPT...",
  "RENDERING FABRIC PALETTE...",
  "GENERATING ARTWORK...",
  "FINALIZING PRODUCTION FILE...",
];

export default function Studio() {
  const { user, refreshUser } = useAuth();
  const { addToCart } = useCart();

  const [productType, setProductType] = useState("sneakers");
  const [printType, setPrintType] = useState("all_over_wrap");
  const [baseColor, setBaseColor] = useState("obsidian");
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [loaderFrame, setLoaderFrame] = useState(0);
  const [design, setDesign] = useState(null);
  const [error, setError] = useState("");
  const [addedToCart, setAddedToCart] = useState(false);
  const [selectedSize, setSelectedSize] = useState("");
  const [showSizeSelect, setShowSizeSelect] = useState(false);
  const loaderRef = useRef(null);

  useEffect(() => {
    const prints = PRINT_TYPES[productType];
    if (prints?.length > 0) setPrintType(prints[0].id);
  }, [productType]);

  useEffect(() => {
    if (generating) {
      loaderRef.current = setInterval(() => {
        setLoaderFrame((f) => (f + 1) % LOADER_FRAMES.length);
      }, 800);
    } else {
      clearInterval(loaderRef.current);
    }
    return () => clearInterval(loaderRef.current);
  }, [generating]);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    if ((user?.glitch_tokens ?? 0) <= 0) {
      setError("No tokens remaining. They reset every Sunday.");
      return;
    }
    setGenerating(true);
    setError("");
    setDesign(null);
    setAddedToCart(false);
    setLoaderFrame(0);
    try {
      const { data } = await axios.post(`${API}/designs/generate`, {
        prompt: prompt.trim(),
        product_type: productType,
        print_type: printType,
        base_color: baseColor,
      }, { withCredentials: true });
      setDesign(data);
      await refreshUser();
    } catch (err) {
      setError(err.response?.data?.detail || "Generation failed. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const handleAddToCart = async () => {
    if (!design) return;
    const sizes = SIZES[productType];
    if (!selectedSize) {
      setShowSizeSelect(true);
      return;
    }
    try {
      await addToCart(productType, baseColor, selectedSize, 1, design.design_id);
      setAddedToCart(true);
      setShowSizeSelect(false);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to add to cart");
    }
  };

  const handleAddToWishlist = async () => {
    if (!design) return;
    try {
      await axios.post(`${API}/wishlist/add`, {
        product_type: productType,
        base_color: baseColor,
        design_id: design.design_id,
      }, { withCredentials: true });
    } catch {}
  };

  return (
    <div className="min-h-screen bg-[#050505]">
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <p className="glitch-label mb-1">AI CUSTOMIZER</p>
            <h1 className="font-heading text-3xl md:text-4xl font-black uppercase tracking-tighter text-white">
              STUDIO
            </h1>
          </div>
          {/* Token display */}
          <div className="flex items-center gap-3 px-5 py-3 border border-[#262626] bg-[#111111]" data-testid="token-counter">
            <Zap size={16} className="text-[#FFEA00]" />
            <div>
              <span className="font-heading text-xl font-black text-[#FFEA00]">{user?.glitch_tokens ?? 10}</span>
              <span className="font-mono text-xs text-[#737373] ml-2">TOKENS LEFT</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* ── LEFT PANEL (Configurator) ── */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {/* Product Type */}
            <div>
              <p className="glitch-label mb-3">PRODUCT TYPE</p>
              <div className="grid grid-cols-5 gap-2">
                {PRODUCT_TYPES.map((pt) => (
                  <button
                    key={pt.id}
                    onClick={() => setProductType(pt.id)}
                    className={`py-2 font-mono text-xs tracking-wider uppercase transition-all border ${
                      productType === pt.id
                        ? "border-[#FF0055] text-[#FF0055] bg-[#FF0055]/10"
                        : "border-[#262626] text-[#A3A3A3] hover:border-white hover:text-white"
                    }`}
                    data-testid={`product-type-${pt.id}`}
                  >
                    {pt.short}
                  </button>
                ))}
              </div>
            </div>

            {/* Print Type */}
            <div>
              <p className="glitch-label mb-3">PRINT TYPE</p>
              <div className="flex flex-col gap-2">
                {(PRINT_TYPES[productType] || []).map((pt) => (
                  <button
                    key={pt.id}
                    onClick={() => setPrintType(pt.id)}
                    className={`py-2.5 px-4 text-left font-mono text-xs tracking-wider uppercase transition-all border ${
                      printType === pt.id
                        ? "border-[#FF0055] text-[#FF0055] bg-[#FF0055]/10"
                        : "border-[#262626] text-[#A3A3A3] hover:border-white hover:text-white"
                    }`}
                    data-testid={`print-type-${pt.id}`}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Base Color */}
            <div>
              <p className="glitch-label mb-3">BASE COLOR</p>
              <div className="grid grid-cols-5 gap-2">
                {COLORS.map((c) => (
                  <button
                    key={c.key}
                    onClick={() => setBaseColor(c.key)}
                    title={c.name}
                    className={`group flex flex-col items-center gap-1 p-1.5 transition-all border ${
                      baseColor === c.key ? "border-[#FF0055]" : "border-transparent"
                    }`}
                    data-testid={`color-${c.key}`}
                  >
                    <div
                      className="w-full aspect-square border border-[#262626]"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="font-mono text-xs text-[#737373] hidden group-hover:block">{c.name.slice(0, 3)}</span>
                  </button>
                ))}
              </div>
              <p className="font-mono text-xs text-[#A3A3A3] mt-2">
                Selected: <span className="text-white">{COLORS.find((c) => c.key === baseColor)?.name}</span>
              </p>
            </div>

            {/* Prompt */}
            <div>
              <p className="glitch-label mb-3">THEME PROMPT</p>
              <div
                className="border border-[#262626] bg-[#111111] p-1"
                style={{ boxShadow: generating ? "0 0 20px rgba(0,255,204,0.2)" : "none", transition: "box-shadow 0.3s" }}
              >
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g. dragon fire, cyber jungle, sakura storm, space debris..."
                  className="w-full bg-transparent font-mono text-sm text-white placeholder-[#737373] p-3 resize-none outline-none"
                  rows={4}
                  data-testid="studio-prompt-input"
                  disabled={generating}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && e.ctrlKey) handleGenerate();
                  }}
                />
                <div className="border-t border-[#262626] px-3 py-2 flex items-center justify-between">
                  <span className="font-mono text-xs text-[#737373]">Ctrl+Enter to generate</span>
                  <span className={`font-mono text-xs ${prompt.length > 200 ? "text-[#FF0055]" : "text-[#737373]"}`}>
                    {prompt.length}/200
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={generating || !prompt.trim()}
              className="glitch-btn-primary w-full justify-center py-4"
              data-testid="studio-generate-btn"
            >
              {generating ? (
                <span className="flex items-center gap-2">
                  <span className="terminal-cursor" />
                  GENERATING...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Zap size={16} /> GENERATE DESIGN (-1 TOKEN)
                </span>
              )}
            </button>
          </div>

          {/* ── RIGHT PANEL (Output) ── */}
          <div className="lg:col-span-3">
            <div
              className="border border-[#262626] min-h-[500px] flex flex-col"
              data-testid="studio-output-panel"
              style={{
                background: "#111111",
                boxShadow: design ? "0 0 30px rgba(255,0,85,0.1)" : "none",
                transition: "box-shadow 0.5s",
              }}
            >
              {/* Panel header */}
              <div className="border-b border-[#262626] px-5 py-3 flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#FF0055]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#FFEA00]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#39FF14]" />
                <span className="font-mono text-xs text-[#737373] ml-2 tracking-widest">GLITCH.AI OUTPUT</span>
              </div>

              {/* Content */}
              <div className="flex-1 flex items-center justify-center p-6">
                {generating ? (
                  <div className="text-center w-full max-w-sm">
                    <div
                      className="border border-[#00FFCC]/30 p-8 mb-6"
                      style={{ boxShadow: "0 0 20px rgba(0,255,204,0.1)" }}
                    >
                      <div className="font-mono text-xs text-[#00FFCC] tracking-widest mb-4 uppercase">
                        {LOADER_FRAMES[loaderFrame]}
                      </div>
                      <div className="flex gap-2 justify-center">
                        {[0, 1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className="w-2 h-8 bg-[#FF0055]/60"
                            style={{ animation: `blink 0.6s ${i * 0.1}s infinite alternate` }}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="font-mono text-xs text-[#737373]">
                      Remixing prompt for {productType} × {COLORS.find((c) => c.key === baseColor)?.name}
                    </p>
                  </div>
                ) : design ? (
                  <div className="w-full">
                    {/* Design image */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="relative mb-6"
                    >
                      <img
                        src={design.image_data}
                        alt="Generated design"
                        className="w-full max-h-80 object-contain border border-[#262626]"
                        data-testid="generated-design-image"
                        style={{ background: COLORS.find((c) => c.key === baseColor)?.hex + "20" }}
                      />
                      <div className="absolute top-3 right-3">
                        <span className="font-mono text-xs px-2 py-1 bg-[#050505]/80 border border-[#262626] text-[#00FFCC]">
                          {printType.replace(/_/g, " ").toUpperCase()}
                        </span>
                      </div>
                    </motion.div>

                    {/* Design info */}
                    <div className="grid grid-cols-3 gap-3 mb-4 text-center">
                      {[
                        ["TYPE", PRODUCT_TYPES.find((p) => p.id === productType)?.label],
                        ["COLOR", COLORS.find((c) => c.key === baseColor)?.name],
                        ["PRICE", `$${PRODUCT_TYPES.find((p) => p.id === productType)?.price.toFixed(2)}`],
                      ].map(([k, v]) => (
                        <div key={k} className="border border-[#262626] py-2 px-3">
                          <p className="glitch-label text-xs">{k}</p>
                          <p className="text-white text-sm font-medium mt-0.5">{v}</p>
                        </div>
                      ))}
                    </div>

                    {/* Size selection */}
                    {showSizeSelect && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-4"
                      >
                        <p className="glitch-label mb-2">SELECT SIZE</p>
                        <div className="flex gap-2 flex-wrap">
                          {SIZES[productType]?.map((s) => (
                            <button
                              key={s}
                              onClick={() => setSelectedSize(s)}
                              className={`py-1.5 px-3 font-mono text-xs border transition-all ${
                                selectedSize === s
                                  ? "border-[#FF0055] text-[#FF0055]"
                                  : "border-[#262626] text-[#A3A3A3] hover:border-white"
                              }`}
                              data-testid={`size-${s}`}
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-3">
                      <button
                        onClick={handleAddToCart}
                        className="flex-1 glitch-btn-primary justify-center py-3"
                        data-testid="studio-add-to-cart-btn"
                      >
                        {addedToCart ? (
                          "ADDED TO CART ✓"
                        ) : showSizeSelect && selectedSize ? (
                          <><ShoppingBag size={14} /> CONFIRM SIZE</>
                        ) : (
                          <><ShoppingBag size={14} /> ADD TO CART</>
                        )}
                      </button>
                      <button
                        onClick={handleAddToWishlist}
                        className="glitch-btn-secondary px-4 py-3"
                        data-testid="studio-wishlist-btn"
                        title="Save to Wishlist"
                      >
                        <Heart size={16} />
                      </button>
                      <button
                        onClick={handleGenerate}
                        className="glitch-btn-secondary px-4 py-3"
                        data-testid="studio-regenerate-btn"
                        title="Generate Again"
                        disabled={generating}
                      >
                        <RefreshCw size={16} />
                      </button>
                    </div>

                    {error && (
                      <div className="mt-3 border border-[#FF0055]/40 bg-[#FF0055]/10 px-4 py-2 text-[#FF0055] text-xs font-mono" data-testid="studio-error-msg">
                        {error}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center">
                    {error ? (
                      <div className="border border-[#FF0055]/40 bg-[#FF0055]/10 px-6 py-4 text-[#FF0055] text-sm font-mono" data-testid="studio-error-msg">
                        {error}
                      </div>
                    ) : (
                      <>
                        <div className="w-16 h-16 border border-[#262626] mx-auto mb-4 flex items-center justify-center">
                          <Zap size={24} className="text-[#FF0055]" />
                        </div>
                        <p className="font-heading text-lg uppercase tracking-tight text-white mb-2">AWAITING PROMPT</p>
                        <p className="font-mono text-xs text-[#737373] max-w-xs mx-auto">
                          Enter a theme on the left and click GENERATE to create your design.
                        </p>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
