# GLITCH — PRD & Architecture

## Project Overview
AI-driven streetwear ecosystem where a single thematic prompt generates product-specific, manufacturing-ready designs for a synchronized wardrobe.

**App URL:** https://ai-drip-studio-1.preview.emergentagent.com
**Last Updated:** April 2025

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
- `notifications.py` — MOCKED SendGrid + Twilio helpers

### Frontend Pages
- `/` — LandingPage (hero, product hub, asset showroom, features, wallet feature)
- `/login`, `/signup` — AuthPage (JWT + Google OAuth)
- `/studio` — AI Customizer Studio (protected)
- `/dashboard` — Creator Dashboard (protected)
- `/marketplace` — Proof of Drip Marketplace (public)
- `/cart` — Cart (protected)
- `/checkout` — Multi-step checkout (protected)
- `/order-success` — Order confirmation (protected)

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

---

## What's Been Implemented (April 2025)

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

### Frontend
- [x] Dark cyberpunk landing page (hero, product hub, showroom, features)
- [x] Auth page (email/password + Google OAuth button)
- [x] AuthCallback for Google OAuth session exchange
- [x] Protected routes with loading state
- [x] Navbar (tokens badge, cart count, user menu)
- [x] AI Studio (product/color/print type selector, prompt input, loader, result)
- [x] Creator Dashboard (stats, designs grid, orders, referral, points history)
- [x] Dashboard design cards with lazy-loaded AI images + lightbox modal (with download + delete)
- [x] Marketplace (filters, listing grid, buy flow)
- [x] Marketplace listing cards with lazy-loaded AI design thumbnails
- [x] Cart (items, qty control, remove, summary)
- [x] Checkout (multi-step: shipping → review → Stripe)
- [x] Order Success (payment polling)
- [x] Footer

---

## Prioritized Backlog

### P0 — Critical (Missing / Broken)
- [ ] Virtual Try-On (VTO) — placeholder only, needs Vertex AI credentials

### P1 — High Priority
- [ ] Enable SendGrid: add SENDGRID_API_KEY to .env
- [ ] Enable Twilio: add TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_PHONE_NUMBER to .env
- [ ] Avatar upload with object storage
- [ ] Design image viewer in Dashboard (currently shows text placeholder, no thumbnail from base64)
- [ ] Marketplace design images (currently showing color swatch placeholder, needs to load image_data from /api/marketplace/image/{design_id})
- [ ] Password reset / forgot password flow

### P2 — Nice to Have
- [ ] 3D avatar try-on (10 built-in avatars)
- [ ] Admin dashboard (manage orders, users, listings)
- [ ] Order tracking with shipping carrier integration
- [ ] Push notifications
- [ ] Social sharing for designs
- [ ] Design naming/editing in Studio
- [ ] Wishlist → Cart transfer button

---

## Next Action Items
1. Add SendGrid/Twilio credentials to /app/backend/.env to activate notifications
2. Build marketplace design image loading (call /api/marketplace/image/{id} to show actual AI designs)
3. Add design image thumbnails in Dashboard
4. Implement VTO placeholder UI (3D avatars page)
5. Add password reset flow
