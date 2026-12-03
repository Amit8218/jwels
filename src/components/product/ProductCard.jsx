import React, { useState } from "react";
import { Heart, Eye, ShoppingBag, Star, Sparkles, Clock, Edit3, Layers } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useProducts } from "../../context/ProductContext";

export default function ProductCard({ product }) {
  const { addToCart, addToRequestCart, toggleWishlist, isInWishlist, setQuickViewProduct } = useCart();
  const { isOwnerMode, setEditingProduct } = useProducts();
  const [selectedMetal, setSelectedMetal] = useState(product.metals?.[0] || "");
  const [isHovered, setIsHovered] = useState(false);

  const inWishlist = isInWishlist(product.id);
  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const isSoldOut = !product.inStock;
  const halfDeposit = Math.round(product.price / 2);
  const isLowStock = product.stockQuantity > 0 && product.stockQuantity <= 3;

  const handleRequestProduct = (e) => {
    e?.stopPropagation();
    addToRequestCart(product, selectedMetal, product.sizes ? product.sizes[0] : "One Size", 1);
  };

  const handleQuickEdit = (e) => {
    e?.stopPropagation();
    setEditingProduct(product);
  };

  return (
    <article
      className="group relative flex flex-col bg-sand-50 transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image Container with Aspect Ratio */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-sand-100 rounded-none cursor-pointer">
        {/* Primary Image with Blur & Sold-out effect if out of stock */}
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src =
              "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=900&auto=format&fit=crop";
          }}
          className={`w-full h-full object-cover object-center transition-all duration-700 ease-out ${
            isHovered && product.images[1] ? "opacity-0 scale-105" : "opacity-100 scale-100"
          }`}
          onClick={() => setQuickViewProduct(product)}
        />

        {/* Secondary Hover Image (if available) */}
        {product.images[1] && (
          <img
            src={product.images[1]}
            alt={`${product.name} alternate view`}
            loading="lazy"
            className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-700 ease-out ${
              isHovered ? "opacity-100 scale-105" : "opacity-0 scale-100"
            }`}
            onClick={() => setQuickViewProduct(product)}
          />
        )}

        {/* Owner Quick Edit Trigger */}
        {isOwnerMode && (
          <button
            type="button"
            onClick={handleQuickEdit}
            className="absolute top-2.5 left-2.5 z-30 px-2 py-1 bg-amber-100/95 hover:bg-noir-950 hover:text-white text-amber-950 border border-amber-300 hover:border-noir-950 text-[10px] font-sans font-medium flex items-center gap-1 shadow-md transition-all"
            title="Store Owner: Edit photos, price, stock & availability"
          >
            <Edit3 className="w-3 h-3 text-amber-700 group-hover:text-gold-400" />
            <span>Edit Piece</span>
          </button>
        )}

        {/* Sold Out Light Red Bottom Strip (keeps jewellery photo sharp & clearly visible) */}
        {isSoldOut && (
          <div className="absolute bottom-0 inset-x-0 z-10 pointer-events-none bg-rose-500/85 backdrop-blur-[1px] py-1.5 px-2 text-center border-t border-rose-300/60">
            <span className="text-white text-[10px] sm:text-[11px] uppercase tracking-[0.22em] font-semibold">
              Sold Out
            </span>
          </div>
        )}

        {/* Badge (Bestseller / Trending / New) if not sold out */}
        {!isSoldOut && product.badge && (
          <div className={`absolute left-2.5 z-10 ${isOwnerMode ? "top-9" : "top-2.5"}`}>
            <span className="bg-noir-950/85 backdrop-blur-sm text-sand-50 text-[9px] uppercase tracking-widest px-2.5 py-1 font-light border border-white/10">
              {product.badge}
            </span>
          </div>
        )}

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product);
          }}
          className={`absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
            inWishlist
              ? "bg-rose-50 text-rose-600 shadow-sm"
              : "bg-white/80 backdrop-blur-sm text-noir-800 hover:text-gold-600 hover:bg-white"
          }`}
          aria-label={inWishlist ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart
            className={`w-4 h-4 ${inWishlist ? "fill-rose-500 text-rose-500" : "stroke-[1.5]"}`}
          />
        </button>

        {/* Floating Quick Action Overlay (Desktop) */}
        <div className="hidden lg:flex absolute bottom-3 left-3 right-3 gap-2 opacity-0 translate-y-3 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 z-20">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="flex-1 bg-white/90 backdrop-blur-sm hover:bg-white text-noir-900 py-2.5 px-3 text-[11px] uppercase tracking-widest font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Eye className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Quick View</span>
          </button>

          {isSoldOut ? (
            <button
              type="button"
              onClick={handleRequestProduct}
              className="bg-gold-500 hover:bg-gold-600 text-noir-950 px-3 py-2.5 text-[10px] uppercase tracking-wider font-semibold transition-colors shadow-sm flex items-center gap-1"
              title="Request Handcrafting (50% Advance Booking)"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Request (50%)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(product, selectedMetal, product.sizes ? product.sizes[0] : "One Size")}
              className="bg-noir-950 hover:bg-gold-600 text-sand-50 p-2.5 transition-colors shadow-sm flex items-center justify-center"
              title="Instant Add to Bag"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Product Details */}
      <div className="pt-3 pb-2 flex flex-col flex-1">
        {/* Metal finish options selector (only when metals exist) */}
        {Array.isArray(product.metals) && product.metals.length > 0 && (
          <div className="flex items-center gap-1.5 mb-1.5">
            {product.metals.map((metal) => {
              const isSelected = selectedMetal === metal;
              const isGold = metal.includes("Gold");
              const isRose = metal.includes("Rose");
              return (
                <button
                  key={metal}
                  type="button"
                  onClick={() => setSelectedMetal(metal)}
                  className={`w-3.5 h-3.5 rounded-full border transition-all ${
                    isSelected ? "ring-1 ring-noir-900 ring-offset-1 scale-110" : "opacity-75 hover:opacity-100"
                  } ${
                    isRose
                      ? "bg-[#E6C2B4] border-[#d8a896]"
                      : isGold
                      ? "bg-[#E5C883] border-[#c9a656]"
                      : "bg-[#E2E2E2] border-[#bcbcbc]"
                  }`}
                  title={metal}
                  aria-label={`Select ${metal}`}
                />
              );
            })}
            <span className="text-[10px] text-stone-500 font-light truncate ml-1">
              {selectedMetal}
            </span>
          </div>
        )}

        {/* Title */}
        <h3
          onClick={() => setQuickViewProduct(product)}
          className="font-serif text-sm sm:text-base text-noir-900 font-normal leading-snug cursor-pointer hover:text-gold-600 transition-colors line-clamp-1"
        >
          {product.name}
        </h3>

        {/* 5-Star Rating */}
        <div className="flex items-center gap-1 mt-1">
          <div className="flex items-center gap-0.5 text-amber-500">
            {[1, 2, 3, 4, 5].map((starVal) => (
              <Star
                key={starVal}
                className={`w-2.5 h-2.5 ${
                  starVal <= Math.round(product.rating || 5)
                    ? "fill-amber-500 text-amber-500"
                    : "text-stone-300"
                }`}
              />
            ))}
          </div>
          <span className="text-[11px] font-medium text-noir-800 ml-0.5">
            {Number(product.rating || 5).toFixed(1).replace(/\.0$/, "")}
          </span>
          <span className="text-[10px] text-stone-600 font-light">
            ({product.reviewsCount ?? 0})
          </span>
        </div>

        {/* Pricing / Half Deposit Box */}
        {isSoldOut ? (
          <div className="mt-2.5 p-2 bg-sand-100/90 border border-sand-300 text-xs space-y-1">
            <div className="flex items-center justify-between text-stone-500 font-light text-[11px]">
              <span>Full Retail Value:</span>
              <span className="line-through">₹{product.price.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex items-center justify-between text-noir-950 font-medium pt-0.5 border-t border-sand-200">
              <span className="flex items-center gap-1 text-[10px] uppercase text-gold-700 tracking-wider">
                <Sparkles className="w-3 h-3 text-gold-600" />
                <span>50% Advance Booking:</span>
              </span>
              <span className="font-serif text-sm text-gold-700 font-semibold">
                ₹{halfDeposit.toLocaleString("en-IN")}
              </span>
            </div>
            <p className="text-[9px] text-stone-500 font-light italic">
              Balance 50% payable upon final inspection before dispatch.
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs sm:text-sm font-medium tracking-wide text-noir-950">
              ₹{product.price.toLocaleString("en-IN")}
            </span>
            {product.originalPrice && (
              <span className="text-[11px] text-stone-600 line-through font-light">
                ₹{product.originalPrice.toLocaleString("en-IN")}
              </span>
            )}
            {discountPercent > 0 && (
              <span className="text-[9px] uppercase tracking-wider text-emerald-800 bg-emerald-50 px-1.5 py-0.5 font-medium">
                Save {discountPercent}%
              </span>
            )}
          </div>
        )}

        {/* Low Stock Urgency Notice for Shoppers */}
        {!isSoldOut && isLowStock && !isOwnerMode && (
          <span className="text-[10px] text-amber-700 font-light mt-1 flex items-center gap-1">
            <Clock className="w-3 h-3 text-amber-600" />
            <span>Only {product.stockQuantity} piece{product.stockQuantity > 1 ? "s" : ""} left</span>
          </span>
        )}

        {/* Owner Inventory & Availability Bar */}
        {isOwnerMode && (
          <div className="mt-2 pt-1.5 border-t border-amber-200/60 bg-amber-50/70 p-1.5 flex items-center justify-between text-[10px] text-amber-950">
            <div className="flex items-center gap-1 font-mono">
              <Layers className="w-3 h-3 text-amber-700" />
              <span>Stock: <strong>{product.stockQuantity ?? 0}</strong></span>
            </div>
            {product.availabilityMode && product.availabilityMode !== "auto" ? (
              <span className="font-semibold text-purple-700 bg-purple-100/70 px-1.5 py-0.2 uppercase text-[9px]">
                {product.availabilityMode === "force_sold_out" ? "Forced Sold Out" : "Forced Available"}
              </span>
            ) : (
              <span className={isSoldOut ? "text-rose-700 font-medium" : "text-emerald-700 font-medium"}>
                {isSoldOut ? "● Sold Out" : "● In Stock"}
              </span>
            )}
          </div>
        )}

        {/* Mobile Action Button */}
        <div className="mt-3 lg:hidden">
          {isSoldOut ? (
            <button
              type="button"
              onClick={handleRequestProduct}
              className="w-full bg-gold-500 hover:bg-gold-600 text-noir-950 py-2 px-3 text-[10px] uppercase tracking-widest font-semibold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Sparkles className="w-3 h-3" />
              <span>Request Piece (Pay 50%: ₹{halfDeposit})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                addToCart(
                  product,
                  selectedMetal,
                  product.sizes ? product.sizes[0] : "One Size"
                )
              }
              className="w-full bg-sand-200/80 hover:bg-noir-950 hover:text-sand-50 text-noir-900 py-2 px-3 text-[10px] uppercase tracking-widest font-medium transition-colors flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="w-3 h-3" />
              <span>Add to Bag</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
