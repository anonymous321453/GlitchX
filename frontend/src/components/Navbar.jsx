import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { ShoppingBag, Zap, Menu, X, User, LogOut, LayoutDashboard, Store, Camera, Shield } from "lucide-react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/");
    setUserMenuOpen(false);
  };

  const navLinks = [
    { label: "STUDIO", href: "/studio", protected: true },
    { label: "MARKETPLACE", href: "/marketplace" },
    { label: "TRY-ON", href: "/vto", protected: true },
    { label: "DASHBOARD", href: "/dashboard", protected: true },
  ];

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-50 border-b border-white/10"
      style={{ background: "rgba(5,5,5,0.85)", backdropFilter: "blur(20px)" }}
      data-testid="navbar"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link
          to="/"
          className="font-heading text-xl font-black tracking-tighter text-white hover:text-[#FF0055] transition-colors"
          data-testid="navbar-logo"
        >
          GLITCH
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          {navLinks.map((link) => {
            if (link.protected && !user) return null;
            return (
              <Link
                key={link.href}
                to={link.href}
                className={`font-mono text-xs tracking-widest uppercase transition-colors ${
                  location.pathname === link.href
                    ? "text-[#FF0055]"
                    : "text-[#A3A3A3] hover:text-white"
                }`}
                data-testid={`nav-link-${link.label.toLowerCase()}`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-4">
          {/* Tokens badge */}
          {user && (
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 border border-[#262626] bg-[#111111]">
              <Zap size={12} className="text-[#FFEA00]" />
              <span className="font-mono text-xs text-[#FFEA00] tracking-wider">{user.glitch_tokens ?? 10}</span>
            </div>
          )}

          {/* Cart */}
          {user && (
            <Link
              to="/cart"
              className="relative p-2 text-[#A3A3A3] hover:text-white transition-colors"
              data-testid="navbar-cart-btn"
            >
              <ShoppingBag size={20} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#FF0055] text-white text-xs flex items-center justify-center font-bold">
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          {/* Auth */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 p-2 text-[#A3A3A3] hover:text-white transition-colors"
                data-testid="navbar-user-menu-btn"
              >
                {user.avatar ? (
                  <img src={user.avatar} alt="avatar" className="w-7 h-7 rounded-full border border-[#262626]" />
                ) : (
                  <User size={20} />
                )}
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 top-12 w-52 bg-[#111111] border border-[#262626] py-1 z-50">
                  <div className="px-4 py-3 border-b border-[#262626]">
                    <p className="text-white text-sm font-medium truncate">{user.name}</p>
                    <p className="text-[#A3A3A3] text-xs truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/dashboard"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2.5 text-[#A3A3A3] hover:text-white hover:bg-[#1A1A1A] text-sm transition-colors"
                    data-testid="nav-dashboard-link"
                  >
                    <LayoutDashboard size={14} /> Dashboard
                  </Link>
                  <Link
                    to="/vto"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2.5 text-[#A3A3A3] hover:text-white hover:bg-[#1A1A1A] text-sm transition-colors"
                    data-testid="nav-vto-link"
                  >
                    <Camera size={14} /> Virtual Try-On
                  </Link>
                  <Link
                    to="/marketplace"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-4 py-2.5 text-[#A3A3A3] hover:text-white hover:bg-[#1A1A1A] text-sm transition-colors"
                    data-testid="nav-marketplace-link"
                  >
                    <Store size={14} /> Marketplace
                  </Link>
                  {user?.role === "admin" && (
                    <Link
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2.5 text-[#FF0055] hover:text-white hover:bg-[#1A1A1A] text-sm transition-colors border-t border-[#262626]"
                      data-testid="nav-admin-link"
                    >
                      <Shield size={14} /> Admin Panel
                    </Link>
                  )}
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-[#FF0055] hover:bg-[#1A1A1A] text-sm transition-colors"
                    data-testid="navbar-logout-btn"
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-3">
              <Link
                to="/login"
                className="font-mono text-xs tracking-widest uppercase text-[#A3A3A3] hover:text-white transition-colors"
                data-testid="navbar-login-link"
              >
                LOGIN
              </Link>
              <Link
                to="/studio"
                className="glitch-btn-primary text-xs px-5 py-2.5"
                data-testid="navbar-studio-btn"
              >
                STUDIO
              </Link>
            </div>
          )}

          {/* Mobile menu */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="md:hidden text-[#A3A3A3] hover:text-white transition-colors"
            data-testid="navbar-mobile-menu-btn"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-[#262626] bg-[#050505] px-6 py-4 flex flex-col gap-4">
          {navLinks.map((link) => {
            if (link.protected && !user) return null;
            return (
              <Link
                key={link.href}
                to={link.href}
                onClick={() => setMenuOpen(false)}
                className="font-mono text-xs tracking-widest uppercase text-[#A3A3A3] hover:text-white transition-colors"
              >
                {link.label}
              </Link>
            );
          })}
          {!user && (
            <>
              <Link to="/login" onClick={() => setMenuOpen(false)} className="font-mono text-xs tracking-widest uppercase text-[#A3A3A3]">LOGIN</Link>
              <Link to="/signup" onClick={() => setMenuOpen(false)} className="glitch-btn-primary text-center text-xs">SIGN UP</Link>
            </>
          )}
          {user && (
            <button onClick={handleLogout} className="font-mono text-xs tracking-widest uppercase text-[#FF0055] text-left">SIGN OUT</button>
          )}
        </div>
      )}
    </nav>
  );
}
