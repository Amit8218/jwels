import React, { useState, useEffect } from "react";
import { Search, Heart, ShoppingBag, Menu, X, Compass, HelpCircle, User, Sparkles, Sliders } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { useProducts } from "../../context/ProductContext";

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

  const brandName = storeSettings?.brandName || "AURA";
  const brandSubtitle = storeSettings?.brandSubtitle ?? "ATELIER";
  const logoUrl = storeSettings?.logoUrl || "";
  const fullBrand = [brandName, brandSubtitle].filter(Boolean).join(" ");
  const isLongBrand = brandName.length > 9;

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
          ? "glass-header shadow-sm border-b border-sand-200/80 py-2.5 sm:py-3"
          : "bg-sand-50/90 backdrop-blur-sm border-b border-sand-200/40 py-3 sm:py-4"
          }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            {/* Left: Mobile Menu Trigger & Desktop Navigation */}
            <div className="flex items-center lg:flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-1.5 -ml-1 text-noir-900 hover:text-gold-500 transition-colors"
                aria-label="Open Navigation Menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              <nav className="hidden lg:flex items-center space-x-4 xl:space-x-6 text-[11px] xl:text-xs uppercase tracking-widest font-light text-noir-800 whitespace-nowrap">
                {navLinks.map((link) => (
                  <button
                    key={link.id}
                    onClick={() => handleCategoryClick(link.id)}
                    className={`transition-colors relative py-1 hover:text-gold-600 ${activeCategory === link.id
                      ? "text-gold-600 font-medium after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1.5px] after:bg-gold-500"
                      : "text-noir-800"
                      }`}
                  >
                    {link.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Center: Brand Logo & Wordmark */}
            <div className="shrink-0 text-center">
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="inline-flex items-center justify-center gap-2 sm:gap-3 group text-center"
              >
                {logoUrl && (
                  <img
                    src={logoUrl}
                    alt={brandName}
                    className="h-9 sm:h-11 w-auto max-w-[110px] rounded-lg object-contain shadow-sm ring-1 ring-sand-300/90 bg-white/80 shrink-0"
                  />
                )}
                <div className={logoUrl ? "text-left" : "text-center"}>
                  <span
                    className={`font-serif font-light text-noir-950 uppercase group-hover:text-gold-600 transition-colors block leading-none whitespace-nowrap ${
                      isLongBrand
                        ? "text-sm sm:text-xl tracking-[0.06em] sm:tracking-[0.12em]"
                        : "text-lg sm:text-3xl tracking-[0.16em] sm:tracking-[0.22em]"
                    }`}
                  >
                    {brandName}
                  </span>
                  {brandSubtitle && (
                    <span
                      className={`block uppercase text-sand-400 font-sans mt-1 group-hover:text-gold-500 transition-colors whitespace-nowrap ${
                        isLongBrand
                          ? "text-[7px] sm:text-[8px] tracking-[0.22em] sm:tracking-[0.3em]"
                          : "text-[7px] sm:text-[9px] tracking-[0.35em] sm:tracking-[0.45em]"
                      }`}
                    >
                      {brandSubtitle}
                    </span>
                  )}
                </div>
              </a>
            </div>

            {/* Right: Actions (Search, Sizer, Wishlist, Bag, Store Manager) */}
            <div className="flex items-center justify-end lg:flex-1 space-x-1 sm:space-x-3 shrink-0">
              {/* Store Manager Button (Compact icon-only on < sm so center logo stays uncrowded) */}
              {isAdminLoggedIn && (
                <button
                  type="button"
                  onClick={() => setIsStoreManagerOpen(true)}
                  className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 bg-noir-950 text-gold-400 hover:bg-gold-600 hover:text-white transition-all text-[10px] sm:text-[11px] uppercase tracking-wider font-medium shadow-sm border border-gold-400/40"
                  title={`${brandName} Store Manager`}
                >
                  <Sliders className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                  <span className="hidden sm:inline">Store Manager</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsRingGuideOpen(true)}
                className="hidden md:flex items-center gap-1.5 text-xs text-noir-800 hover:text-gold-600 transition-colors uppercase tracking-widest font-light"
                title="Ring Size Guide"
              >
                <HelpCircle className="w-3.5 h-3.5 text-gold-500" />
                <span className="hidden xl:inline text-[11px]">Size Guide</span>
              </button>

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
                className="p-1.5 text-noir-900 hover:text-gold-600 transition-colors relative"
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
              <div className="flex items-center justify-between pb-6 border-b border-sand-200">
                <div className="flex items-center gap-2.5">
                  {logoUrl && (
                    <img
                      src={logoUrl}
                      alt={brandName}
                      className="h-9 w-auto max-w-[90px] rounded-lg object-contain shadow-sm ring-1 ring-sand-300/90 shrink-0"
                    />
                  )}
                  <div>
                    <span className="font-serif text-lg tracking-[0.12em] font-light text-noir-950 uppercase block leading-none">
                      {brandName}
                    </span>
                    {brandSubtitle && (
                      <span className="block text-[8px] uppercase tracking-[0.4em] text-sand-400 font-sans mt-1">
                        {brandSubtitle}
                      </span>
                    )}
                  </div>
                </div>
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

