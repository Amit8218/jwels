import React, { useState, useEffect } from "react";
import { Search, Heart, ShoppingBag, Menu, X, Compass, HelpCircle, User, Sparkles, Sliders } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { useProducts } from "../../context/ProductContext";
import BrandWordmark from "../common/BrandWordmark";
import { formatInlineBrandText } from "../../utils/security";

export default function Navbar({ onSelectCategory, activeCategory }) {
  const {
    cartCount,
    wishlist,
    requestCount,
    setIsCartOpen,
    setIsRequestCartOpen,
    setIsWishlistOpen,
    setIsSearchOpen,
    setIsRingGuideOpen
  } = useCart();

  const { currentUser, setIsAuthModalOpen, setIsAccountModalOpen } = useAuth();
  const { setIsStoreManagerOpen, isAdminLoggedIn, storeSettings } = useProducts();

  const rawBrandName = storeSettings?.brandName || "AURA";
  const brandSubtitle = storeSettings?.brandSubtitle ?? "ATELIER";
  const logoUrl = storeSettings?.logoUrl || "";
  const brandName = formatInlineBrandText(rawBrandName, "AURA");
  const fullBrand = [brandName, formatInlineBrandText(brandSubtitle)].filter(Boolean).join(" ");

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { id: "all", label: "Shop All" },
    { id: "necklaces", label: "Necklaces" },
    { id: "rings", label: "Rings" },
    { id: "earrings", label: "Earrings" },
    { id: "bracelets", label: "Bracelets" },
    { id: "unisex", label: "Unisex & Men" },
  ];

  const handleCategoryClick = (id) => {
    onSelectCategory(id);
    setMobileMenuOpen(false);
    const shopSection = document.getElementById("shop-collection");
    if (shopSection) {
      shopSection.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${isScrolled
          ? "glass-header shadow-sm border-b border-sand-200/80 py-2 sm:py-2.5"
          : "bg-sand-50/95 backdrop-blur-sm border-b border-sand-200/50 py-2.5 sm:py-3.5"
          }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          {/* Primary Row: Left (Menu / Help), Center (Brand Logo + Editable Wordmark), Right (Admin & Bag Actions) */}
          <div className="flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-2 sm:gap-4">
            {/* Left: Mobile Menu Trigger & Desktop Utility */}
            <div className="flex items-center justify-start gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 -ml-1 text-noir-900 hover:text-gold-500 transition-colors"
                aria-label="Open Navigation Menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => setIsRingGuideOpen(true)}
                className="hidden lg:flex items-center gap-1.5 text-xs text-noir-800 hover:text-gold-600 transition-colors uppercase tracking-widest font-light whitespace-nowrap"
                title="Ring Size Guide"
              >
                <HelpCircle className="w-3.5 h-3.5 text-gold-500 shrink-0" />
                <span>Size Guide</span>
              </button>
            </div>

            {/* Center: Prominent Brand Logo & Editable Wordmark (Zero Horizontal Competition) */}
            <div className="min-w-0 flex justify-center">
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="group max-w-full"
              >
                <BrandWordmark
                  brandName={rawBrandName}
                  brandSubtitle={brandSubtitle}
                  logoUrl={logoUrl}
                  variant="header"
                />
              </a>
            </div>

            {/* Right: Actions (Admin, Search, Account, Wishlist, Bespoke, Bag) */}
            <div className="flex items-center justify-end space-x-1 sm:space-x-2.5 shrink-0 whitespace-nowrap">
              {/* Store Manager Button */}
              {isAdminLoggedIn && (
                <button
                  type="button"
                  onClick={() => setIsStoreManagerOpen(true)}
                  className="hidden sm:flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-noir-950 text-gold-400 hover:bg-gold-600 hover:text-white transition-all text-[10px] sm:text-[11px] uppercase tracking-wider font-medium shadow-sm border border-gold-400/40 whitespace-nowrap shrink-0"
                  title={`${brandName} Store Manager`}
                >
                  <Sliders className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                  <span className="hidden md:inline">Store Manager</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="p-1.5 text-noir-900 hover:text-gold-600 transition-colors"
                aria-label="Search Collection"
              >
                <Search className="w-5 h-5 stroke-[1.5]" />
              </button>

              {/* User Account / Login Trigger */}
              <button
                type="button"
                onClick={() => (currentUser ? setIsAccountModalOpen(true) : setIsAuthModalOpen(true))}
                className="p-1 text-noir-900 hover:text-gold-600 transition-colors flex items-center gap-1.5"
                title={currentUser ? `Account: ${currentUser.name}` : "Sign In"}
              >
                {currentUser ? (
                  <div className="w-7 h-7 rounded-full bg-noir-950 text-gold-400 flex items-center justify-center font-serif text-xs font-semibold border border-gold-400/40 shadow-sm">
                    {currentUser.name.charAt(0)}
                  </div>
                ) : (
                  <User className="w-5 h-5 stroke-[1.5]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsWishlistOpen(true)}
                className="hidden sm:inline-flex p-1.5 text-noir-900 hover:text-gold-600 transition-colors relative"
                aria-label="Open Wishlist"
              >
                <Heart className="w-5 h-5 stroke-[1.5]" />
                {wishlist.length > 0 && (
                  <span className="absolute 0 top-0.5 right-0.5 w-4 h-4 bg-gold-500 text-white rounded-full text-[9px] font-sans flex items-center justify-center font-medium shadow-sm">
                    {wishlist.length}
                  </span>
                )}
              </button>

              {/* Bespoke Request Bag Trigger */}
              <button
                type="button"
                onClick={() => setIsRequestCartOpen(true)}
                className="p-1.5 text-noir-900 hover:text-gold-600 transition-colors relative flex items-center gap-1"
                title="Bespoke Request Bag (Made-to-Order 50% Deposit)"
                aria-label="Open Request Bag"
              >
                <Sparkles className="w-5 h-5 stroke-[1.5] text-gold-600" />
                {requestCount > 0 && (
                  <span className="absolute 0 top-0.5 right-0.5 w-4 h-4 bg-gold-600 text-sand-50 rounded-full text-[9px] font-sans flex items-center justify-center font-medium shadow-sm">
                    {requestCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsCartOpen(true)}
                className="p-1.5 text-noir-900 hover:text-gold-600 transition-colors relative flex items-center gap-1.5"
                aria-label="Open Shopping Bag"
              >
                <ShoppingBag className="w-5 h-5 stroke-[1.5]" />
                {cartCount > 0 && (
                  <span className="absolute 0 top-0.5 right-0.5 w-4 h-4 bg-noir-950 text-sand-50 rounded-full text-[9px] font-sans flex items-center justify-center font-medium shadow-sm">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Desktop Category Navigation Bar (Dedicated Clean Row — Prevents Any Brand Overlap) */}
          <nav
            aria-label="Primary Categories"
            className={`hidden lg:flex items-center justify-center gap-7 xl:gap-10 text-xs uppercase tracking-[0.18em] font-light text-noir-800 border-t border-sand-200/70 transition-all ${
              isScrolled ? "mt-2 pt-2" : "mt-2.5 pt-2.5"
            }`}
          >
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => handleCategoryClick(link.id)}
                className={`transition-colors relative py-0.5 hover:text-gold-600 whitespace-nowrap ${
                  activeCategory === link.id
                    ? "text-gold-600 font-medium after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1.5px] after:bg-gold-500"
                    : "text-noir-800"
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Mobile Menu Slide-Over */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-noir-950/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />

          {/* Drawer Content */}
          <div className="relative w-4/5 max-w-sm bg-sand-50 h-full shadow-2xl p-6 flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-sand-200 gap-2">
                <BrandWordmark
                  brandName={rawBrandName}
                  brandSubtitle={brandSubtitle}
                  logoUrl={logoUrl}
                  variant="drawer"
                />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-noir-800 hover:text-gold-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Links */}
              <div className="py-6 space-y-4">
                <p className="text-[10px] uppercase tracking-widest text-sand-400 font-medium">
                  Categories
                </p>
                {navLinks.map((link) => (
                  <button
                    key={link.id}
                    onClick={() => handleCategoryClick(link.id)}
                    className={`block w-full text-left text-base uppercase tracking-wider py-1.5 font-light transition-colors ${activeCategory === link.id
                      ? "text-gold-600 font-normal pl-2 border-l-2 border-gold-500"
                      : "text-noir-900 hover:text-gold-600"
                      }`}
                  >
                    {link.label}
                  </button>
                ))}
              </div>

              {/* Quick Utility Links */}
              <div className="pt-4 border-t border-sand-200/80 space-y-3">
                {/* Store Manager Mobile Trigger (Strictly only visible when logged in as authorized admin) */}
                {isAdminLoggedIn && (
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setIsStoreManagerOpen(true);
                    }}
                    className="w-full flex items-center justify-between text-xs uppercase tracking-widest text-gold-900 bg-gold-400/15 border border-gold-400/40 p-2.5 font-medium transition-colors hover:bg-gold-400/25"
                  >
                    <span className="flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-gold-600" />
                      <span>Store Manager &amp; Inventory</span>
                    </span>
                    <span className="text-[10px] bg-emerald-700 text-white px-2 py-0.5 rounded-full font-sans font-normal">
                      Admin
                    </span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (currentUser) setIsAccountModalOpen(true);
                    else setIsAuthModalOpen(true);
                  }}
                  className="w-full flex items-center justify-between text-xs uppercase tracking-widest text-noir-800 hover:text-gold-600 py-1"
                >
                  <span className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gold-500" />
                    <span>{currentUser ? `Account (${currentUser.name})` : "Sign In / Register"}</span>
                  </span>
                  {currentUser && (
                    <span className="text-[10px] bg-gold-100 text-gold-700 px-2 py-0.5 font-sans lowercase">
                      {currentUser.tier}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsRingGuideOpen(true);
                  }}
                  className="flex items-center gap-2 text-xs uppercase tracking-widest text-noir-800 hover:text-gold-600 py-1"
                >
                  <Compass className="w-4 h-4 text-gold-500" />
                  <span>Ring & Size Guide</span>
                </button>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsRequestCartOpen(true);
                  }}
                  className="flex items-center justify-between w-full text-xs uppercase tracking-widest text-gold-800 hover:text-gold-900 py-1 font-medium"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-gold-600" />
                    <span>Request Bag (50% Deposit)</span>
                  </span>
                  {requestCount > 0 && (
                    <span className="bg-gold-500 text-white text-[10px] px-2 py-0.5 rounded-full font-sans">
                      {requestCount}
                    </span>
                  )}
                </button>
                <a
                  href="#brand-philosophy"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-xs uppercase tracking-widest text-noir-800 hover:text-gold-600 py-1"
                >
                  Brand Story
                </a>
                <a
                  href="#faq-section"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block text-xs uppercase tracking-widest text-noir-800 hover:text-gold-600 py-1"
                >
                  Shipping &amp; Policy
                </a>
              </div>
            </div>

            {/* Bottom: Instagram & WhatsApp Concierge */}
            <div className="pt-6 border-t border-sand-200">
              <a
                href={`https://wa.me/919876543210?text=${encodeURIComponent(
                  `Hello ${fullBrand}, I'd like to place an order`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-noir-950 text-sand-50 py-3 text-xs uppercase tracking-widest rounded-none hover:bg-gold-600 transition-colors"
              >
                <span>WhatsApp Concierge</span>
              </a>
              <p className="text-[10px] text-center text-sand-400 mt-3 font-light tracking-wider">
                Crafted for Instagram & Social Shoppers
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

