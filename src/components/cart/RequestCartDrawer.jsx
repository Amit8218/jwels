import React from "react";
import { X, Trash2, Sparkles, ArrowRight, ShieldCheck, MessageCircle, Info } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { useProducts } from "../../context/ProductContext";
import { formatInlineBrandText } from "../../utils/security";

export default function RequestCartDrawer() {
  const { storeSettings } = useProducts();
  const brandName = formatInlineBrandText(storeSettings?.brandName, "AURA");
  const brandSubtitle = formatInlineBrandText(storeSettings?.brandSubtitle ?? "ATELIER");
  const fullBrand = [brandName, brandSubtitle].filter(Boolean).join(" ");
  const {
    requestCart,
    requestCount,
    requestTotalFull,
    requestDepositAmount,
    requestRemainingBalance,
    removeFromRequestCart,
    updateRequestQuantity,
    isRequestCartOpen,
    setIsRequestCartOpen,
    setIsRequestCheckoutOpen,
    showToast
  } = useCart();

  const { currentUser, setIsAuthModalOpen } = useAuth();

  if (!isRequestCartOpen) return null;

  const handleProceedToDeposit = () => {
    if (!currentUser) {
      showToast("Please sign in or register so your custom request is safely recorded in your account.", "error");
      setIsAuthModalOpen(true);
      return;
    }
    setIsRequestCartOpen(false);
    setIsRequestCheckoutOpen(true);
  };

  // WhatsApp Bespoke Summary
  const generateWhatsAppRequest = () => {
    let msg = `*${fullBrand} — BESPOKE MADE-TO-ORDER REQUEST*\n`;
    msg += `─────────────────────────\n`;
    msg += `Customer: ${currentUser?.name || "Patron"}\n`;
    msg += `Email: ${currentUser?.email || "Not specified"}\n\n`;
    requestCart.forEach((item, idx) => {
      msg += `${idx + 1}. *${item.name}* (Sold Out Piece)\n`;
      msg += `   Metal: ${item.metal} | Size: ${item.size}\n`;
      msg += `   Qty: ${item.quantity} × Full Price: ₹${item.price.toLocaleString("en-IN")}\n`;
      msg += `   *50% Booking Deposit: ₹${(item.halfPrice * item.quantity).toLocaleString("en-IN")}*\n\n`;
    });
    msg += `─────────────────────────\n`;
    msg += `Total Retail Value: ₹${requestTotalFull.toLocaleString("en-IN")}\n`;
    msg += `*50% Advance Booking Deposit Due: ₹${requestDepositAmount.toLocaleString("en-IN")}*\n`;
    msg += `Balance Due on Final Dispatch: ₹${requestRemainingBalance.toLocaleString("en-IN")}\n`;
    msg += `─────────────────────────\n`;
    msg += `Please confirm bespoke crafting slot and payment link!`;

    return `https://wa.me/919876543210?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-noir-950/70 backdrop-blur-sm transition-opacity"
        onClick={() => setIsRequestCartOpen(false)}
      />

      {/* Drawer */}
      <div className="relative w-full max-w-md bg-sand-50 h-full shadow-2xl flex flex-col justify-between z-10 border-l border-sand-200">
        {/* Header */}
        <div className="p-5 border-b border-sand-200 bg-sand-100/60">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-gold-600 stroke-[1.8]" />
              <h3 className="font-serif text-lg tracking-wide text-noir-950 uppercase font-normal">
                Request Bag ({requestCount})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsRequestCartOpen(false)}
              className="p-1.5 text-noir-800 hover:text-gold-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Half Payment Notice Banner */}
          <div className="mt-3.5 p-3 bg-gold-100/70 border border-gold-300 text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-gold-900">
              <Info className="w-3.5 h-3.5 text-gold-700 shrink-0" />
              <span>50% Advance Booking Policy</span>
            </div>
            <p className="text-[11px] text-stone-700 font-light leading-relaxed">
              These sold-out heirlooms are made-to-order. Pay only a <strong>50% advance booking deposit</strong> today to initiate custom crafting. Remaining 50% is due once your piece is inspected and ready for dispatch.
            </p>
          </div>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-5 divide-y divide-sand-200/60">
          {requestCart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6">
              <div className="w-16 h-16 rounded-full bg-sand-200/60 flex items-center justify-center mb-4 text-stone-400">
                <Sparkles className="w-7 h-7 stroke-[1.2]" />
              </div>
              <h4 className="font-serif text-lg text-noir-900 mb-1">
                Your Request Bag is empty
              </h4>
              <p className="text-xs text-stone-500 font-light max-w-xs mb-6">
                Whenever a piece is sold out, tap "Request Piece" to commission an artisan made-to-order creation.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsRequestCartOpen(false);
                  const el = document.getElementById("shop-collection");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
                className="bg-noir-950 text-sand-50 px-6 py-3 text-xs uppercase tracking-widest font-light hover:bg-gold-600 transition-colors"
              >
                Browse {brandName}
              </button>
            </div>
          ) : (
            requestCart.map((item) => (
              <div key={item.requestItemId} className="py-4 flex gap-3.5 items-start">
                {/* Thumbnail */}
                <div className="w-20 h-24 bg-sand-200 shrink-0 overflow-hidden relative border border-sand-300">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-0 inset-x-0 bg-noir-950/90 text-sand-50 text-[8px] uppercase tracking-wider text-center py-0.5">
                    Made-to-Order
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h5 className="font-serif text-sm text-noir-900 font-normal leading-snug line-clamp-1">
                      {item.name}
                    </h5>
                    <button
                      type="button"
                      onClick={() => removeFromRequestCart(item.requestItemId)}
                      className="text-stone-400 hover:text-rose-600 p-0.5 transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-[11px] text-stone-500 font-light mt-0.5">
                    {[item.metal, item.size].filter(Boolean).join(" • ")}
                  </p>

                  <div className="mt-2 text-xs space-y-0.5">
                    <div className="flex justify-between text-stone-500 text-[10px]">
                      <span>Full Price:</span>
                      <span className="line-through">₹{(item.price * item.quantity).toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between text-gold-800 font-medium">
                      <span>50% Booking Deposit:</span>
                      <span className="font-serif">₹{(item.halfPrice * item.quantity).toLocaleString("en-IN")}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-2.5">
                    {/* Quantity controls */}
                    <div className="flex items-center border border-sand-300 bg-white">
                      <button
                        type="button"
                        onClick={() => updateRequestQuantity(item.requestItemId, item.quantity - 1)}
                        className="w-6 h-6 flex items-center justify-center text-xs text-stone-600 hover:bg-sand-100"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-xs font-medium text-noir-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateRequestQuantity(item.requestItemId, item.quantity + 1)}
                        className="w-6 h-6 flex items-center justify-center text-xs text-stone-600 hover:bg-sand-100"
                      >
                        +
                      </button>
                    </div>

                    <span className="text-[10px] text-stone-400 font-light">
                      Casting: 7-10 Days
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer & Deposit Checkout */}
        {requestCart.length > 0 && (
          <div className="p-5 border-t border-sand-200 bg-sand-100/70 space-y-3 pb-safe">
            {/* Calculation summary */}
            <div className="space-y-1.5 text-xs text-stone-600 font-light">
              <div className="flex justify-between">
                <span>Total Pieces Retail Value</span>
                <span className="text-noir-900 line-through">
                  ₹{requestTotalFull.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between text-gold-800 font-medium text-sm pt-1 border-t border-sand-200">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-gold-600" />
                  <span>50% Advance Booking Deposit Due Today</span>
                </span>
                <span className="font-serif text-base font-bold">
                  ₹{requestDepositAmount.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-stone-500 italic">
                <span>Remaining 50% Balance on Dispatch:</span>
                <span>₹{requestRemainingBalance.toLocaleString("en-IN")}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={handleProceedToDeposit}
                className="w-full bg-noir-950 hover:bg-gold-600 text-sand-50 py-3.5 px-4 text-xs uppercase tracking-widest font-semibold transition-colors flex items-center justify-center gap-2 shadow-md"
              >
                <span>Book Request (Pay 50%: ₹{requestDepositAmount.toLocaleString("en-IN")})</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <a
                href={generateWhatsAppRequest()}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] border border-[#25D366]/30 py-2.5 px-3 text-xs uppercase tracking-wider font-medium transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Confirm Request on WhatsApp</span>
              </a>
            </div>

            <p className="text-[10px] text-center text-stone-400 font-light">
              Hallmarked 925 / 18k Vermeil • Recorded under your Patron Account
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

