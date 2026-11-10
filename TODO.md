# Development Roadmap & Execution Tracker (TODO)

Project: **AURA ATELIER — Luxury Minimalist Jewellery & Accessories Web Application**

---

## 📋 Phase 1: Project Scaffolding & Design Foundation
- [x] Initialize Vite + React project with modern tooling
- [x] Configure Tailwind CSS with luxury minimalist theme
- [x] Install Lucide React for consistent icons
- [x] Set up mobile viewport meta tags with `viewport-fit=cover` and dynamic viewport unit support (`100dvh`) for Instagram webview

---

## 💎 Phase 2: Rich Dummy Data Architecture (`src/data/`)
- [x] Curate 12+ high-end jewellery items across categories
- [x] Include multi-angle photography, metals, sizes, pricing, discounts, specifications
- [x] Curate customer testimonials with verified buyer badges
- [x] Create interactive FAQ and Ring Size measuring charts

---

## 🏗️ Phase 3: Global State & Storage (`src/context/`)
- [x] **CartContext**: Add to cart, quantity, dynamic free shipping meter, promo codes, LocalStorage sync
- [x] **WishlistContext**: Persistent wishlist with local storage
- [x] **ShopContext / UI State**: Search, quick view modal, mobile drawers

---

## 🎨 Phase 4: Core Components & Layout (`src/components/`)
- [x] **Announcement Ticker**
- [x] **Header & Navigation**
- [x] **Mobile Bottom Navigation Bar**
- [x] **Hero Section**
- [x] **Category Showcase**
- [x] **Product Grid & Filtering**
- [x] **Quick View Modal**
- [x] **Slide-Over Cart Drawer**
- [x] **Wishlist Drawer / Modal**
- [x] **Interactive Size Guide & Care Modal**
- [x] **Brand Philosophy & Social Proof**
- [x] **Footer**

---

## 📱 Phase 5: Instagram In-App Optimization & Testing
- [x] Mobile responsiveness with `pb-safe`
- [x] Dynamic viewport unit (`100dvh`)
- [x] WhatsApp direct order link generation
- [x] LocalStorage persistence for Cart and Wishlist
- [x] Production build verified

---

## 🔐 Phase 6: Authentication, Account Portal & Payment Gateway (COMPLETED)
- [x] **AuthContext (`src/context/AuthContext.jsx`)**:
  - [x] User state management with `localStorage` persistence
  - [x] Login, Signup, One-Click Demo Patron login, Logout
  - [x] Pre-seeded Demo Patron account ("Kiara Sharma", Gold Patron, 480 points)
  - [x] Realistic pre-populated past orders with multi-step status tracking
- [x] **Interactive Payment Gateway (`src/components/checkout/PaymentGatewayModal.jsx`)**:
  - [x] Razorpay / Stripe luxury styling modal
  - [x] UPI Tab with dynamic QR code & app deep-links (GPay, PhonePe, Paytm, CRED)
  - [x] Credit/Debit Card tab with live formatting, CVC validation, and 3D Secure OTP verification
  - [x] NetBanking (HDFC, ICICI, SBI, Axis) & Cash on Delivery validation
  - [x] Payment processing state & verified receipt issuance
- [x] **User Account Portal (`src/components/account/AccountModal.jsx`)**:
  - [x] Past Order History with 4-step status tracking (Order Placed, Handcrafting in Atelier, Dispatched, Delivered)
  - [x] Order Details breakdown (Items, metal, size, price, "Buy Again", "Print Tax Invoice")
  - [x] Saved Delivery Addresses manager (Add, Delete, Set Default)
  - [x] Atelier VIP Privilege Points & Rewards balance card (480 pts = ₹480 value)
- [x] **Auth Modal (`src/components/account/AuthModal.jsx`)**:
  - [x] Sign in / Create Account tabs
  - [x] One-Click Demo Patron login for instant review
- [x] **Full E-Commerce Integration**:
  - [x] Header user avatar / "Sign In" trigger
  - [x] Mobile bottom navigation "Orders / Account" button
  - [x] Checkout automatically links newly completed orders to logged-in user's history
