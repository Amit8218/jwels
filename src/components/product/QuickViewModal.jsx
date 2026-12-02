import React, { useState, useEffect } from "react";
import { X, Heart, Star, ShieldCheck, Truck, Sparkles, MessageCircle, Ruler, AlertCircle, Edit3, Layers } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useProducts } from "../../context/ProductContext";

export default function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    addToCart,
    addToRequestCart,
    toggleWishlist,
    isInWishlist,
    setIsRingGuideOpen
  } = useCart();

  const { setEditingProduct, isOwnerMode } = useProducts();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedMetal, setSelectedMetal] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (quickViewProduct) {
      setActiveImageIndex(0);
      setSelectedMetal(quickViewProduct.metals?.[0] || "");
      setSelectedSize(
        quickViewProduct.sizes ? quickViewProduct.sizes[0] : "One Size"
      );
      setQuantity(1);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const inWishlist = isInWishlist(quickViewProduct.id);
  const isSoldOut = !quickViewProduct.inStock;
  const halfPrice = Math.round(quickViewProduct.price / 2);

  const discountPercent = quickViewProduct.originalPrice
    ? Math.round(
        ((quickViewProduct.originalPrice - quickViewProduct.price) /
          quickViewProduct.originalPrice) *
          100
      )
    : 0;

  // WhatsApp Order / Request Link generator
  const getWhatsAppLink = () => {
    const text = encodeURIComponent(
      isSoldOut
        ? `Hello AURA Atelier! I'd like to place a Bespoke Made-to-Order Request:\n` +
          `Product: ${quickViewProduct.name} (Sold Out)\n` +
          (selectedMetal ? `Finish: ${selectedMetal}\n` : "") +
          `Size: ${selectedSize}\n` +
          `Full Retail: ₹${quickViewProduct.price}\n` +
          `50% Advance Booking Deposit: ₹${halfPrice * quantity}\n` +
          `Quantity: ${quantity}`
        : `Hello AURA Atelier! I'd like to order:\n` +
          `Product: ${quickViewProduct.name}\n` +
          (selectedMetal ? `Finish: ${selectedMetal}\n` : "") +
          `Size: ${selectedSize}\n` +
          `Price: ₹${quickViewProduct.price}\n` +
          `Quantity: ${quantity}`
    );
    return `https://wa.me/919876543210?text=${text}`;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-6 md:p-8">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-noir-950/70 backdrop-blur-sm transition-opacity"
        onClick={() => setQuickViewProduct(null)}
      />

      {/* Modal Container */}
      <div className="relative bg-sand-50 w-full max-w-4xl shadow-2xl z-10 overflow-hidden my-auto border border-sand-200">
        {/* Top Header Actions */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          {isOwnerMode && (
            <button
              type="button"
              onClick={() => {
                const target = quickViewProduct;
                setQuickViewProduct(null);
                setEditingProduct(target);
              }}
              className="px-3 py-1.5 bg-amber-100 hover:bg-noir-950 hover:text-sand-50 text-amber-950 border border-amber-300 text-xs uppercase tracking-wider font-medium flex items-center gap-1.5 transition-colors shadow-sm"
              title="Edit this piece in Store Manager"
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-700" />
              <span>Edit Piece</span>
            </button>
          )}

          {/* Close Button */}
          <button
            type="button"
            onClick={() => setQuickViewProduct(null)}
            className="w-9 h-9 bg-sand-100/90 hover:bg-noir-950 hover:text-sand-50 rounded-full flex items-center justify-center text-noir-900 transition-colors shadow-sm"
            aria-label="Close modal"
          >
            <X className="w-5 h-5 stroke-[1.5]" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Left: Image Gallery */}
          <div className="p-4 sm:p-6 bg-sand-100/50 flex flex-col justify-between">
            {/* Main Stage Image */}
            <div className="relative aspect-[4/5] w-full overflow-hidden bg-sand-200">
              <img
                src={quickViewProduct.images[activeImageIndex] || quickViewProduct.images[0]}
                alt={quickViewProduct.name}
                className={`w-full h-full object-cover object-center transition-all duration-300 ${
                  isSoldOut ? "filter blur-[2px] opacity-80 grayscale-[20%]" : ""
                }`}
              />

              {isSoldOut ? (
                <div className="absolute inset-0 bg-noir-950/20 backdrop-blur-[1px] flex flex-col items-center justify-center p-4 text-center pointer-events-none">
                  <span className="bg-noir-950 text-sand-50 text-xs uppercase tracking-[0.25em] px-4 py-1.5 font-light border border-white/20 shadow-md">
                    Sold Out
                  </span>
                  <span className="text-[10px] text-gold-300 mt-1.5 font-light bg-black/60 px-2.5 py-0.5">
                    Made-to-Order on Request
                  </span>
                </div>
              ) : (
                quickViewProduct.badge && (
                  <span className="absolute top-3 left-3 bg-noir-950 text-sand-50 text-[9px] uppercase tracking-widest px-2.5 py-1 font-light">
                    {quickViewProduct.badge}
                  </span>
                )
              )}
            </div>

            {/* Thumbnail Navigation */}
            {quickViewProduct.images.length > 1 && (
              <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1">
                {quickViewProduct.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-16 h-16 shrink-0 overflow-hidden border transition-all ${
                      activeImageIndex === idx
                        ? "border-noir-950 ring-1 ring-noir-950"
                        : "border-sand-300 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Product Actions & Specs */}
          <div className="p-5 sm:p-7 md:p-8 flex flex-col justify-between max-h-[85vh] overflow-y-auto">
            <div>
              {/* Category & Rating */}
              <div className="flex items-center justify-between text-xs text-sand-400 uppercase tracking-widest mb-1.5 font-light">
                <span>{quickViewProduct.category}</span>
                <div className="flex items-center gap-1 text-noir-800">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  <span className="font-medium">{quickViewProduct.rating}</span>
                  <span className="text-stone-600">({quickViewProduct.reviewsCount})</span>
                </div>
              </div>

              {/* Title */}
              <h2 className="font-serif text-xl sm:text-2xl text-noir-950 font-normal leading-tight">
                {quickViewProduct.name}
              </h2>

              {/* Live Inventory Status Strip */}
              <div className="flex items-center gap-2 mt-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] uppercase tracking-wider font-medium border ${
                    isSoldOut
                      ? "bg-rose-100 text-rose-800 border-rose-300"
                      : "bg-emerald-100 text-emerald-800 border-emerald-300"
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${isSoldOut ? "bg-rose-600" : "bg-emerald-600"}`} />
                  <span>
                    {isSoldOut
                      ? "Sold Out • Made-to-Order on Request"
                      : `In Stock (${quickViewProduct.stockQuantity ?? 10} Units in Atelier)`}
                  </span>
                </span>
                {quickViewProduct.availabilityMode && quickViewProduct.availabilityMode !== "auto" && (
                  <span className="text-[9px] uppercase tracking-wider bg-purple-100 text-purple-800 px-2 py-0.5 border border-purple-200 font-medium">
                    Manual Override
                  </span>
                )}
              </div>

              {/* Pricing or 50% Deposit Notice */}
              {isSoldOut ? (
                <div className="mt-3 p-3 bg-sand-100 border border-sand-300 space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-stone-500">
                    <span>Full Retail Price:</span>
                    <span className="line-through">₹{quickViewProduct.price.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm sm:text-base font-semibold text-gold-800 pt-1 border-t border-sand-200">
                    <span className="flex items-center gap-1.5 text-xs uppercase tracking-wider">
                      <Sparkles className="w-4 h-4 text-gold-600" />
                      <span>50% Advance Booking Deposit:</span>
                    </span>
                    <span className="font-serif text-lg">
                      ₹{halfPrice.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-600 font-light leading-relaxed pt-1">
                    This piece is currently sold out in ready stock. You can request custom casting by paying a <strong>50% advance booking deposit</strong> today. Remaining 50% balance is payable upon final inspection before dispatch.
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-3 mt-2.5 pb-4 border-b border-sand-200">
                  <span className="text-xl sm:text-2xl font-medium text-noir-950">
                    ₹{quickViewProduct.price.toLocaleString("en-IN")}
                  </span>
                  {quickViewProduct.originalPrice && (
                    <span className="text-sm text-stone-600 line-through font-light">
                      ₹{quickViewProduct.originalPrice.toLocaleString("en-IN")}
                    </span>
                  )}
                  {discountPercent > 0 && (
                    <span className="text-[10px] uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 font-medium">
                      Save {discountPercent}%
                    </span>
                  )}
                </div>
              )}

              {/* Description */}
              <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed mt-4">
                {quickViewProduct.description}
              </p>

              {/* Metal Finish Selector (only if product defines metals) */}
              {Array.isArray(quickViewProduct.metals) && quickViewProduct.metals.length > 0 && (
                <div className="mt-5">
                  <label className="block text-[11px] uppercase tracking-widest text-noir-900 font-medium mb-2">
                    Metal Finish: <span className="font-normal text-stone-600">{selectedMetal}</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {quickViewProduct.metals.map((metal) => (
                      <button
                        key={metal}
                        type="button"
                        onClick={() => setSelectedMetal(metal)}
                        className={`px-3 py-1.5 text-xs font-light transition-all border ${
                          selectedMetal === metal
                            ? "border-noir-950 bg-noir-950 text-sand-50"
                            : "border-sand-300 text-noir-800 hover:border-noir-900"
                        }`}
                      >
                        {metal}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size Selector */}
              {quickViewProduct.sizes && (
                <div className="mt-4">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] uppercase tracking-widest text-noir-900 font-medium">
                      Select Size: <span className="font-normal text-stone-600">{selectedSize}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsRingGuideOpen(true)}
                      className="text-[11px] text-gold-600 hover:text-gold-700 flex items-center gap-1 font-light"
                    >
                      <Ruler className="w-3 h-3" />
                      <span>Size Guide</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {quickViewProduct.sizes.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSelectedSize(sz)}
                        className={`px-3 py-1.5 text-xs font-light transition-all border ${
                          selectedSize === sz
                            ? "border-noir-950 bg-noir-950 text-sand-50 font-normal"
                            : "border-sand-300 text-noir-800 hover:border-noir-900"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="mt-4 flex items-center gap-3">
                <span className="text-[11px] uppercase tracking-widest text-noir-900 font-medium">
                  Quantity:
                </span>
                <div className="flex items-center border border-sand-300 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-8 h-8 flex items-center justify-center text-noir-800 hover:bg-sand-100"
                  >
                    -
                  </button>
                  <span className="w-8 text-center text-xs font-medium">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="w-8 h-8 flex items-center justify-center text-noir-800 hover:bg-sand-100"
                  >
                    +
                  </button>
                </div>

                {isSoldOut ? (
                  <span className="text-[11px] text-gold-700 flex items-center gap-1 font-medium ml-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-gold-500 animate-pulse" />
                    Made to Order (7-10 Days Casting)
                  </span>
                ) : (
                  <span className="text-[11px] text-emerald-800 flex items-center gap-1 font-light ml-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    In Stock — Dispatches Tomorrow
                  </span>
                )}
              </div>

              {/* Craftsmanship Highlights */}
              {quickViewProduct.details && (
                <div className="mt-5 pt-4 border-t border-sand-200">
                  <p className="text-[10px] uppercase tracking-widest text-sand-400 font-medium mb-2">
                    Atelier Specifications
                  </p>
                  <ul className="space-y-1 text-xs text-stone-600 font-light">
                    {quickViewProduct.details.map((detail, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <Sparkles className="w-3 h-3 text-gold-500 shrink-0 mt-0.5" />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="mt-6 pt-4 border-t border-sand-200 space-y-2.5">
              <div className="flex gap-2">
                {isSoldOut ? (
                  <button
                    type="button"
                    onClick={() => {
                      addToRequestCart(quickViewProduct, selectedMetal, selectedSize, quantity);
                      setQuickViewProduct(null);
                    }}
                    className="flex-1 bg-gold-500 hover:bg-gold-600 text-noir-950 py-3.5 px-4 text-xs uppercase tracking-widest font-semibold transition-colors shadow-md flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Request Piece (Pay 50% Deposit: ₹{(halfPrice * quantity).toLocaleString("en-IN")})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(quickViewProduct, selectedMetal, selectedSize, quantity);
                      setQuickViewProduct(null);
                    }}
                    className="flex-1 bg-noir-950 hover:bg-gold-600 text-sand-50 py-3.5 px-4 text-xs uppercase tracking-widest font-medium transition-colors shadow-md"
                  >
                    Add to Shopping Bag
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => toggleWishlist(quickViewProduct)}
                  className={`w-12 border flex items-center justify-center transition-colors ${
                    inWishlist
                      ? "border-rose-300 bg-rose-50 text-rose-600"
                      : "border-sand-300 text-noir-800 hover:border-noir-900"
                  }`}
                  aria-label="Wishlist"
                >
                  <Heart className={`w-4 h-4 ${inWishlist ? "fill-rose-500" : ""}`} />
                </button>
              </div>

              {/* Direct WhatsApp Order / Request Button */}
              <a
                href={getWhatsAppLink()}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#128C7E] border border-[#25D366]/30 py-2.5 text-xs uppercase tracking-wider font-medium transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  {isSoldOut ? "Send Bespoke Request on WhatsApp" : "Order Directly on WhatsApp"}
                </span>
              </a>

              {/* Guarantees */}
              <div className="flex items-center justify-center gap-4 text-[10px] text-sand-400 font-light pt-1">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-gold-500" /> 1-Year Warranty
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Truck className="w-3 h-3 text-gold-500" /> Free Pan-India Insured Shipping
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
