import React, { useState, useEffect } from "react";
import {
  X,
  CheckCircle,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  MessageCircle,
  MapPin,
  Lock,
  Info
} from "lucide-react";
import confetti from "canvas-confetti";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { useProducts } from "../../context/ProductContext";
import PaymentGatewayModal from "../checkout/PaymentGatewayModal";
import { apiPost } from "../../utils/api";
import { formatInlineBrandText } from "../../utils/security";

export default function RequestCheckoutModal() {
  const {
    requestCart,
    requestTotalFull,
    requestDepositAmount,
    requestRemainingBalance,
    clearRequestCart,
    isRequestCheckoutOpen,
    setIsRequestCheckoutOpen,
    showToast
  } = useCart();

  const { storeSettings } = useProducts();
  const brandName = formatInlineBrandText(storeSettings?.brandName, "AURA");
  const brandSubtitle = formatInlineBrandText(storeSettings?.brandSubtitle ?? "ATELIER");
  const fullBrand = [brandName, brandSubtitle].filter(Boolean).join(" ");

  const { currentUser, refreshProfile, setIsAccountModalOpen } = useAuth();

  const [step, setStep] = useState("form"); // 'form' | 'success'
  const [requestId, setRequestId] = useState("");
  const [isGatewayOpen, setIsGatewayOpen] = useState(false);
  const [activeIntent, setActiveIntent] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "Maharashtra",
    pincode: "",
  });

  useEffect(() => {
    if (currentUser) {
      const defaultAddr = currentUser.addresses?.find((a) => a.isDefault) || currentUser.addresses?.[0];
      setFormData({
        name: currentUser.name || "",
        email: currentUser.email || "",
        phone: currentUser.phone || "",
        address: defaultAddr ? defaultAddr.street : "",
        city: defaultAddr ? defaultAddr.city : "",
        state: defaultAddr ? defaultAddr.state : "Maharashtra",
        pincode: defaultAddr ? defaultAddr.pincode : "",
      });
    }
  }, [currentUser, isRequestCheckoutOpen]);

  if (!isRequestCheckoutOpen) return null;

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const intentRes = await apiPost("/api/payments/create-intent", {
        items: requestCart.map((i) => ({ id: i.id, quantity: i.quantity, metal: i.metal, size: i.size })),
        purpose: "bespoke_deposit",
      });
      if (!intentRes?.success) {
        showToast(intentRes?.error || "Unable to initialize deposit payment.", "error");
        return;
      }
      setActiveIntent(intentRes);
      setIsGatewayOpen(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDepositSuccess = async (paymentDetails) => {
    setIsGatewayOpen(false);
    setIsSubmitting(true);
    try {
      const reqRes = await apiPost("/api/requests", {
        items: requestCart.map((i) => ({ id: i.id, quantity: i.quantity, metal: i.metal, size: i.size })),
        paymentIntentId: paymentDetails?.paymentIntentId || activeIntent?.intentId,
        paymentId: paymentDetails?.paymentId,
        paymentMethodLabel: paymentDetails?.paymentMethod || "50% Booking Deposit",
        customer: {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          shippingAddress: `${formData.address}, ${formData.city} (${formData.pincode})`,
        },
      });

      if (!reqRes?.success || !reqRes.request) {
        showToast(reqRes?.error || "Failed to register bespoke request.", "error");
        return;
      }

      setRequestId(reqRes.request.id);
      setStep("success");
      await refreshProfile();

      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
          colors: ["#D4AF37", "#111111", "#F4E7C4", "#25D366"],
        });
      } catch (e) {
        // safe fallback
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinish = () => {
    clearRequestCart();
    setIsRequestCheckoutOpen(false);
    setStep("form");
  };

  const getWhatsAppRequestSlip = () => {
    const text = encodeURIComponent(
      `Hello ${fullBrand}! I've paid the 50% Advance Booking Deposit for Bespoke Request #${requestId}.\n\n` +
      `Patron: ${formData.name}\n` +
      `Email: ${formData.email}\n` +
      `50% Deposit Paid: ₹${requestDepositAmount.toLocaleString("en-IN")}\n` +
      `50% Balance on Dispatch: ₹${requestRemainingBalance.toLocaleString("en-IN")}\n\n` +
      `Please confirm artisan casting commencement for my piece.`
    );
    return `https://wa.me/919876543210?text=${text}`;
  };

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-6">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-noir-950/80 backdrop-blur-sm transition-opacity"
          onClick={() => {
            if (step === "success") handleFinish();
            else setIsRequestCheckoutOpen(false);
          }}
        />

        {/* Modal Card */}
        <div className="relative bg-sand-50 w-full max-w-2xl shadow-2xl z-10 border border-sand-200 overflow-hidden my-auto animate-scale-up">
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-sand-200 bg-sand-100/60">
            <div>
              <span className="text-[10px] uppercase tracking-widest text-gold-600 font-medium block">
                {step === "form" ? "Bespoke Request Registration" : "Custom Request Registered"}
              </span>
              <h3 className="font-serif text-xl text-noir-950 font-normal">
                {step === "form" ? "50% Advance Booking Deposit" : "Bespoke Commission Confirmed"}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                if (step === "success") handleFinish();
                else setIsRequestCheckoutOpen(false);
              }}
              className="p-1.5 text-noir-800 hover:text-gold-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {step === "form" ? (
            <form onSubmit={handleSubmit} className="p-6 max-h-[75vh] overflow-y-auto space-y-5">
              {/* Policy Banner */}
              <div className="p-3.5 bg-gold-100/60 border border-gold-300 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-semibold text-gold-900">
                  <Sparkles className="w-4 h-4 text-gold-700" />
                  <span>50% Advance Booking Guarantee</span>
                </div>
                <p className="text-[11px] text-stone-700 font-light leading-relaxed">
                  You are paying only <strong>50% (₹{requestDepositAmount.toLocaleString("en-IN")})</strong> right now to begin the artisan handcrafting process. The remaining 50% (₹{requestRemainingBalance.toLocaleString("en-IN")}) will be requested when your piece finishes quality assay and is ready to dispatch.
                </p>
              </div>

              {/* User Record Link Notice */}
              <div>
                <h4 className="text-xs uppercase tracking-widest text-noir-900 font-medium mb-3 flex items-center justify-between">
                  <span>1. Patron Record Details</span>
                  <span className="text-[10px] text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 border border-emerald-200">
                    Logged in as {currentUser?.name}
                  </span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-stone-600 font-light mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      className="w-full bg-white border border-sand-300 px-3 py-2 text-xs text-noir-900 focus:outline-none focus:border-noir-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-stone-600 font-light mb-1">
                      Registered Email Address *
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full bg-white border border-sand-300 px-3 py-2 text-xs text-noir-900 focus:outline-none focus:border-noir-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-stone-600 font-light mb-1">
                      WhatsApp Number (for Order Updates) *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+91 98765 43210"
                      className="w-full bg-white border border-sand-300 px-3 py-2 text-xs text-noir-900 focus:outline-none focus:border-noir-900"
                    />
                  </div>
                </div>
              </div>

              {/* Delivery Address */}
              <div>
                <h4 className="text-xs uppercase tracking-widest text-noir-900 font-medium mb-3">
                  2. Final Delivery Destination
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] text-stone-600 font-light mb-1">
                      Street Address / Apartment *
                    </label>
                    <input
                      type="text"
                      name="address"
                      required
                      value={formData.address}
                      onChange={handleChange}
                      placeholder="House / Apartment, Street"
                      className="w-full bg-white border border-sand-300 px-3 py-2 text-xs text-noir-900 focus:outline-none focus:border-noir-900"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-stone-600 font-light mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        name="city"
                        required
                        value={formData.city}
                        onChange={handleChange}
                        className="w-full bg-white border border-sand-300 px-3 py-2 text-xs text-noir-900 focus:outline-none focus:border-noir-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-stone-600 font-light mb-1">
                        PIN Code *
                      </label>
                      <input
                        type="text"
                        name="pincode"
                        required
                        value={formData.pincode}
                        onChange={handleChange}
                        className="w-full bg-white border border-sand-300 px-3 py-2 text-xs text-noir-900 focus:outline-none focus:border-noir-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-stone-600 font-light mb-1">
                        State *
                      </label>
                      <input
                        type="text"
                        name="state"
                        required
                        value={formData.state}
                        onChange={handleChange}
                        className="w-full bg-white border border-sand-300 px-3 py-2 text-xs text-noir-900 focus:outline-none focus:border-noir-900"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Deposit Calculations */}
              <div className="p-4 bg-sand-100 border border-sand-200 text-xs space-y-1.5">
                <div className="flex justify-between text-stone-600">
                  <span>Total Pieces Retail Value ({requestCart.length} pieces)</span>
                  <span>₹{requestTotalFull.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-stone-500 italic">
                  <span>Balance 50% Due upon Final Inspection</span>
                  <span>₹{requestRemainingBalance.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-noir-950 font-semibold text-sm pt-2 border-t border-sand-200">
                  <span>50% Advance Booking Deposit to Pay Now</span>
                  <span className="font-serif text-base text-gold-700">
                    ₹{requestDepositAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {/* Submit */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-noir-950 hover:bg-gold-600 text-sand-50 py-4 px-6 text-xs uppercase tracking-widest font-semibold transition-colors shadow-lg flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    Pay 50% Deposit (₹{requestDepositAmount.toLocaleString("en-IN")}) via Gateway
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          ) : (
            /* Request Confirmed Screen */
            <div className="p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-gold-100 text-gold-700 flex items-center justify-center mx-auto border border-gold-300">
                <Sparkles className="w-8 h-8" />
              </div>

              <div>
                <span className="text-[11px] uppercase tracking-widest text-gold-600 font-medium block mb-1">
                  Bespoke Commission Logged
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl text-noir-950 font-normal">
                  Your Bespoke Request Is Registered
                </h3>
                <p className="text-xs text-stone-500 font-light mt-2 max-w-md mx-auto leading-relaxed">
                  Bespoke reference <strong className="font-mono text-noir-900">{requestId}</strong> has been saved under your account (<strong>{formData.email}</strong>). 50% booking deposit was authorized.
                </p>
              </div>

              {/* Summary Card */}
              <div className="bg-sand-100 border border-sand-200 p-4 max-w-sm mx-auto text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-stone-500 font-light">50% Advance Paid:</span>
                  <span className="font-semibold text-emerald-800">₹{requestDepositAmount.toLocaleString("en-IN")} (Verified)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 font-light">Remaining 50% Balance:</span>
                  <span className="font-medium text-noir-900">₹{requestRemainingBalance.toLocaleString("en-IN")} (On Dispatch)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 font-light">Estimated Handcrafting:</span>
                  <span className="font-medium text-gold-800">7–10 Business Days</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-sand-200">
                  <span className="text-stone-500 font-light">Registered Patron:</span>
                  <span className="font-medium text-noir-900">{formData.name}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2.5 max-w-sm mx-auto pt-2">
                <button
                  type="button"
                  onClick={() => {
                    handleFinish();
                    setIsAccountModalOpen(true);
                  }}
                  className="w-full bg-noir-950 hover:bg-gold-600 text-sand-50 py-3 px-4 text-xs uppercase tracking-widest font-semibold transition-colors shadow-sm flex items-center justify-center gap-2"
                >
                  <span>View in My Custom Requests</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <a
                  href={getWhatsAppRequestSlip()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20ba59] text-white py-2.5 px-4 text-xs uppercase tracking-wider font-medium transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Receive Order Updates on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleFinish}
                  className="w-full text-stone-500 hover:text-stone-900 py-2 text-xs uppercase tracking-widest font-light transition-colors"
                >
                  Return to {brandName}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Gateway Modal for 50% Deposit */}
      <PaymentGatewayModal
        isOpen={isGatewayOpen}
        onClose={() => setIsGatewayOpen(false)}
        amount={activeIntent?.amount ?? requestDepositAmount}
        customerInfo={formData}
        paymentIntent={activeIntent}
        onPaymentSuccess={handleDepositSuccess}
      />
    </>
  );
}

