import React from "react";
import { X, Trash2, Heart, ShoppingBag, Sparkles } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useProducts } from "../../context/ProductContext";

export default function WishlistDrawer() {
  const {
    wishlist,
    toggleWishlist,
    addToCart,
    addToRequestCart,
    isWishlistOpen,
    setIsWishlistOpen,
    setQuickViewProduct
  } = useCart();
  const { products } = useProducts();

  if (!isWishlistOpen) return null;

  // Resolve against live catalog so price edits and Sold Out states reflect immediately
  const resolvedWishlist = wishlist.map(
    (item) => products.find((p) => p.id === item.id) || item
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-noir-950/70 backdrop-blur-sm transition-opacity"
        onClick={() => setIsWishlistOpen(false)}
      />

      {/* Drawer */}
      <div className="relative w-full max-w-md bg-sand-50 h-full shadow-2xl flex flex-col justify-between z-10 border-l border-sand-200">
        {/* Header */}
        <div className="p-5 border-b border-sand-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
            <h3 className="font-serif text-lg tracking-wide text-noir-950 uppercase font-normal">
              Saved Pieces ({wishlist.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsWishlistOpen(false)}
            className="p-1.5 text-noir-800 hover:text-gold-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wishlist Items */}
        <div className="flex-1 overflow-y-auto p-5 divide-y divide-sand-200/60">
          {wishlist.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <div className="w-16 h-16 rounded-full bg-sand-200/60 flex items-center justify-center mb-4 text-stone-400">
                <Heart className="w-7 h-7 stroke-[1.2]" />
              </div>
              <h4 className="font-serif text-lg text-noir-900 mb-1">
                Your wishlist is empty
              </h4>
              <p className="text-xs text-stone-500 font-light max-w-xs mb-6">
                Tap the heart icon on any piece you love to curate your personal heirloom collection.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsWishlistOpen(false);
                  const el = document.getElementById("shop-collection");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
                className="bg-noir-950 text-sand-50 px-6 py-3 text-xs uppercase tracking-widest font-light hover:bg-gold-600 transition-colors"
              >
                Browse Jewellery
              </button>
            </div>
          ) : (
            resolvedWishlist.map((item) => {
              const isSoldOut = item.inStock === false;
              return (
              <div key={item.id} className="py-4 flex gap-3.5 items-start">
                <div
                  className="w-20 h-24 bg-sand-200 shrink-0 overflow-hidden cursor-pointer relative"
                  onClick={() => {
                    setIsWishlistOpen(false);
                    setQuickViewProduct(item);
                  }}
                >
                  <img
                    src={item.images[0]}
                    alt={item.name}
                    className={`w-full h-full object-cover hover:scale-105 transition-transform ${
                      isSoldOut ? "filter blur-[1.5px] opacity-75 grayscale-[25%]" : ""
                    }`}
                  />
                  {isSoldOut && (
                    <span className="absolute inset-x-1 bottom-1 text-center bg-noir-950/90 text-sand-50 text-[8px] uppercase tracking-widest py-0.5">
                      Sold Out
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h5
                      onClick={() => {
                        setIsWishlistOpen(false);
                        setQuickViewProduct(item);
                      }}
                      className="font-serif text-sm text-noir-900 font-normal leading-snug line-clamp-1 cursor-pointer hover:text-gold-600"
                    >
                      {item.name}
                    </h5>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(item)}
                      className="text-stone-400 hover:text-rose-600 p-0.5 transition-colors"
                      title="Remove from wishlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-[11px] text-stone-500 font-light mt-0.5">
                    {item.metals[0]}
                  </p>

                  <div className="flex items-center justify-between mt-3">
                    <span className="text-xs font-medium text-noir-950">
                      ₹{item.price.toLocaleString("en-IN")}
                    </span>

                    {isSoldOut ? (
                      <button
                        type="button"
                        onClick={() => {
                          addToRequestCart(item, item.metals[0], item.sizes ? item.sizes[0] : "One Size");
                          toggleWishlist(item);
                        }}
                        className="bg-gold-500 hover:bg-gold-600 text-noir-950 px-3 py-1.5 text-[10px] uppercase tracking-wider transition-colors flex items-center gap-1 font-semibold"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Request (50%)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          addToCart(item, item.metals[0], item.sizes ? item.sizes[0] : "One Size");
                          toggleWishlist(item);
                        }}
                        className="bg-noir-950 hover:bg-gold-600 text-sand-50 px-3 py-1.5 text-[10px] uppercase tracking-wider transition-colors flex items-center gap-1 font-light"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span>Move to Bag</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {wishlist.length > 0 && (
          <div className="p-4 border-t border-sand-200 bg-sand-100/60 pb-safe">
            <button
              type="button"
              onClick={() => {
                wishlist.forEach((item) => {
                  addToCart(item, item.metals[0], item.sizes ? item.sizes[0] : "One Size");
                });
                setIsWishlistOpen(false);
              }}
              className="w-full bg-noir-950 hover:bg-gold-600 text-sand-50 py-3 text-xs uppercase tracking-widest font-medium transition-colors"
            >
              Add All to Shopping Bag
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

