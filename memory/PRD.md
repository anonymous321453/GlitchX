# GLITCH — PRD & Architecture

## Project Overview
AI-driven streetwear ecosystem where a single thematic prompt generates product-specific, manufacturing-ready designs for a synchronized wardrobe.

**App URL:** https://ai-drip-studio-1.preview.emergentagent.com
**Last Updated:** Feb 2026

---

## Architecture

### Stack
- **Frontend:** React 18, Tailwind CSS, Framer Motion
- **Backend:** FastAPI (Python), Motor (async MongoDB)
- **Database:** MongoDB
- **AI:** Gemini Nano Banana via emergentintegrations (Emergent LLM Key)
- **Payments:** Stripe (emergentintegrations)
- **Auth:** JWT (httpOnly cookies) + Emergent-managed Google OAuth
- **Notifications:** SendGrid (email) + Twilio (SMS) — MOCKED with placeholder keys

### Backend Modules
- `server.py` — Main app, CORS, auth routes (register/login/logout/me/refresh/google-session), user profile routes, DB startup/seeding
- `design_routes.py` — Gemini AI design generation, design CRUD (`/api/designs/*`)
- `commerce_routes.py` — Products catalog, cart, wishlist, orders, Stripe checkout (`/api/products`, `/api/cart`, `/api/orders`, `/api/checkout/*`)
- `marketplace_routes.py` — Marketplace listings, Proof of Drip publish, tokenomics wallet/referral (`/api/marketplace`, `/api/wallet`, `/api/referral`)
- `admin_routes.py` — Admin-only endpoints: stats, user management, order management, listing management (`/api/admin/*`)
- `notifications.py` — MOCKED SendGrid + Twilio helpers

### Frontend Pages
- `/` — LandingPage (hero, product hub, asset showroom, features, wallet feature)
- `/login`, `/signup` — AuthPage (JWT + Google OAuth)
- `/studio` — AI Customizer Studio (protected)
- `/dashboard` — Creator Dashboard (protected)
- `/marketplace` — Proof of Drip Marketplace (public)
- `/vto` — Virtual Try-On (protected): pick saved design + avatar for try-on preview
- `/cart` — Cart (protected)
- `/checkout` — Multi-step checkout (protected)
- `/order-success` — Order confirmation (protected)
- `/admin` — Admin Panel (protected, admin-only): Overview, Users, Orders, Listings management

---

## User Personas
- Gen-Z/millennial streetwear enthusiasts (16-35)
- Sneakerheads and fashion-forward creators
- Side-hustle creators wanting passive royalty income

---

## Core Requirements (Static)
1. AI design generation via Gemini (1 token per generation)
2. 10 free tokens/week, reset every Sunday
3. JWT + Google OAuth authentication
4. Cart, wishlist, Stripe checkout
5. GLITCH Wallet with points system
6. Proof of Drip: buy first, then publish to marketplace
7. Creator royalties (15%) on marketplace sales
8. Referral program (50 pts each side)
9. Email (SendGrid) + SMS (Twilio) notifications
10. Admin panel for platform management

---

## What's Been Implemented (Feb 2026)

### Backend
- [x] JWT auth (register, login, logout, refresh, me)
- [x] Google OAuth session exchange
- [x] Brute force protection (5 attempts → 15min lockout)
- [x] User profiles with GLITCH wallet (tokens + points)
- [x] Token reset logic (every Sunday)
- [x] Referral code system (50pts each)
- [x] Gemini AI design generation with prompt remixing per product type
- [x] Product catalog (5 types × 10 colors = 50 SKUs)
- [x] Cart CRUD (add, update qty, remove, clear)
- [x] Wishlist CRUD
- [x] Stripe checkout session creation + status polling
- [x] Order creation and management
- [x] Marketplace listings (publish, browse, buy)
- [x] Proof of Drip gate (must purchase before publishing)
- [x] Royalty points distribution on marketplace sale
- [x] Wallet + transaction history endpoint
- [x] Admin seeding on startup
- [x] MOCKED SendGrid + Twilio (code ready, needs API keys)
- [x] Password reset flow (forgot-password token generation + reset-password endpoint)
- [x] Password reset token stored in DB with 1-hour expiry
- [x] Admin routes: GET /api/admin/stats, /api/admin/users, /api/admin/orders, /api/admin/listings
- [x] Admin routes: PATCH/DELETE for users, orders, listings (role-gated)

### Frontend
- [x] Dark cyberpunk landing page (hero, product hub, showroom, features)
- [x] Auth page (email/password + Google OAuth button)
- [x] AuthCallback for Google OAuth session exchange
- [x] Protected routes with loading state
- [x] Navbar (tokens badge, cart count, user menu with VTO + Admin links)
- [x] AI Studio (product/color/print type selector, prompt input, loader, result)
- [x] Creator Dashboard (stats, designs grid, orders, referral, points history)
- [x] Dashboard design cards with lazy-loaded AI images + lightbox modal (with download + delete)
- [x] Marketplace (filters, listing grid, buy flow)
- [x] Marketplace listing cards with lazy-loaded AI design thumbnails
- [x] Cart (items, qty control, remove, summary)
- [x] Checkout (multi-step: shipping → review → Stripe)
- [x] Order Success (payment polling)
- [x] Footer
- [x] Virtual Try-On (/vto): design picker from saved designs, 6-avatar selector, try-on canvas, Magic Mirror placeholder
- [x] Order tracking page `/orders/:orderId` with visual 4-step timeline (Placed→Manufacturing→Shipped→Delivered)
- [x] Social design sharing page `/share/:designId` (public, no auth) with Twitter, copy-link, native share
- [x] Wishlist→Cart transfer in Dashboard wishlist tab with size selector + MOVE TO CART button
- [x] Dashboard: TRACK button on each order row, SHARE button in DesignModal, WISHLIST tab (3rd tab)
---

## Prioritized Backlog

### P1 — High Priority (IN PROGRESS → DONE)
- [x] "Proof of Drip" marketplace publishing gate — users must purchase before publishing (PublishModal in Dashboard)
- [x] Tokenomics System: TokenMeter with live countdown, PointsTier (ROOKIE/HUSTLER/CREATOR/LEGEND), point_transactions for both referral sides

### P1 — High Priority (Remaining)
- [ ] Enable SendGrid: add SENDGRID_API_KEY to .env
- [ ] Enable Twilio: add TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_PHONE_NUMBER to .env

### P2 — Nice to Have
- [ ] Actual integration of Vertex AI VTO for Magic Mirror (real photo draping)
- [ ] Actual Stripe integration (replace mock)
- [ ] Order tracking with shipping carrier integration
- [ ] Push notifications
- [ ] Social sharing for designs
- [ ] Design naming/editing in Studio
- [ ] Wishlist → Cart transfer button
- [ ] Avatar upload for user profile with object storage

---

## Next Action Items
1. Add SendGrid/Twilio credentials to /app/backend/.env to activate notifications
2. Finalize "Proof of Drip" publishing gate
3. Tokenomics: weekly token reset logic and point accrual system
4. Real Stripe integration (when user provides Stripe API key)
