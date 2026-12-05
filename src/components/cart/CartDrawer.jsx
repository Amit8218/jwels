import React, { useState } from "react";
import { X, Trash2, ShoppingBag, ArrowRight, Truck, Tag, MessageCircle, Sparkles } from "lucide-react";
import { useCart, FREE_SHIPPING_THRESHOLD } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { useProducts } from "../../context/ProductContext";
import { resolveStoreBrand, buildWhatsAppUrl } from "../../utils/security";

export default function CartDrawer() {
  const { storeSettings } = useProducts();
  const { currentUser } = useAuth();
  const { brandName, fullBrand, contactName } = resolveStoreBrand(storeSettings);
  const {
    cart,
    cartCount,
    subtotal,
    discountAmount,
    shippingFee,
    total,
    isFreeShipping,
    amountNeededForFreeShipping,
    freeShippingProgress,
    removeFromCart,
    updateQuantity,
    isCartOpen,
    setIsCartOpen,
    setIsCheckoutOpen,
    requestCount,
    setIsRequestCartOpen,
    promoCode,
    setPromoCode,
    applyPromoCode,
    removePromoCode,
    appliedDiscount,
    discountError,
    discountSuccess
  } = useCart();

  const [inputCode, setInputCode] = useState("");

  if (!isCartOpen) return null;

  // Generate complete WhatsApp order text
  const generateWhatsAppCheckout = () => {
    let message = `*${fullBrand} — NEW ORDER ENQUIRY*\n`;
    if (contactName) message += `To: ${contactName}\n`;
    if (currentUser?.name) message += `Customer: ${currentUser.name}\n`;
    message += `───────────────────\n`;
    cart.forEach((item, index) => {
      message += `${index + 1}. *${item.name}*\n`;
      message += `   Metal: ${item.metal} | Size: ${item.size}\n`;
      message += `   Qty: ${item.quantity} × ₹${item.price.toLocaleString("en-IN")} = ₹${(
        item.price * item.quantity
      ).toLocaleString("en-IN")}\n\n`;
    });
    message += `───────────────────\n`;
    message += `Subtotal: ₹${subtotal.toLocaleString("en-IN")}\n`;
    if (appliedDiscount > 0) {
      message += `Discount: -₹${discountAmount.toLocaleString("en-IN")} (${appliedDiscount * 100}%)\n`;
    }
    message += `Shipping: ${isFreeShipping ? "FREE" : `₹${shippingFee}`}\n`;
    message += `*Total Order Value: ₹${total.toLocaleString("en-IN")}*\n`;
    message += `───────────────────\n`;
    message += `Please confirm availability and share payment link!`;

    return buildWhatsAppUrl(storeSettings, message);
  };

  const handleApplyPromo = (e) => {
    e.preventDefault();
    if (!inputCode.trim()) return;
    applyPromoCode(inputCode);
    setInputCode("");
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-noir-950/70 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      {/* Slide-over Container */}
      <div className="relative w-full max-w-md bg-sand-50 h-full shadow-2xl flex flex-col justify-between z-10 border-l border-sand-200">
        {/* Dual Bag Type Toggle Tabs */}
        <div className="flex border-b border-sand-200 bg-sand-100/50 text-[11px] uppercase tracking-wider font-light">
          <button
            type="button"
            className="flex-1 py-3 text-center border-b-2 border-noir-950 font-medium text-noir-950 bg-sand-50 flex items-center justify-center gap-1.5"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Ready Stock ({cartCount})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsCartOpen(false);
              setIsRequestCartOpen(true);
            }}
            className="flex-1 py-3 text-center text-stone-500 hover:text-gold-700 hover:bg-sand-100 transition-colors flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-gold-600" />
            <span>Request Item (50% Dep) {requestCount > 0 ? `(${requestCount})` : ""}</span>
          </button>
        </div>

        {/* Header */}
        <div className="p-5 border-b border-sand-200 bg-sand-50/90 backdrop-blur-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-noir-900 stroke-[1.5]" />
              <h3 className="font-serif text-lg tracking-wide text-noir-950 uppercase font-normal">
                Shopping Bag ({cartCount})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              className="p-1.5 text-noir-800 hover:text-gold-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Dynamic Progress */}
          <div className="mt-4 p-3 bg-sand-100 border border-sand-200/80">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="flex items-center gap-1.5 text-noir-800 font-light">
                <Truck className="w-3.5 h-3.5 text-gold-500" />
                {isFreeShipping ? (
                  <span className="text-emerald-800 font-medium">
                    Complimentary Express Shipping Unlocked!
                  </span>
                ) : (
                  <span>
                    Add <strong>₹{amountNeededForFreeShipping.toLocaleString("en-IN")}</strong> more for Free Shipping
                  </span>
                )}
              </span>
              <span className="text-[10px] text-stone-500 font-mono">
                {Math.round(freeShippingProgress)}%
              </span>
            </div>
            <div className="w-full bg-sand-200 h-1.5 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  isFreeShipping ? "bg-emerald-600" : "bg-gold-500"
                }`}
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-5 divide-y divide-sand-200/60">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <div className="w-16 h-16 rounded-full bg-sand-200/60 flex items-center justify-center mb-4 text-stone-400">
                <ShoppingBag className="w-7 h-7 stroke-[1.2]" />
              </div>
              <h4 className="font-serif text-lg text-noir-900 mb-1">
                Your bag is currently empty
              </h4>
              <p className="text-xs text-stone-500 font-light max-w-xs mb-6">
                Explore our fine jewellery collections crafted in 18k gold vermeil and solid sterling silver.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  const el = document.getElementById("shop-collection");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
                className="bg-noir-950 text-sand-50 px-6 py-3 text-xs uppercase tracking-widest font-light hover:bg-gold-600 transition-colors"
              >
                Discover Collections
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.cartItemId} className="py-4 flex gap-3.5 items-start">
                {/* Thumbnail */}
                <div className="w-20 h-24 bg-sand-200 shrink-0 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h5 className="font-serif text-sm text-noir-900 font-normal leading-snug line-clamp-1">
                      {item.name}
                    </h5>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.cartItemId)}
                      className="text-stone-400 hover:text-rose-600 p-0.5 transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-[11px] text-stone-500 font-light mt-0.5">
                    {[item.metal, item.size].filter(Boolean).join(" • ")}
                  </p>

                  <div className="flex items-center justify-between mt-3">
                    {/* Quantity Selector */}
                    <div className="flex items-center border border-sand-300 bg-white">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                        className="w-6 h-6 flex items-center justify-center text-xs text-stone-600 hover:bg-sand-100"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-xs font-medium text-noir-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                        className="w-6 h-6 flex items-center justify-center text-xs text-stone-600 hover:bg-sand-100"
                      >
                        +
                      </button>
                    </div>

                    {/* Price */}
                    <span className="text-xs font-medium text-noir-950">
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer & Checkout Area */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-sand-200 bg-sand-100/60 space-y-3.5 pb-safe">
            {/* Promo Code Input */}
            <div>
              {appliedDiscount > 0 ? (
                <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-xs text-emerald-800">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{discountSuccess || "Promo Applied"}</span>
                  </span>
                  <button
                    type="button"
                    onClick={removePromoCode}
                    className="text-stone-400 hover:text-stone-700 underline text-[11px]"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={inputCode}
                      onChange={(e) => setInputCode(e.target.value)}
                      placeholder="Promo Code (e.g. WELCOME10)"
                      className="w-full bg-white border border-sand-300 px-3 py-2 text-xs text-noir-900 uppercase placeholder:normal-case placeholder:text-stone-400 focus:outline-none focus:border-noir-900 rounded-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-sand-300 hover:bg-noir-950 hover:text-sand-50 text-noir-900 px-3.5 py-2 text-xs uppercase tracking-wider transition-colors font-light"
                  >
                    Apply
                  </button>
                </form>
              )}
              {discountError && (
                <p className="text-[10px] text-rose-600 mt-1">{discountError}</p>
              )}
            </div>

            {/* Calculations Breakdown */}
            <div className="space-y-1.5 text-xs text-stone-600 font-light border-t border-sand-200/70 pt-3">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-noir-900 font-normal">
                  ₹{subtotal.toLocaleString("en-IN")}
                </span>
              </div>
              {appliedDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Privilege Discount ({appliedDiscount * 100}%)</span>
                  <span>-₹{discountAmount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{isFreeShipping ? "FREE" : `₹${shippingFee}`}</span>
              </div>
              <div className="flex justify-between text-sm text-noir-950 font-medium pt-2 border-t border-sand-200">
                <span>Estimated Total</span>
                <span className="font-serif text-base">
                  ₹{total.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {/* Checkout Action Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  setIsCheckoutOpen(true);
                }}
                className="w-full bg-noir-950 hover:bg-gold-600 text-sand-50 py-3.5 px-4 text-xs uppercase tracking-widest font-medium transition-colors flex items-center justify-center gap-2 shadow-md"
              >
                <span>Proceed to Express Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Direct WhatsApp Checkout */}
              <a
                href={generateWhatsAppCheckout()}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] border border-[#25D366]/30 py-2.5 px-3 text-xs uppercase tracking-wider font-medium transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Instant Order via WhatsApp</span>
              </a>
            </div>

            <p className="text-[10px] text-center text-stone-400 font-light tracking-wide">
              SSL 256-Bit Encrypted Checkout • Quality Checked {brandName} Dispatch
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

