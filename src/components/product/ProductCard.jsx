import React, { useState } from "react";
import { Heart, Eye, ShoppingBag, Star } from "lucide-react";
import { useCart } from "../../context/CartContext";

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isInWishlist, setQuickViewProduct } = useCart();
  const [selectedMetal, setSelectedMetal] = useState(product.metals[0]);
  const [isHovered, setIsHovered] = useState(false);

  const inWishlist = isInWishlist(product.id);
  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <article
      className="group relative flex flex-col bg-sand-50 transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image Container with Aspect Ratio */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-sand-100 rounded-none cursor-pointer">
        {/* Primary Image */}
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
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

        {/* Badge (Bestseller / Trending / New) */}
        {product.badge && (
          <div className="absolute top-2.5 left-2.5 z-10">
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
          className={`absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${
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
        <div className="hidden lg:flex absolute bottom-3 left-3 right-3 gap-2 opacity-0 translate-y-3 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 z-10">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="flex-1 bg-white/90 backdrop-blur-sm hover:bg-white text-noir-900 py-2.5 px-3 text-[11px] uppercase tracking-widest font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm"
          >
            <Eye className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Quick View</span>
          </button>
          <button
            type="button"
            onClick={() => addToCart(product, selectedMetal, product.sizes ? product.sizes[0] : "One Size")}
            className="bg-noir-950 hover:bg-gold-600 text-sand-50 p-2.5 transition-colors shadow-sm flex items-center justify-center"
            title="Instant Add to Bag"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Product Details */}
      <div className="pt-3 pb-2 flex flex-col flex-1">
        {/* Metal finish options selector */}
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

        {/* Title */}
        <h3
          onClick={() => setQuickViewProduct(product)}
          className="font-serif text-sm sm:text-base text-noir-900 font-normal leading-snug cursor-pointer hover:text-gold-600 transition-colors line-clamp-1"
        >
          {product.name}
        </h3>

        {/* Rating */}
        <div className="flex items-center gap-1 mt-1">
          <div className="flex items-center text-amber-500">
            <Star className="w-3 h-3 fill-amber-500" />
          </div>
          <span className="text-[11px] font-medium text-noir-800">
            {product.rating}
          </span>
          <span className="text-[10px] text-stone-600 font-light">
            ({product.reviewsCount})
          </span>
        </div>

        {/* Pricing */}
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

        {/* Mobile-Only Direct Action */}
        <div className="mt-3 lg:hidden">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="w-full bg-sand-200/80 hover:bg-noir-950 hover:text-sand-50 text-noir-900 py-2 px-3 text-[10px] uppercase tracking-widest font-medium transition-colors flex items-center justify-center gap-1.5"
          >
            <ShoppingBag className="w-3 h-3" />
            <span>Select & Add</span>
          </button>
        </div>
      </div>
    </article>
  );
}

