import React from "react";
import { Link } from "react-router-dom";
import { Instagram, Twitter, Youtube } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-[#262626] bg-[#050505] pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Brutalist huge logo */}
        <div className="mb-12 overflow-hidden">
          <h2
            className="font-heading font-black uppercase tracking-tighter leading-none text-white select-none"
            style={{ fontSize: "clamp(60px, 15vw, 180px)", opacity: 0.06 }}
          >
            GLITCH
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-16">
          <div>
            <p className="glitch-label mb-4">Product</p>
            <div className="flex flex-col gap-2">
              <Link to="/studio" className="text-[#A3A3A3] hover:text-white text-sm transition-colors">AI Studio</Link>
              <Link to="/marketplace" className="text-[#A3A3A3] hover:text-white text-sm transition-colors">Marketplace</Link>
              <Link to="/" className="text-[#A3A3A3] hover:text-white text-sm transition-colors">Asset Showroom</Link>
            </div>
          </div>
          <div>
            <p className="glitch-label mb-4">Creator</p>
            <div className="flex flex-col gap-2">
              <Link to="/dashboard" className="text-[#A3A3A3] hover:text-white text-sm transition-colors">Dashboard</Link>
              <span className="text-[#A3A3A3] text-sm">Referral Program</span>
              <span className="text-[#A3A3A3] text-sm">GLITCH Points</span>
            </div>
          </div>
          <div>
            <p className="glitch-label mb-4">Platform</p>
            <div className="flex flex-col gap-2">
              <span className="text-[#A3A3A3] text-sm">About</span>
              <span className="text-[#A3A3A3] text-sm">Sustainability</span>
              <span className="text-[#A3A3A3] text-sm">Careers</span>
            </div>
          </div>
          <div>
            <p className="glitch-label mb-4">Legal</p>
            <div className="flex flex-col gap-2">
              <span className="text-[#A3A3A3] text-sm">Privacy Policy</span>
              <span className="text-[#A3A3A3] text-sm">Terms of Service</span>
              <span className="text-[#A3A3A3] text-sm">Cookie Policy</span>
            </div>
          </div>
        </div>

        <div className="border-t border-[#262626] pt-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <span className="font-heading text-lg font-black tracking-tighter text-white">GLITCH</span>
            <p className="text-[#737373] text-xs mt-1 font-mono">AI-DRIVEN STREETWEAR ECOSYSTEM</p>
          </div>
          <div className="flex items-center gap-4">
            <a href="#" className="text-[#A3A3A3] hover:text-white transition-colors"><Instagram size={18} /></a>
            <a href="#" className="text-[#A3A3A3] hover:text-white transition-colors"><Twitter size={18} /></a>
            <a href="#" className="text-[#A3A3A3] hover:text-white transition-colors"><Youtube size={18} /></a>
          </div>
          <p className="text-[#737373] font-mono text-xs">© 2025 GLITCH. ALL RIGHTS RESERVED.</p>
        </div>
      </div>
    </footer>
  );
}
