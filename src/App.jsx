import React, { useState, useMemo } from "react";
import { CartProvider, useCart } from "./context/CartContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ProductProvider, useProducts } from "./context/ProductContext";
import { DEFAULT_STORE_SETTINGS, formatInlineBrandText } from "./utils/security";
import AnnouncementBar from "./components/layout/AnnouncementBar";
import Navbar from "./components/layout/Navbar";
import MobileBottomNav from "./components/layout/MobileBottomNav";
import Footer from "./components/layout/Footer";
import Hero from "./components/sections/Hero";
import BrandStory from "./components/sections/BrandStory";
import InstagramFeed from "./components/sections/InstagramFeed";
import CustomerReviews from "./components/sections/CustomerReviews";
import SearchModal from "./components/sections/SearchModal";
import ProductCard from "./components/product/ProductCard";
import FilterSort from "./components/product/FilterSort";
import QuickViewModal from "./components/product/QuickViewModal";
import RingSizeGuideModal from "./components/product/RingSizeGuideModal";
import CartDrawer from "./components/cart/CartDrawer";
import RequestCartDrawer from "./components/cart/RequestCartDrawer";
import WishlistDrawer from "./components/cart/WishlistDrawer";
import CheckoutModal from "./components/cart/CheckoutModal";
import RequestCheckoutModal from "./components/cart/RequestCheckoutModal";
import AuthModal from "./components/account/AuthModal";
import AccountModal from "./components/account/AccountModal";
import StoreManagerModal from "./components/admin/StoreManagerModal";
import ProductEditModal from "./components/admin/ProductEditModal";
import Toast from "./components/common/Toast";

import { CATEGORIES } from "./data/products";

function ShopContent() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [showInStockOnly, setShowInStockOnly] = useState(false);

  const { setIsRingGuideOpen } = useCart();
  const { products, storeSettings } = useProducts();
  const brandName = formatInlineBrandText(
    storeSettings?.brandName,
    DEFAULT_STORE_SETTINGS.brandName
  );

  const isBestsellerProduct = (p) =>
    String(p?.badge || "").trim().toLowerCase() === "bestseller";

  // Dynamic category counts synced with live products inventory (with Bestsellers right next to All Collections)
  const dynamicCategories = useMemo(() => {
    const allCat = CATEGORIES.find((c) => c.id === "all") || { id: "all", label: "All Collections" };
    const restCats = CATEGORIES.filter((c) => c.id !== "all");
    const ordered = [
      allCat,
      { id: "bestsellers", label: "Bestsellers" },
      ...restCats,
    ];
    return ordered.map((cat) => ({
      ...cat,
      count:
        cat.id === "all"
          ? products.length
          : cat.id === "bestsellers"
          ? products.filter(isBestsellerProduct).length
          : products.filter((p) => p.category === cat.id).length,
    }));
  }, [products]);

  // Filtered and Sorted Products from dynamic ProductContext
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Filter by Category or Bestseller badge
    if (activeCategory === "bestsellers") {
      result = result.filter(isBestsellerProduct);
    } else if (activeCategory !== "all") {
      result = result.filter((p) => p.category === activeCategory);
    }

    // Filter by In-Stock
    if (showInStockOnly) {
      result = result.filter((p) => p.inStock);
    }

    // Sorting
    if (sortBy === "price-low") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-high") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === "rating") {
      result.sort((a, b) => b.rating - a.rating);
    }

    return result;
  }, [products, activeCategory, sortBy, showInStockOnly]);

  return (
    <div className="min-h-screen flex flex-col bg-sand-50 selection:bg-gold-200 selection:text-noir-900 pb-16 lg:pb-0">
      {/* Toast notifications */}
      <Toast />

      {/* Top Announcements */}
      <AnnouncementBar />

      {/* Primary Sticky Header */}
      <Navbar
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />

      {/* Main Page Flow */}
      <main className="flex-1">
        {/* Compact Hero Tagline */}
        <Hero />

        {/* The Collection Grid (Immediately visible above the fold) */}
        <section id="shop-collection" className="pt-4 pb-12 sm:pt-6 sm:pb-16 scroll-mt-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-lg sm:text-2xl text-noir-950 font-light text-center mb-3 sm:mb-5">
              The {brandName} Collection
            </h2>

            {/* Filter and Sorting Controls */}
            <FilterSort
              categories={dynamicCategories}
              activeCategory={activeCategory}
              onSelectCategory={setActiveCategory}
              sortBy={sortBy}
              onSelectSort={setSortBy}
              showInStockOnly={showInStockOnly}
              onToggleInStock={() => setShowInStockOnly(!showInStockOnly)}
              totalItems={filteredProducts.length}
            />

            {/* Product Grid */}
            {filteredProducts.length === 0 ? (
              <div className="py-20 text-center bg-sand-100/50 border border-sand-200">
                <p className="font-serif text-lg text-stone-700">
                  No jewellery pieces matched your filter criteria.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory("all");
                    setShowInStockOnly(false);
                    setSortBy("featured");
                  }}
                  className="mt-4 bg-noir-950 text-sand-50 px-6 py-2.5 text-xs uppercase tracking-widest font-light hover:bg-gold-600 transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-7">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Brand Narrative & Material Integrity */}
        <BrandStory />

        {/* Instagram Social Feed & "Shop The Look" */}
        <InstagramFeed />

        {/* Client Testimonials & FAQ */}
        <CustomerReviews />
      </main>

      {/* Footer */}
      <Footer onOpenRingGuide={() => setIsRingGuideOpen(true)} />

      {/* Mobile Sticky Navigation (Instagram friendly) */}
      <MobileBottomNav
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />

      {/* Global Modals & Drawers */}
      <CartDrawer />
      <RequestCartDrawer />
      <WishlistDrawer />
      <QuickViewModal />
      <CheckoutModal />
      <RequestCheckoutModal />
      <RingSizeGuideModal />
      <SearchModal />
      <AuthModal />
      <AccountModal />
      <StoreManagerModal />
      <ProductEditModal />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ProductProvider>
        <CartProvider>
          <ShopContent />
        </CartProvider>
      </ProductProvider>
    </AuthProvider>
  );
}

