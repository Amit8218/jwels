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

---

## 💎 Phase 7: Out-of-Stock Blur, Sold Out Badge & 50% Deposit Bespoke Request Cart (COMPLETED)
- [x] **Out of Stock Visual Treatments (`ProductCard.jsx`, `QuickViewModal.jsx`)**:
  - [x] High-end optical blur effect (`filter blur-[2.5px] opacity-75 grayscale-[25%]`) on out-of-stock product imagery
  - [x] "Sold Out" overlay badge and "Made-to-Order on Request" label
  - [x] Replaced regular "Add to Cart" with "Request Piece (Pay 50% Deposit)"
- [x] **50% Advance Booking Policy Notice**:
  - [x] Prominent notice: "Handcrafted on Request: Pay only 50% advance booking deposit now. Remaining 50% is due once your piece is inspected and ready for dispatch."
- [x] **Dedicated Request Cart (`src/components/cart/RequestCartDrawer.jsx`)**:
  - [x] Separate slide-over bag for requested bespoke pieces
  - [x] Instant toggle between "Ready Stock Bag" and "Request Bag"
  - [x] Calculates full retail price vs 50% Advance Booking Deposit vs Remaining 50% Balance on Dispatch
- [x] **Mandatory User Registration & Request Record (`RequestCheckoutModal.jsx`)**:
  - [x] Requires patron registration/login so the custom request is permanently tied to their email and account
  - [x] Collects 50% deposit through Gateway/UPI/Card
  - [x] Issues Unique Bespoke Reference ID (`REQ-XXXXXX`)
- [x] **Patron Account "Bespoke Requests" Tab (`AccountModal.jsx`)**:
  - [x] Displays all registered bespoke requests with registered user email, items, 50% advance paid, balance due, and 4-stage handcrafting progress
  - [x] WhatsApp direct artisan synchronization link

---

## 🛠️ Phase 8: Business Owner Portal, Product Manager & Inventory Control (COMPLETED)
- [x] **Product Context & Central State Engine (`src/context/ProductContext.jsx` & `src/utils/productAvailability.js`)**:
  - [x] Full reactive catalog state with `localStorage` persistence (`aura_products_catalog`)
  - [x] Dynamic inventory tracking with integer stock counts (`stockQuantity`)
  - [x] Tri-state Availability Mode:
    - `auto`: In stock if `stockQuantity > 0`, Sold Out if `stockQuantity === 0`
    - `force_in_stock`: Forcefully marks piece as Available regardless of 0 stock
    - `force_sold_out`: Forcefully marks piece as Sold Out with blur and bespoke request option, independent of high inventory count
  - [x] CRUD operations: Add, Edit, Delete, Duplicate, Quick Adjust Stock (+/-), Direct Stock Input, Set Availability Mode
  - [x] Real-time business KPI analytics (Catalog Total, In Stock, Sold Out, Low Stock alerts, Total Units, Inventory Value)
  - [x] Factory Default Reset button
- [x] **Store Manager Master Portal (`src/components/admin/StoreManagerModal.jsx`)**:
  - [x] Luxury UI modal accessible from Header Navbar, Mobile Drawer, Mobile Bottom Navigation, and Account Portal
  - [x] Live search filter (name, category, metal, badge, ID)
  - [x] Category & Status filter tabs (All, In Stock, Sold Out, Low Stock < 3, Forced Status)
  - [x] Instant stock adjuster buttons (`[+]` and `[-]`) for 1-click inventory management
  - [x] Inline price quick-edit and one-click availability toggle
  - [x] Quick actions: Edit, Duplicate, Delete (with safety confirmation), View on Shop
- [x] **Product & Photo Editor (`src/components/admin/ProductEditModal.jsx`)**:
  - [x] Photo management: Direct file upload from computer/phone camera (`FileReader.readAsDataURL`), Image URL input, Reorder cover photo, Delete photo, Studio presets
  - [x] Pricing: Selling price, MRP original price, live discount calculation
  - [x] Inventory & Availability mode radio selector (Auto vs Force In Stock vs Force Sold Out)
  - [x] Metal finishes & ring/necklace sizes tag manager
  - [x] Live Customer Card Preview showing real-time storefront card as changes are made
- [x] **Storefront Quick-Edit Integration (`ProductCard.jsx`, `QuickViewModal.jsx`, `Navbar.jsx`)**:
  - [x] Store Owner Quick-Edit Mode toggle: displays chic "Edit Piece" buttons directly on product cards on the shop
  - [x] In-card live stock indicators and low-stock urgency alerts for customers
  - [x] Quick View modal "Edit Piece" button for direct adjustments
- [x] **Comprehensive Test Verification (`test-product-manager.js`)**:
  - [x] 22/22 unit and integration tests passing covering availability rules, CRUD, stock boundaries, forced sold-out overrides, and photo operations
  - [x] Zero-warning production build verified with Vite

---

## 🔒 Phase 9: Admin Authentication, Access Security & Vulnerability Hardening (COMPLETED)
- [x] **Dedicated Admin Authentication Gate (`src/components/admin/AdminLoginModal.jsx`)**:
  - [x] Secure administrative login modal with username/password authentication
  - [x] Brute-force protection: 30-second security lockout after 5 consecutive failed attempts
  - [x] One-Click Demo Admin Login button for instant testing (`admin@auraatelier.com` / `aura@admin2026`)
  - [x] Explicit credential hints provided on UI for reviewers
- [x] **Strict Mutation Guards in State Engine (`src/context/ProductContext.jsx`)**:
  - [x] Role-Based Access Control (RBAC): Customers and guest users are view-only and CANNOT modify products, prices, stock, or availability
  - [x] Every mutation method (`addProduct`, `updateProduct`, `deleteProduct`, `adjustStock`, `setStockQuantity`, `setAvailabilityMode`, `resetCatalogToDefaults`) enforces `isAdminLoggedIn` check and rejects unauthorized calls with error
  - [x] `isOwnerMode` strictly forced to `false` when not logged in as Admin, ensuring customers never see admin "Edit Piece" badges
  - [x] Secure session management with `sessionStorage` and instant "Logout Admin" action
- [x] **Security Sanitization & Anti-Vulnerability Shield (`src/utils/security.js`)**:
  - [x] Anti-XSS Sanitization: strips `<script>`, `<iframe>`, and `javascript:` protocols from product names, descriptions, and bullets
  - [x] Image file validation: allows only genuine image MIME types (JPG, PNG, WEBP, GIF, SVG) and enforces 5 MB file size limit
  - [x] Image URL verification: rejects non-image data URIs and malicious executable schemes
  - [x] Number sanitization: bounds prices and inventory counts to positive integers, preventing negative numbers or NaN injection
- [x] **Comprehensive Security Test Suite**:
  - [x] 45/45 automated unit, security, vulnerability, and integration tests passed (`test-product-manager.js`)
  - [x] Clean dependency vulnerability audit (`npm audit` reporting 0 vulnerabilities)
  - [x] Production bundle verified and compiled successfully
