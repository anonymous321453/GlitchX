import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Camera, Upload, ChevronLeft, ChevronRight, Check, Package } from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

// 6 curated streetwear avatars
const AVATARS = [
  {
    id: "avatar_1",
    label: "URBAN MALE",
    style: "Streetwear",
    url: "https://images.unsplash.com/photo-1763750581767-b367bcd6c117?crop=entropy&cs=srgb&fm=jpg&w=600&q=80",
    products: ["tshirt", "sneakers", "cap"],
  },
  {
    id: "avatar_2",
    label: "EDITORIAL M",
    style: "Minimal",
    url: "https://images.unsplash.com/photo-1760245773960-200dbe893696?crop=entropy&cs=srgb&fm=jpg&w=600&q=80",
    products: ["hoodie", "sweatshirt"],
  },
  {
    id: "avatar_3",
    label: "TACTICAL M",
    style: "Hypebeast",
    url: "https://images.unsplash.com/photo-1580934427036-f965c19c072b?crop=entropy&cs=srgb&fm=jpg&w=600&q=80",
    products: ["sneakers", "cap"],
  },
  {
    id: "avatar_4",
    label: "URBAN FEMALE",
    style: "Oversized",
    url: "https://images.unsplash.com/photo-1763935724017-471cbc57d105?crop=entropy&cs=srgb&fm=jpg&w=600&q=80",
    products: ["hoodie", "tshirt", "sweatshirt"],
  },
  {
    id: "avatar_5",
    label: "EDITORIAL F",
    style: "Warehouse",
    url: "https://images.unsplash.com/photo-1763935724014-e0e1a7da4112?crop=entropy&cs=srgb&fm=jpg&w=600&q=80",
    products: ["tshirt", "cap"],
  },
  {
    id: "avatar_6",
    label: "MONOCHROME",
    style: "B&W Editorial",
    url: "https://images.unsplash.com/photo-1706911996174-3a8722823730?crop=entropy&cs=srgb&fm=jpg&w=600&q=80",
    products: ["tshirt", "hoodie", "sweatshirt", "sneakers"],
  },
];

const PRODUCT_LABELS = {
  sneakers: "Sneakers", tshirt: "T-Shirt", hoodie: "Hoodie",
  sweatshirt: "Sweatshirt", cap: "Cap",
};

/** Lazy-loads a design image for the design selection panel */
function DesignThumb({ designId, colorHex, prompt, selected, onClick }) {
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

  return (
    <button
      onClick={onClick}
      className={`relative aspect-square border-2 transition-all overflow-hidden ${
        selected ? "border-[#FF0055] shadow-[0_0_16px_rgba(255,0,85,0.4)]" : "border-[#262626] hover:border-[#404040]"
      }`}
      data-testid={`vto-design-thumb-${designId}`}
    >
      {loadState === "loading" ? (
        <div className="w-full h-full flex items-center justify-center bg-[#1A1A1A]">
          <div className="flex gap-0.5">
            {[0, 1, 2].map(i => <div key={i} className="w-1 h-1 bg-[#FF0055]" style={{ animation: `blink 0.8s ${i * 0.2}s infinite` }} />)}
          </div>
        </div>
      ) : imgSrc ? (
        <img src={imgSrc} alt={prompt} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center" style={{ background: (colorHex || "#111") + "30" }}>
          <p className="font-mono text-xs text-white/40 p-1 text-center">{prompt?.slice(0, 14)}</p>
        </div>
      )}
      {selected && (
        <div className="absolute top-1 right-1 w-5 h-5 bg-[#FF0055] flex items-center justify-center">
          <Check size={10} className="text-white" />
        </div>
      )}
    </button>
  );
}

export default function VTO() {
  const { user } = useAuth();
  const [designs, setDesigns] = useState([]);
  const [loadingDesigns, setLoadingDesigns] = useState(true);
  const [selectedDesign, setSelectedDesign] = useState(null);
  const [selectedAvatar, setSelectedAvatar] = useState(null);
  const [avatarPage, setAvatarPage] = useState(0);
  const [designImage, setDesignImage] = useState(null);

  const AVATARS_PER_PAGE = 3;
  const totalAvatarPages = Math.ceil(AVATARS.length / AVATARS_PER_PAGE);
  const visibleAvatars = AVATARS.slice(avatarPage * AVATARS_PER_PAGE, (avatarPage + 1) * AVATARS_PER_PAGE);

  useEffect(() => {
    if (!user) return;
    axios.get(`${API}/designs/`, { withCredentials: true })
      .then(({ data }) => setDesigns(data))
      .catch(() => {})
      .finally(() => setLoadingDesigns(false));
  }, [user]);

  // Load full design image when a design is selected
  useEffect(() => {
    if (!selectedDesign) { setDesignImage(null); return; }
    setDesignImage(null);
    axios.get(`${API}/designs/${selectedDesign.design_id}`, { withCredentials: true })
      .then(({ data }) => setDesignImage(data.image_data || null))
      .catch(() => {});
  }, [selectedDesign]);

  const isReadyToPreview = selectedDesign && selectedAvatar;

  return (
    <div className="min-h-screen bg-[#050505]" data-testid="vto-page">
      <div className="max-w-7xl mx-auto px-6 md:px-12 py-12">

        {/* Header */}
        <div className="mb-10 flex items-start justify-between flex-wrap gap-4">
          <div>
            <p className="glitch-label mb-1">AI-POWERED</p>
            <h1 className="font-heading text-3xl md:text-4xl font-black uppercase tracking-tighter text-white">
              VIRTUAL TRY-ON
            </h1>
            <p className="text-[#A3A3A3] text-sm mt-1">
              Select a design and an avatar to preview your GLITCH creation.
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 border border-[#00FFCC]/40 bg-[#00FFCC]/5">
            <div className="w-2 h-2 rounded-full bg-[#00FFCC]" style={{ animation: "blink 2s infinite" }} />
            <span className="font-mono text-xs text-[#00FFCC] tracking-wider">BETA · PLACEHOLDER MODE</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* ── LEFT: Design Picker ───────────────────────────── */}
          <div className="lg:col-span-3">
            <div className="bg-[#111111] border border-[#262626] p-4 mb-4">
              <p className="glitch-label mb-3">YOUR DESIGNS</p>
              <p className="font-mono text-xs text-[#737373] mb-3">
                {designs.length} design{designs.length !== 1 ? "s" : ""} saved
              </p>

              {!user ? (
                <div className="text-center py-6">
                  <Package size={24} className="text-[#737373] mx-auto mb-2" />
                  <p className="text-[#A3A3A3] text-xs mb-3">Login to load your designs.</p>
                  <Link to="/login" className="glitch-btn-primary text-xs py-2">LOGIN</Link>
                </div>
              ) : loadingDesigns ? (
                <div className="flex justify-center py-6">
                  <div className="flex gap-1">{[0,1,2].map(i=><div key={i} className="w-1.5 h-1.5 bg-[#FF0055]" style={{animation:`blink 0.8s ${i*0.2}s infinite`}}/>)}</div>
                </div>
              ) : designs.length === 0 ? (
                <div className="text-center py-6">
                  <Package size={24} className="text-[#737373] mx-auto mb-2" />
                  <p className="text-[#A3A3A3] text-xs mb-3">No designs yet.</p>
                  <Link to="/studio" className="glitch-btn-primary text-xs py-2" data-testid="vto-go-to-studio-btn">
                    <Zap size={11} /> OPEN STUDIO
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {designs.map((d) => (
                    <DesignThumb
                      key={d.design_id}
                      designId={d.design_id}
                      colorHex={d.color_info?.hex}
                      prompt={d.prompt}
                      selected={selectedDesign?.design_id === d.design_id}
                      onClick={() => setSelectedDesign(d)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Design info card */}
            {selectedDesign && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-[#111111] border border-[#FF0055]/30 p-4"
                data-testid="vto-selected-design-info"
              >
                <p className="glitch-label mb-2">SELECTED</p>
                <p className="text-white text-sm font-medium truncate">{selectedDesign.name}</p>
                <p className="font-mono text-xs text-[#737373] mt-0.5 capitalize">
                  {PRODUCT_LABELS[selectedDesign.product_type]} · {selectedDesign.base_color}
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <div className="w-4 h-4 border border-[#262626]" style={{ background: selectedDesign.color_info?.hex }} />
                  <span className="font-mono text-xs text-[#A3A3A3] truncate">{selectedDesign.prompt?.slice(0, 30)}</span>
                </div>
              </motion.div>
            )}
          </div>

          {/* ── CENTER: Avatar Picker + Canvas ─────────────────── */}
          <div className="lg:col-span-9">

            {/* Avatar selector */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <p className="glitch-label">SELECT AVATAR</p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setAvatarPage(p => Math.max(0, p - 1))}
                    disabled={avatarPage === 0}
                    className="p-1.5 border border-[#262626] text-[#A3A3A3] hover:text-white disabled:opacity-30 transition-colors"
                    data-testid="vto-avatar-prev"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <span className="font-mono text-xs text-[#737373]">{avatarPage + 1} / {totalAvatarPages}</span>
                  <button
                    onClick={() => setAvatarPage(p => Math.min(totalAvatarPages - 1, p + 1))}
                    disabled={avatarPage >= totalAvatarPages - 1}
                    className="p-1.5 border border-[#262626] text-[#A3A3A3] hover:text-white disabled:opacity-30 transition-colors"
                    data-testid="vto-avatar-next"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                {visibleAvatars.map((avatar) => (
                  <button
                    key={avatar.id}
                    onClick={() => setSelectedAvatar(avatar)}
                    className={`relative overflow-hidden border-2 transition-all group ${
                      selectedAvatar?.id === avatar.id
                        ? "border-[#FF0055] shadow-[0_0_20px_rgba(255,0,85,0.3)]"
                        : "border-[#262626] hover:border-[#404040]"
                    }`}
                    data-testid={`vto-avatar-${avatar.id}`}
                  >
                    <div className="aspect-[3/4] relative overflow-hidden">
                      <img
                        src={avatar.url}
                        alt={avatar.label}
                        className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-transparent" />
                      <div className="absolute bottom-0 left-0 right-0 px-2 pb-2">
                        <p className="font-heading text-xs font-black text-white">{avatar.label}</p>
                        <p className="font-mono text-xs text-[#A3A3A3]">{avatar.style}</p>
                      </div>
                      {selectedAvatar?.id === avatar.id && (
                        <div className="absolute top-2 right-2 w-6 h-6 bg-[#FF0055] flex items-center justify-center">
                          <Check size={12} className="text-white" />
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Try-on canvas */}
            <div
              className="border border-[#262626] bg-[#111111] overflow-hidden"
              style={{ minHeight: 420, boxShadow: isReadyToPreview ? "0 0 40px rgba(255,0,85,0.1)" : "none", transition: "box-shadow 0.5s" }}
              data-testid="vto-canvas"
            >
              {/* Canvas header */}
              <div className="border-b border-[#262626] px-5 py-3 flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#FF0055]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#FFEA00]" />
                <div className="w-2.5 h-2.5 rounded-full bg-[#39FF14]" />
                <span className="font-mono text-xs text-[#737373] ml-2 tracking-widest">GLITCH.VTO PREVIEW</span>
                {isReadyToPreview && (
                  <span className="ml-auto font-mono text-xs text-[#00FFCC] px-2 py-0.5 border border-[#00FFCC]/30 bg-[#00FFCC]/10">
                    PREVIEW ACTIVE
                  </span>
                )}
              </div>

              <AnimatePresence mode="wait">
                {!selectedAvatar && !selectedDesign ? (
                  <motion.div
                    key="idle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center py-20 px-6 text-center"
                  >
                    <div className="w-16 h-16 border border-[#262626] flex items-center justify-center mb-4">
                      <Camera size={24} className="text-[#FF0055]" />
                    </div>
                    <p className="font-heading text-lg uppercase tracking-tight text-white mb-2">AWAITING SELECTION</p>
                    <p className="font-mono text-xs text-[#737373] max-w-xs">
                      Pick one of your designs on the left and an avatar above to generate your try-on preview.
                    </p>
                  </motion.div>
                ) : !selectedAvatar ? (
                  <motion.div key="pick-avatar" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center py-20 text-center"
                  >
                    <p className="font-mono text-xs text-[#737373]">Now select an avatar above to continue.</p>
                  </motion.div>
                ) : !selectedDesign ? (
                  <motion.div key="pick-design" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="flex flex-col items-center justify-center py-20 text-center"
                  >
                    <p className="font-mono text-xs text-[#737373]">Now select a design on the left to continue.</p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`${selectedAvatar.id}-${selectedDesign.design_id}`}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4 }}
                    className="p-4"
                    data-testid="vto-preview-panel"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Avatar display */}
                      <div className="relative overflow-hidden border border-[#262626]">
                        <div className="aspect-[3/4] relative">
                          <img
                            src={selectedAvatar.url}
                            alt={selectedAvatar.label}
                            className="w-full h-full object-cover object-top"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#050505]/40 to-transparent" />
                          <div className="absolute bottom-0 left-0 right-0 px-4 py-3 border-t border-[#262626]/50 bg-[#050505]/70">
                            <p className="font-heading text-sm font-black text-white">{selectedAvatar.label}</p>
                            <p className="font-mono text-xs text-[#A3A3A3]">{selectedAvatar.style}</p>
                          </div>
                        </div>
                      </div>

                      {/* Design overlay panel */}
                      <div className="flex flex-col gap-3">
                        {/* Design preview */}
                        <div className="border border-[#262626] bg-[#0D0D0D] overflow-hidden">
                          <div className="border-b border-[#262626] px-3 py-2">
                            <p className="glitch-label text-xs">DESIGN PREVIEW</p>
                          </div>
                          <div className="p-3 aspect-square flex items-center justify-center" style={{ background: (selectedDesign.color_info?.hex || "#111") + "15" }}>
                            {designImage ? (
                              <img src={designImage} alt="design" className="w-full h-full object-contain" />
                            ) : (
                              <div className="flex gap-1">
                                {[0,1,2].map(i=><div key={i} className="w-1.5 h-1.5 bg-[#FF0055]" style={{animation:`blink 0.8s ${i*0.2}s infinite`}}/>)}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Combo info */}
                        <div className="border border-[#262626] p-3 bg-[#0D0D0D]">
                          <p className="glitch-label text-xs mb-2">COMBINATION</p>
                          <div className="flex flex-col gap-1.5 text-xs">
                            <div className="flex justify-between">
                              <span className="text-[#737373] font-mono">AVATAR</span>
                              <span className="text-white font-mono">{selectedAvatar.label}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[#737373] font-mono">PRODUCT</span>
                              <span className="text-white font-mono">{PRODUCT_LABELS[selectedDesign.product_type]}</span>
                            </div>
                            <div className="flex justify-between items-center">
                              <span className="text-[#737373] font-mono">COLOR</span>
                              <div className="flex items-center gap-1.5">
                                <div className="w-3 h-3 border border-[#262626]" style={{ background: selectedDesign.color_info?.hex }} />
                                <span className="text-white font-mono capitalize">{selectedDesign.base_color}</span>
                              </div>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-[#737373] font-mono">PROMPT</span>
                              <span className="text-white font-mono truncate ml-2 max-w-[140px]">{selectedDesign.prompt?.slice(0, 20)}</span>
                            </div>
                          </div>
                        </div>

                        {/* AI overlay badge */}
                        <div className="border border-[#FFEA00]/30 bg-[#FFEA00]/5 px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-[#FFEA00]" style={{ animation: "blink 2s infinite" }} />
                            <p className="font-mono text-xs text-[#FFEA00]">AI DRAPING COMING SOON</p>
                          </div>
                          <p className="font-mono text-xs text-[#737373] mt-1">
                            Full 3D try-on with Vertex AI will be available in the next release.
                          </p>
                        </div>

                        <Link to="/cart" className="glitch-btn-primary text-center text-xs py-3 justify-center" data-testid="vto-add-to-cart-btn">
                          <ShoppingBag size={13} /> ORDER THIS DESIGN
                        </Link>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Magic Mirror placeholder */}
            <div className="mt-8 border border-[#262626] bg-[#111111]" data-testid="vto-magic-mirror">
              <div className="border-b border-[#262626] px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Camera size={14} className="text-[#00FFCC]" />
                  <span className="font-mono text-xs tracking-widest text-white">MAGIC MIRROR</span>
                </div>
                <span className="font-mono text-xs px-2 py-0.5 border border-[#00FFCC]/30 text-[#00FFCC] bg-[#00FFCC]/10">
                  COMING SOON
                </span>
              </div>
              <div className="p-8 flex flex-col md:flex-row items-center gap-8">
                {/* Upload area */}
                <div
                  className="flex-1 border-2 border-dashed border-[#262626] hover:border-[#00FFCC]/40 transition-colors flex flex-col items-center justify-center py-10 cursor-not-allowed opacity-60"
                  data-testid="vto-magic-mirror-upload"
                >
                  <Upload size={28} className="text-[#737373] mb-3" />
                  <p className="font-heading text-sm uppercase tracking-tight text-white mb-1">UPLOAD YOUR PHOTO</p>
                  <p className="font-mono text-xs text-[#737373] text-center">
                    Drag & drop or click to upload a full-body photo.<br />
                    AI will drape your design directly onto you.
                  </p>
                  <span className="mt-4 font-mono text-xs px-3 py-1 border border-[#737373]/30 text-[#737373]">
                    UNLOCKS WITH VERTEX AI INTEGRATION
                  </span>
                </div>
                {/* Info panel */}
                <div className="md:w-64 flex flex-col gap-3">
                  <p className="glitch-label">HOW IT WORKS</p>
                  {[
                    { step: "01", text: "Upload a full-body photo of yourself" },
                    { step: "02", text: "Select any design from your Studio" },
                    { step: "03", text: "AI drapes the design onto your body in real-time" },
                    { step: "04", text: "Share, download or order instantly" },
                  ].map(({ step, text }) => (
                    <div key={step} className="flex items-start gap-3">
                      <span className="font-heading text-sm font-black text-[#FF0055] flex-shrink-0">{step}</span>
                      <p className="font-mono text-xs text-[#A3A3A3]">{text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Needed for consistent naming in VTO
const ShoppingBag = ({ size, className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
    <line x1="3" y1="6" x2="21" y2="6"/>
    <path d="M16 10a4 4 0 0 1-8 0"/>
  </svg>
);
