# AURA ATELIER — Fine Minimalist Jewellery & Accessories

> **A luxury, minimalist, and mature e-commerce web application meticulously engineered for high conversion, aesthetic elegance, and seamless in-app browsing from Instagram and social platforms.**

---

## 🌟 Brand Vision & Design Philosophy

**AURA Atelier** is crafted with an architectural, quiet-luxury ethos—inspired by modern fine jewellery ateliers such as *Mejuri, Catbird, Cartier, and Missoma*. The aesthetic balances editorial typography, warm ivory canvas tones, subtle golden accents, and micro-interactions that convey craftsmanship, authenticity, and exclusivity.

---

## 📱 Engineered for Instagram In-App Browser & Mobile First

Traffic arriving from Instagram bio links, stories, and reels faces distinct technical constraints. AURA Atelier is specially tailored for these environments:

1. **Dynamic Viewport Height (`100dvh`)**: Immune to Instagram's sliding top/bottom chrome bars hiding CTA buttons.
2. **Thumb-Friendly Ergonomics**: Essential actions (Add to Cart, Wishlist, WhatsApp Enquiry, Mobile Sticky Bar) are placed in reachable thumb zones.
3. **Instant WhatsApp / Direct Checkout**: Alongside standard cart checkout, users can buy or enquire via WhatsApp with pre-filled product details in a single tap.
4. **Lightweight & High Performance**: Clean bundle footprint with responsive WebP/Unsplash imagery, zero layout shifts, and instantaneous slide-overs.
5. **No Disruptive Popups**: Thoughtful bottom sheets and toasts instead of aggressive modal popups that break in-app webviews.

---

## ✨ Core Features & Modules

### 1. Header & Navigation
- **Announcement Ticker**: Free shipping progress, warranty info, and seasonal promotions.
- **Minimalist Navigation**: Desktop mega-menu links; mobile slide-over drawer with curated collection links.
- **Global Actions**: Real-time Search modal, Wishlist counter, and Cart drawer trigger.

### 2. Editorial Hero & Collections
- **Cinematic Hero**: High-impact imagery with clear call-to-actions ("Explore Collection", "Shop New Arrivals").
- **Curated Category Grid**: Rings, Necklaces, Earrings, Bracelets, and Men's/Unisex Essentials.
- **Bespoke Craftsmanship Story**: Brand heritage, 18k Gold Vermeil, and conflict-free diamond narrative.

### 3. Product Catalog & Discovery
- **Filter & Sort**: Filter by metal (18k Solid Gold, 18k Gold Vermeil, 925 Sterling Silver, Rose Gold), price range, in-stock status, and collection.
- **Product Cards**: Dual-image hover swap, quick "Add to Cart", wishlist toggle, and discount badge.
- **Quick View Modal**: Inspect high-res gallery, size guide, metal selector, and stock status without leaving the feed.

### 4. Interactive Shopping Cart & Checkout
- **Slide-out Cart Drawer**:
  - Live Free Shipping threshold calculator with dynamic progress bar.
  - Quantity controls with auto-updating totals.
  - Coupon code redemption.
  - Dual Checkout options: **Seamless One-Page Checkout** or **Instant WhatsApp Order**.
- **Wishlist Drawer / Page**: Persistent wishlist saved across browser sessions using `localStorage`.

### 5. Mature E-Commerce Utilities
- **Interactive Ring & Size Guide**: Visual measurement tool ensuring zero purchase hesitation.
- **Jewellery Care Guide**: Instructions on maintaining 18k vermeil and 925 sterling pieces.
- **Verified Customer Reviews**: Photo ratings, social proof, and verified buyer badges.
- **Instagram "Shop the Look" Feed**: Visual social feed where customers can click directly on featured creator styles.
- **Newsletter Subscription**: Instant 10% welcome privilege discount code.

### 6. Interactive Payment Gateway & Patron Account Portal
- **Simulated Payment Gateway (Razorpay/Stripe styled)**:
  - Instant UPI (Dynamic QR Code, GPay, PhonePe, Paytm, CRED deep-links, VPA verification)
  - Credit & Debit Cards (Live format, CVC validation, 3D Secure OTP verification modal)
  - NetBanking for all major Indian & international banks
  - Cash on Delivery support with instant validation
- **Patron Authentication & Profile**:
  - Sign in, Sign up, and One-Click Demo Patron login ("Kiara Sharma")
  - VIP Member Tier ("Atelier Gold Patron") & Aura Reward Points balance (5% cashback)
- **Comprehensive Past Order History**:
  - Live 4-stage tracking timeline (Order Placed → Handcrafting in Atelier → Courier Dispatched → Delivered)
  - Detailed receipt breakdown with Tax Invoice Print/Download
  - "Buy Again" one-click re-order
- **Saved Delivery Destinations**:
  - Manage multiple addresses (Home, Studio/Work) with default destination selector

### 7. Atelier Store Manager & Business Owner Portal
- **Interactive Store Management Portal (`src/components/admin/StoreManagerModal.jsx`)**:
  - Accessible via Header Navbar ("Store Manager"), Mobile Navigation ("Manage"), and Patron Account Portal.
  - Real-time catalog KPI metrics: Total Pieces, In Stock, Sold Out, Low Stock Alerts, Total Units, and Catalog Valuation.
  - Full-text search and category filtering with status filters (In Stock, Sold Out, Low Stock, Forced Status).
- **Product & Photo Management (`src/components/admin/ProductEditModal.jsx`)**:
  - Add & Remove products dynamically with full `localStorage` persistence.
  - Photo Manager: Upload local photos directly from device/phone camera, paste image URLs, reorder cover photo, delete photos, or choose curated studio presets.
  - Price & Discount Management: Update regular selling price, MRP original price, and auto-compute customer savings %.
  - Material & Sizing: Configure metals (18K Gold Vermeil, 925 Sterling Silver, Rose Gold, etc.) and size options.
  - Real-time live card preview before publishing.
- **Dynamic Inventory Stock & Forced Availability Overrides**:
  - Quick 1-click `[+]` and `[-]` buttons to increment and decrement inventory stock units.
  - Direct stock quantity input with floor-at-zero protection.
  - **Force Availability Mode (Independent of Stock)**:
    - `Auto (Track Stock)`: Automatic sold-out state when stock hits 0.
    - `Force In Stock`: Force piece to stay available for order even if physical inventory count is 0.
    - `Force Sold Out`: Force piece to display "Sold Out" overlay badge, optical blur, and 50% deposit bespoke request option, even if stock is > 0.
- **Storefront Quick-Edit Mode**:
  - Store owners can browse the live storefront and click the discreet "Edit Piece" button directly on any product card to immediately tweak photos, prices, stock, or availability.

### 8. Unified Authentication & Role-Based Security
- **Unified Sign-In Gateway (`src/components/account/AuthModal.jsx` & `src/context/AuthContext.jsx`)**:
  - Single login entry point for patrons and store administrators.
  - Salted SHA-256 verification and brute-force protection (30-second lockout after 5 failed attempts).
  - Staff & Admin delegation managed inside the Store Manager portal with per-user passcodes.
- **Customer Role Restriction**:
  - Regular customers and patrons are strictly read-only and CANNOT see Store Manager controls or modify products, prices, stock, or availability.
  - Store mutations strictly reject unauthorized calls.
- **Anti-XSS & Input Sanitization (`src/utils/security.js`)**:
  - Strips HTML tags, dangerous script payloads, and executable URI schemes.
  - Enforces raster-only image file MIME types (SVG excluded) and 5MB size limit.
  - Prevents negative prices, invalid cart quantities, and negative stock numbers.
  - Includes static security headers (`public/_headers` and `vercel.json`) with strict CSP and anti-clickjacking policies.

---

## 🛠️ Tech Stack

- **Framework**: [React 19](https://react.dev/) + [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS v3/v4](https://tailwindcss.com/) with custom luxury color palette (Warm Sand, Noir, Champagne Gold, Muted Sage)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Animation & Transitions**: CSS Transitions & Hardware-accelerated micro-interactions
- **State Management**: Reactive React Context + `localStorage` persistence for Cart and Wishlist
- **Typography**: Playfair Display / Cormorant Garamond (Editorial Serif) + Inter / Plus Jakarta Sans (Clean Modern Sans)

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18.0 or higher)
- npm or pnpm

### Installation
```bash
# Clone or navigate to directory
cd jwels

# Install dependencies
npm install

# Start development server
npm run dev
```

### Production Build
```bash
# Build optimized static bundle
npm run build

# Preview build locally
npm run preview
```

---

## 📂 Project Structure

```
jwels/
├── public/                 # Static assets, favicon, icons
├── src/
│   ├── assets/             # Brand logos, badges
│   ├── components/         # Reusable UI components
│   │   ├── cart/           # CartDrawer, CartItem, FreeShippingBar
│   │   ├── common/         # Button, Badge, Modal, Toast
│   │   ├── layout/         # Header, Footer, AnnouncementBar, MobileBottomNav
│   │   ├── product/        # ProductCard, ProductGrid, QuickViewModal, FilterSort
│   │   └── sections/       # Hero, CategoryGrid, BrandStory, InstagramFeed, Reviews, SizeGuide
│   ├── context/            # CartContext, WishlistContext, ShopContext
│   ├── data/               # Rich dummy products, categories, reviews, FAQs
│   ├── styles/             # Global CSS and custom typography
│   ├── App.jsx             # Main application layout & routes/tabs
│   └── main.jsx            # Entry point
├── index.html              # HTML with luxury fonts and SEO meta tags
├── package.json            # Scripts & dependencies
├── README.md               # Project documentation
└── TODO.md                 # Development roadmap & execution tracker
```

---

## 📄 License
MIT © AURA ATELIER. All dummy product images are curated via Unsplash free high-resolution luxury editorial licences.

