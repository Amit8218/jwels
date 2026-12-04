import React from "react";
import { Sparkles, Grid, Heart, ShoppingBag, User, Sliders } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { useProducts } from "../../context/ProductContext";
import { formatInlineBrandText } from "../../utils/security";

export default function MobileBottomNav({ onSelectCategory, activeCategory }) {
  const {
    cartCount,
    wishlist,
    setIsCartOpen,
    setIsWishlistOpen
  } = useCart();

  const { currentUser, setIsAccountModalOpen, setIsAuthModalOpen } = useAuth();
  const { setIsStoreManagerOpen, isAdminLoggedIn, storeSettings } = useProducts();

  const scrollToShop = () => {
    const el = document.getElementById("shop-collection");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAccountClick = () => {
    if (currentUser) {
      setIsAccountModalOpen(true);
    } else {
      setIsAuthModalOpen(true);
    }
  };

  return (
    <nav aria-label="Mobile Navigation" className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-sand-50/95 backdrop-blur-md border-t border-sand-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-safe">
      <div className={`grid ${isAdminLoggedIn ? "grid-cols-6" : "grid-cols-5"} h-14`}>
        {/* Home */}
        <button
          onClick={scrollToTop}
          className="flex flex-col items-center justify-center text-noir-800 hover:text-gold-600 transition-colors"
        >
          <Sparkles className="w-4 h-4 stroke-[1.5]" />
          <span className="text-[9px] tracking-wider font-light mt-1 truncate max-w-[56px]">
            {formatInlineBrandText(storeSettings?.brandName, "Home")}
          </span>
        </button>

        {/* Shop */}
        <button
          onClick={scrollToShop}
          className={`flex flex-col items-center justify-center transition-colors ${
            activeCategory !== "all" ? "text-gold-600 font-medium" : "text-noir-800 hover:text-gold-600"
          }`}
        >
          <Grid className="w-4 h-4 stroke-[1.5]" />
          <span className="text-[9px] uppercase tracking-wider font-light mt-1">
            Catalog
          </span>
        </button>

        {/* Admin Store Manager - Strictly only rendered when logged in as admin */}
        {isAdminLoggedIn && (
          <button
            onClick={() => setIsStoreManagerOpen(true)}
            className="flex flex-col items-center justify-center transition-colors border-x border-sand-200/50 text-gold-700 hover:text-gold-900 bg-gold-400/15"
            title="Store Manager (Admin Privileges Active)"
          >
            <Sliders className="w-4 h-4 stroke-[1.8] text-gold-600" />
            <span className="text-[9px] uppercase tracking-wider font-medium mt-1">
              Manage
            </span>
          </button>
        )}

        {/* Saved (Wishlist) */}
        <button
          onClick={() => setIsWishlistOpen(true)}
          className="flex flex-col items-center justify-center text-noir-800 hover:text-gold-600 transition-colors relative"
        >
          <div className="relative">
            <Heart className="w-4 h-4 stroke-[1.5]" />
            {wishlist.length > 0 && (
              <span className="absolute -top-1 -right-2 w-3.5 h-3.5 bg-gold-500 text-white rounded-full text-[8px] flex items-center justify-center font-medium">
                {wishlist.length}
              </span>
            )}
          </div>
          <span className="text-[9px] uppercase tracking-wider font-light mt-1">
            Saved
          </span>
        </button>

        {/* Account & Orders */}
        <button
          onClick={handleAccountClick}
          className="flex flex-col items-center justify-center text-noir-800 hover:text-gold-600 transition-colors"
        >
          {currentUser ? (
            <div className="w-4 h-4 rounded-full bg-noir-950 text-gold-400 flex items-center justify-center text-[9px] font-serif font-bold">
              {currentUser.name.charAt(0)}
            </div>
          ) : (
            <User className="w-4 h-4 stroke-[1.5]" />
          )}
          <span className="text-[9px] uppercase tracking-wider font-light mt-1">
            {currentUser ? "Orders" : "Sign In"}
          </span>
        </button>

        {/* Bag */}
        <button
          onClick={() => setIsCartOpen(true)}
          className="flex flex-col items-center justify-center text-noir-900 hover:text-gold-600 transition-colors relative"
        >
          <div className="relative">
            <ShoppingBag className="w-4 h-4 stroke-[1.5]" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-2 w-3.5 h-3.5 bg-noir-950 text-sand-50 rounded-full text-[8px] flex items-center justify-center font-medium shadow-sm">
                {cartCount}
              </span>
            )}
          </div>
          <span className="text-[9px] uppercase tracking-wider font-light mt-1">
            Bag
          </span>
        </button>
      </div>
    </nav>
  );
}
