import React, { useState, useEffect, useCallback, useContext, createContext } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard, Users, ShoppingBag, Store, Trash2, Shield,
  ChevronLeft, ChevronRight, Search, RefreshCw,
  Package, DollarSign, AlertCircle, CheckCircle, X, Menu,
} from "lucide-react";

const API = process.env.REACT_APP_BACKEND_URL + "/api";

// ── TOAST CONTEXT ──────────────────────────────────────────
const ToastCtx = createContext(null);

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const add = useCallback((msg, type = "success") => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={add}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`px-4 py-2.5 border font-mono text-xs flex items-center gap-2 shadow-lg transition-all ${
              t.type === "error"
                ? "bg-[#FF0055]/10 border-[#FF0055]/40 text-[#FF0055]"
                : "bg-[#39FF14]/10 border-[#39FF14]/40 text-[#39FF14]"
            }`}
            data-testid="admin-toast"
          >
            {t.type === "error" ? <AlertCircle size={12} /> : <CheckCircle size={12} />}
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

function useToast() { return useContext(ToastCtx); }

const STATUS_COLORS = {
  pending:    { bg: "bg-[#FFEA00]/10", text: "text-[#FFEA00]", border: "border-[#FFEA00]/30" },
  processing: { bg: "bg-[#00FFCC]/10", text: "text-[#00FFCC]", border: "border-[#00FFCC]/30" },
  shipped:    { bg: "bg-[#A78BFA]/10", text: "text-[#A78BFA]", border: "border-[#A78BFA]/30" },
  delivered:  { bg: "bg-[#39FF14]/10", text: "text-[#39FF14]", border: "border-[#39FF14]/30" },
  cancelled:  { bg: "bg-[#FF0055]/10", text: "text-[#FF0055]", border: "border-[#FF0055]/30" },
  paid:       { bg: "bg-[#39FF14]/10", text: "text-[#39FF14]", border: "border-[#39FF14]/30" },
  unpaid:     { bg: "bg-[#737373]/10", text: "text-[#737373]",  border: "border-[#737373]/30" },
};

function StatusBadge({ status }) {
  const s = STATUS_COLORS[status?.toLowerCase()] || STATUS_COLORS.unpaid;
  return (
    <span className={`font-mono text-xs px-2 py-0.5 border ${s.bg} ${s.text} ${s.border}`}>
      {status?.toUpperCase()}
    </span>
  );
}

function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="bg-[#111111] border border-[#262626] p-6 max-w-sm w-full">
        <div className="flex items-start gap-3 mb-5">
          <AlertCircle size={20} className="text-[#FF0055] mt-0.5 flex-shrink-0" />
          <p className="text-white text-sm">{message}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onConfirm} className="flex-1 glitch-btn-primary text-xs py-2.5 justify-center" data-testid="confirm-yes-btn">CONFIRM</button>
          <button onClick={onCancel} className="flex-1 glitch-btn-secondary text-xs py-2.5 justify-center" data-testid="confirm-no-btn">CANCEL</button>
        </div>
      </div>
    </div>
  );
}

// ── OVERVIEW PANEL ─────────────────────────────────────────
function Overview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/admin/stats`, { withCredentials: true })
      .then(({ data }) => setStats(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cards = stats ? [
    { label: "TOTAL USERS",     value: stats.total_users,     color: "#00FFCC", icon: <Users size={18} className="text-[#00FFCC]" /> },
    { label: "TOTAL REVENUE",   value: `$${stats.total_revenue.toLocaleString()}`, color: "#39FF14", icon: <DollarSign size={18} className="text-[#39FF14]" /> },
    { label: "TOTAL ORDERS",    value: stats.total_orders,    color: "#FFEA00", icon: <ShoppingBag size={18} className="text-[#FFEA00]" /> },
    { label: "PENDING ORDERS",  value: stats.pending_orders,  color: "#FF0055", icon: <AlertCircle size={18} className="text-[#FF0055]" /> },
    { label: "ACTIVE LISTINGS", value: stats.active_listings, color: "#A78BFA", icon: <Store size={18} className="text-[#A78BFA]" /> },
    { label: "TOTAL DESIGNS",   value: stats.total_designs,   color: "#A3A3A3", icon: <Package size={18} className="text-[#A3A3A3]" /> },
  ] : [];

  if (loading) return <LoadingDots />;

  return (
    <div>
      <SectionHeader title="PLATFORM OVERVIEW" subtitle="Real-time metrics across the GLITCH ecosystem" />
      <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-[#111111] border border-[#262626] p-5" data-testid={`admin-stat-${c.label.toLowerCase().replace(/\s/g,"-")}`}>
            <div className="flex items-center gap-2 mb-3">{c.icon}<span className="glitch-label text-xs">{c.label}</span></div>
            <span className="font-heading text-2xl font-black" style={{ color: c.color }}>{c.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── USERS PANEL ────────────────────────────────────────────
function UsersPanel() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(null);
  const LIMIT = 15;
  const toast = useToast();

  const fetchUsers = useCallback(() => {
    setLoading(true);
    axios.get(`${API}/admin/users`, {
      params: { skip, limit: LIMIT, search: query || undefined },
      withCredentials: true,
    }).then(({ data }) => {
      setUsers(data.users);
      setTotal(data.total);
    }).catch(() => toast("Failed to load users", "error")).finally(() => setLoading(false));
  }, [skip, query, toast]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const changeRole = async (userId, role) => {
    try {
      await axios.patch(`${API}/admin/users/${userId}`, { role }, { withCredentials: true });
      toast(`Role updated to ${role}`);
      fetchUsers();
    } catch { toast("Failed to update role", "error"); }
  };

  const deleteUser = async (userId) => {
    try {
      await axios.delete(`${API}/admin/users/${userId}`, { withCredentials: true });
      toast("User deleted");
      fetchUsers();
    } catch { toast("Failed to delete user", "error"); }
    setConfirm(null);
  };

  return (
    <div>
      {confirm && (
        <ConfirmModal
          message={confirm.message}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
      <SectionHeader title="USER MANAGEMENT" subtitle={`${total} users registered`} />
      <div className="flex gap-3 mb-4">
        <div className="flex-1 flex items-center gap-2 bg-[#111111] border border-[#262626] px-3">
          <Search size={14} className="text-[#737373]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { setSkip(0); setQuery(search); } }}
            placeholder="Search by name or email..."
            className="flex-1 bg-transparent font-mono text-xs text-white placeholder-[#737373] py-2.5 outline-none"
            data-testid="admin-user-search"
          />
        </div>
        <button onClick={() => { setSkip(0); setQuery(search); }} className="glitch-btn-secondary px-4 py-2.5 text-xs" data-testid="admin-user-search-btn">
          SEARCH
        </button>
        <button onClick={() => { setSearch(""); setQuery(""); setSkip(0); }} className="p-2.5 border border-[#262626] text-[#A3A3A3] hover:text-white transition-colors">
          <RefreshCw size={14} />
        </button>
      </div>

      {loading ? <LoadingDots /> : (
        <div className="border border-[#262626] overflow-hidden">
          <table className="w-full text-xs" data-testid="admin-users-table">
            <thead>
              <tr className="border-b border-[#262626] bg-[#111111]">
                {["NAME / EMAIL", "ROLE", "TOKENS", "JOINED", "ACTIONS"].map(h => (
                  <th key={h} className="glitch-label px-4 py-3 text-left whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_id} className="border-b border-[#1A1A1A] hover:bg-[#0D0D0D] transition-colors" data-testid={`admin-user-row-${u.user_id}`}>
                  <td className="px-4 py-3">
                    <p className="text-white font-medium">{u.name}</p>
                    <p className="text-[#737373] font-mono">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.role} />
                  </td>
                  <td className="px-4 py-3 font-mono text-[#FFEA00]">{u.glitch_tokens ?? 0}</td>
                  <td className="px-4 py-3 text-[#737373] font-mono whitespace-nowrap">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <select
                        value={u.role}
                        onChange={(e) => changeRole(u.user_id, e.target.value)}
                        className="bg-[#1A1A1A] border border-[#262626] text-white font-mono text-xs px-2 py-1 outline-none"
                        data-testid={`admin-user-role-select-${u.user_id}`}
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                      <button
                        onClick={() => setConfirm({
                          message: `Delete user "${u.name}"? This cannot be undone.`,
                          onConfirm: () => deleteUser(u.user_id),
                        })}
                        className="p-1.5 text-[#737373] hover:text-[#FF0055] transition-colors"
                        data-testid={`admin-delete-user-${u.user_id}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-8 text-center text-[#737373] font-mono">No users found.</td></tr>
              )}
            </tbody>
          </table>
          <Pagination skip={skip} limit={LIMIT} total={total} onPrev={() => setSkip(s => Math.max(0, s - LIMIT))} onNext={() => setSkip(s => s + LIMIT)} />
        </div>
      )}
    </div>
  );
}

// ── ORDERS PANEL ───────────────────────────────────────────
function OrdersPanel() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const LIMIT = 15;
  const toast = useToast();

  const fetchOrders = useCallback(() => {
    setLoading(true);
    axios.get(`${API}/admin/orders`, {
      params: { skip, limit: LIMIT, status: statusFilter || undefined },
      withCredentials: true,
    }).then(({ data }) => {
      setOrders(data.orders);
      setTotal(data.total);
    }).catch(() => toast("Failed to load orders", "error")).finally(() => setLoading(false));
  }, [skip, statusFilter, toast]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const updateStatus = async (orderId, status) => {
    setUpdatingId(orderId);
    try {
      await axios.patch(`${API}/admin/orders/${orderId}`, { status }, { withCredentials: true });
      toast(`Order status → ${status}`);
      fetchOrders();
    } catch { toast("Failed to update order", "error"); }
    setUpdatingId(null);
  };

  return (
    <div>
      <SectionHeader title="ORDER MANAGEMENT" subtitle={`${total} orders total`} />
      <div className="flex gap-3 mb-4 flex-wrap">
        {["", "pending", "processing", "shipped", "delivered", "cancelled"].map((s) => (
          <button
            key={s || "all"}
            onClick={() => { setStatusFilter(s); setSkip(0); }}
            className={`font-mono text-xs px-3 py-1.5 border transition-colors ${statusFilter === s ? "border-[#FF0055] text-[#FF0055] bg-[#FF0055]/10" : "border-[#262626] text-[#A3A3A3] hover:border-white hover:text-white"}`}
            data-testid={`admin-order-filter-${s || "all"}`}
          >
            {s ? s.toUpperCase() : "ALL"}
          </button>
        ))}
      </div>

      {loading ? <LoadingDots /> : (
        <div className="border border-[#262626] overflow-hidden overflow-x-auto">
          <table className="w-full text-xs min-w-[700px]" data-testid="admin-orders-table">
            <thead>
              <tr className="border-b border-[#262626] bg-[#111111]">
                {["ORDER ID", "USER", "TOTAL", "STATUS", "PAYMENT", "DATE", "UPDATE STATUS"].map(h => (
                  <th key={h} className="glitch-label px-4 py-3 text-left whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.order_id} className="border-b border-[#1A1A1A] hover:bg-[#0D0D0D] transition-colors" data-testid={`admin-order-row-${o.order_id}`}>
                  <td className="px-4 py-3 font-mono text-[#A3A3A3]">#{o.order_id?.slice(-8)}</td>
                  <td className="px-4 py-3 text-[#A3A3A3] font-mono text-xs">{o.user_id?.slice(-8)}</td>
                  <td className="px-4 py-3 font-heading text-white font-bold">${o.total?.toFixed(2)}</td>
                  <td className="px-4 py-3"><StatusBadge status={o.status || "pending"} /></td>
                  <td className="px-4 py-3"><StatusBadge status={o.payment_status || "unpaid"} /></td>
                  <td className="px-4 py-3 text-[#737373] font-mono whitespace-nowrap">
                    {o.created_at ? new Date(o.created_at).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={o.status || "pending"}
                      onChange={(e) => updateStatus(o.order_id, e.target.value)}
                      disabled={updatingId === o.order_id}
                      className="bg-[#1A1A1A] border border-[#262626] text-white font-mono text-xs px-2 py-1 outline-none disabled:opacity-50"
                      data-testid={`admin-order-status-select-${o.order_id}`}
                    >
                      {["pending", "processing", "shipped", "delivered", "cancelled"].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-[#737373] font-mono">No orders found.</td></tr>
              )}
            </tbody>
          </table>
          <Pagination skip={skip} limit={LIMIT} total={total} onPrev={() => setSkip(s => Math.max(0, s - LIMIT))} onNext={() => setSkip(s => s + LIMIT)} />
        </div>
      )}
    </div>
  );
}

// ── LISTINGS PANEL ─────────────────────────────────────────
function ListingsPanel() {
  const [listings, setListings] = useState([]);
  const [total, setTotal] = useState(0);
  const [skip, setSkip] = useState(0);
  const [loading, setLoading] = useState(true);
  const [confirm, setConfirm] = useState(null);
  const LIMIT = 15;
  const toast = useToast();

  const fetchListings = useCallback(() => {
    setLoading(true);
    axios.get(`${API}/admin/listings`, {
      params: { skip, limit: LIMIT },
      withCredentials: true,
    }).then(({ data }) => {
      setListings(data.listings);
      setTotal(data.total);
    }).catch(() => toast("Failed to load listings", "error")).finally(() => setLoading(false));
  }, [skip, toast]);

  useEffect(() => { fetchListings(); }, [fetchListings]);

  const toggleActive = async (listingId, current) => {
    try {
      await axios.patch(`${API}/admin/listings/${listingId}`, { is_active: !current }, { withCredentials: true });
      toast(`Listing ${!current ? "activated" : "deactivated"}`);
      fetchListings();
    } catch { toast("Failed to update listing", "error"); }
  };

  const deleteListing = async (listingId) => {
    try {
      await axios.delete(`${API}/admin/listings/${listingId}`, { withCredentials: true });
      toast("Listing deleted");
      fetchListings();
    } catch { toast("Failed to delete listing", "error"); }
    setConfirm(null);
  };

  return (
    <div>
      {confirm && (
        <ConfirmModal
          message={confirm.message}
          onConfirm={confirm.onConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
      <SectionHeader title="MARKETPLACE LISTINGS" subtitle={`${total} listings total`} />

      {loading ? <LoadingDots /> : (
        <div className="border border-[#262626] overflow-hidden overflow-x-auto">
          <table className="w-full text-xs min-w-[600px]" data-testid="admin-listings-table">
            <thead>
              <tr className="border-b border-[#262626] bg-[#111111]">
                {["LISTING ID", "CREATOR", "PRICE", "PRODUCT", "STATUS", "ACTIONS"].map(h => (
                  <th key={h} className="glitch-label px-4 py-3 text-left whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {listings.map((l) => (
                <tr key={l.listing_id} className="border-b border-[#1A1A1A] hover:bg-[#0D0D0D] transition-colors" data-testid={`admin-listing-row-${l.listing_id}`}>
                  <td className="px-4 py-3 font-mono text-[#A3A3A3]">#{l.listing_id?.slice(-8)}</td>
                  <td className="px-4 py-3 font-mono text-[#A3A3A3]">{l.creator_user_id?.slice(-8)}</td>
                  <td className="px-4 py-3 font-heading text-white font-bold">${l.price?.toFixed(2)}</td>
                  <td className="px-4 py-3 text-[#A3A3A3] capitalize font-mono">{l.product_type}</td>
                  <td className="px-4 py-3">
                    <span className={`font-mono text-xs px-2 py-0.5 border ${l.is_active ? "bg-[#39FF14]/10 text-[#39FF14] border-[#39FF14]/30" : "bg-[#FF0055]/10 text-[#FF0055] border-[#FF0055]/30"}`}>
                      {l.is_active ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleActive(l.listing_id, l.is_active)}
                        className={`font-mono text-xs px-2 py-1 border transition-colors ${l.is_active ? "border-[#FFEA00]/40 text-[#FFEA00] hover:bg-[#FFEA00]/10" : "border-[#39FF14]/40 text-[#39FF14] hover:bg-[#39FF14]/10"}`}
                        data-testid={`admin-toggle-listing-${l.listing_id}`}
                      >
                        {l.is_active ? "DEACTIVATE" : "ACTIVATE"}
                      </button>
                      <button
                        onClick={() => setConfirm({
                          message: `Permanently delete this listing? This cannot be undone.`,
                          onConfirm: () => deleteListing(l.listing_id),
                        })}
                        className="p-1.5 text-[#737373] hover:text-[#FF0055] transition-colors"
                        data-testid={`admin-delete-listing-${l.listing_id}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {listings.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-[#737373] font-mono">No listings found.</td></tr>
              )}
            </tbody>
          </table>
          <Pagination skip={skip} limit={LIMIT} total={total} onPrev={() => setSkip(s => Math.max(0, s - LIMIT))} onNext={() => setSkip(s => s + LIMIT)} />
        </div>
      )}
    </div>
  );
}

// ── SHARED HELPERS ─────────────────────────────────────────
function SectionHeader({ title, subtitle }) {
  return (
    <div className="mb-6">
      <p className="glitch-label mb-1">{title}</p>
      <p className="text-[#A3A3A3] text-xs font-mono">{subtitle}</p>
    </div>
  );
}

function LoadingDots() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="flex gap-1.5">
        {[0, 1, 2].map(i => (
          <div key={i} className="w-2 h-2 bg-[#FF0055]" style={{ animation: `blink 0.8s ${i * 0.2}s infinite` }} />
        ))}
      </div>
    </div>
  );
}

function Pagination({ skip, limit, total, onPrev, onNext }) {
  const page = Math.floor(skip / limit) + 1;
  const totalPages = Math.ceil(total / limit);
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-[#262626] bg-[#0D0D0D]">
      <span className="font-mono text-xs text-[#737373]">Page {page} of {totalPages}</span>
      <div className="flex gap-2">
        <button onClick={onPrev} disabled={skip === 0} className="p-1.5 border border-[#262626] text-[#A3A3A3] hover:text-white disabled:opacity-30 transition-colors">
          <ChevronLeft size={14} />
        </button>
        <button onClick={onNext} disabled={skip + limit >= total} className="p-1.5 border border-[#262626] text-[#A3A3A3] hover:text-white disabled:opacity-30 transition-colors">
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

// ── MAIN ADMIN PAGE ────────────────────────────────────────
const NAV_ITEMS = [
  { id: "overview",  label: "OVERVIEW",  icon: LayoutDashboard },
  { id: "users",     label: "USERS",     icon: Users },
  { id: "orders",    label: "ORDERS",    icon: ShoppingBag },
  { id: "listings",  label: "LISTINGS",  icon: Store },
];

export default function Admin() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "admin")) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  if (authLoading || !user || user.role !== "admin") {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="flex gap-1.5">
          {[0, 1, 2].map(i => <div key={i} className="w-2 h-2 bg-[#FF0055]" style={{ animation: `blink 0.8s ${i * 0.2}s infinite` }} />)}
        </div>
      </div>
    );
  }

  const renderSection = () => {
    switch (activeSection) {
      case "overview":  return <Overview />;
      case "users":     return <UsersPanel />;
      case "orders":    return <OrdersPanel />;
      case "listings":  return <ListingsPanel />;
      default:          return <Overview />;
    }
  };

  return (
    <ToastProvider>
    <div className="min-h-screen bg-[#050505] flex" data-testid="admin-panel">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-16 left-0 h-[calc(100vh-4rem)] w-64 bg-[#0A0A0A] border-r border-[#262626] flex flex-col z-40 transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}
        data-testid="admin-sidebar"
      >
        {/* Sidebar header */}
        <div className="px-5 py-5 border-b border-[#262626]">
          <div className="flex items-center gap-2.5 mb-1">
            <Shield size={16} className="text-[#FF0055]" />
            <span className="font-heading text-sm font-black tracking-tight text-white">ADMIN PANEL</span>
          </div>
          <p className="font-mono text-xs text-[#737373]">{user.email}</p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-2">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => { setActiveSection(id); setSidebarOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 mb-1 font-mono text-xs tracking-widest uppercase transition-all ${
                activeSection === id
                  ? "bg-[#FF0055]/10 text-[#FF0055] border-l-2 border-[#FF0055]"
                  : "text-[#A3A3A3] hover:text-white hover:bg-[#111111] border-l-2 border-transparent"
              }`}
              data-testid={`admin-nav-${id}`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </nav>

        {/* Sidebar footer */}
        <div className="px-5 py-4 border-t border-[#262626]">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#39FF14]" style={{ animation: "blink 2s infinite" }} />
            <span className="font-mono text-xs text-[#737373]">SYSTEM ONLINE</span>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 md:ml-64">
        {/* Mobile topbar */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-[#262626] bg-[#0A0A0A]">
          <button onClick={() => setSidebarOpen(true)} className="text-[#A3A3A3] hover:text-white transition-colors" data-testid="admin-mobile-menu-btn">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <Shield size={14} className="text-[#FF0055]" />
            <span className="font-heading text-sm font-black text-white">ADMIN</span>
          </div>
          <span className="font-mono text-xs text-[#FF0055] ml-auto">
            {NAV_ITEMS.find(n => n.id === activeSection)?.label}
          </span>
        </div>

        <div className="p-6 md:p-10">
          {renderSection()}
        </div>
      </div>
    </div>
    </ToastProvider>
  );
}
