import React, { useState, useEffect } from "react";
import {
  X,
  CheckCircle,
  ShieldCheck,
  Truck,
  CreditCard,
  Smartphone,
  Banknote,
  ArrowRight,
  Sparkles,
  MessageCircle,
  MapPin,
  Lock
} from "lucide-react";
import confetti from "canvas-confetti";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { useProducts } from "../../context/ProductContext";
import PaymentGatewayModal from "../checkout/PaymentGatewayModal";
import { apiPost } from "../../utils/api";
import { formatInlineBrandText } from "../../utils/security";

export default function CheckoutModal() {
  const {
    cart,
    subtotal,
    discountAmount,
    promoCode,
    shippingFee,
    total,
    isFreeShipping,
    clearCart,
    isCheckoutOpen,
    setIsCheckoutOpen,
    showToast
  } = useCart();

  const { currentUser, refreshProfile, setIsAccountModalOpen, setIsAuthModalOpen } = useAuth();
  const { refreshProducts, storeSettings } = useProducts();
  const brandName = formatInlineBrandText(storeSettings?.brandName, "AURA");
  const brandSubtitle = formatInlineBrandText(storeSettings?.brandSubtitle ?? "ATELIER");
  const fullBrand = [brandName, brandSubtitle].filter(Boolean).join(" ");

  const [step, setStep] = useState("form"); // 'form' | 'success'
  const [paymentMethod, setPaymentMethod] = useState("upi"); // 'upi' | 'card' | 'cod'
  const [orderId, setOrderId] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [isGatewayOpen, setIsGatewayOpen] = useState(false);
  const [activeIntent, setActiveIntent] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    instagram: "",
    email: "",
    address: "",
    city: "",
    state: "Maharashtra",
    pincode: "",
  });

  // Prepopulate from currentUser if logged in
  useEffect(() => {
    if (currentUser) {
      const defaultAddr = currentUser.addresses?.find((a) => a.isDefault) || currentUser.addresses?.[0];
      setFormData((prev) => ({
        ...prev,
        name: currentUser.name || prev.name,
        email: currentUser.email || prev.email,
        phone: currentUser.phone || prev.phone,
        instagram: currentUser.instagram || prev.instagram,
        address: defaultAddr ? defaultAddr.street : prev.address,
        city: defaultAddr ? defaultAddr.city : prev.city,
        state: defaultAddr ? defaultAddr.state : prev.state,
        pincode: defaultAddr ? defaultAddr.pincode : prev.pincode,
      }));
    }
  }, [currentUser, isCheckoutOpen]);

  if (!isCheckoutOpen) return null;

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSelectSavedAddress = (addr) => {
    setFormData((prev) => ({
      ...prev,
      address: addr.street,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (paymentMethod === "upi" || paymentMethod === "card") {
      setIsSubmitting(true);
      try {
        const intentRes = await apiPost("/api/payments/create-intent", {
          items: cart.map((i) => ({ id: i.id, quantity: i.quantity, metal: i.metal, size: i.size })),
          promoCode,
          purpose: "order",
        });
        if (!intentRes?.success) {
          showToast(intentRes?.error || "Unable to initialize payment.", "error");
          return;
        }
        setActiveIntent(intentRes);
        setIsGatewayOpen(true);
      } finally {
        setIsSubmitting(false);
      }
    } else {
      await finishOrderSuccess({
        paymentMethod: "Cash on Delivery",
      });
    }
  };

  // Called when payment succeeds through Gateway or COD
  const finishOrderSuccess = async (paymentDetails) => {
    setIsGatewayOpen(false);
    setIsSubmitting(true);
    try {
      const orderRes = await apiPost("/api/orders", {
        items: cart.map((i) => ({ id: i.id, quantity: i.quantity, metal: i.metal, size: i.size })),
        promoCode,
        paymentMethod,
        paymentMethodLabel: paymentDetails?.paymentMethod || paymentMethod.toUpperCase(),
        paymentIntentId: paymentDetails?.paymentIntentId || activeIntent?.intentId,
        paymentId: paymentDetails?.paymentId,
        customer: {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          shippingAddress: `${formData.address}, ${formData.city} (${formData.pincode})`,
        },
      });

      if (!orderRes?.success || !orderRes.order) {
        showToast(orderRes?.error || "Could not complete order.", "error");
        return;
      }

      setOrderId(orderRes.order.id);
      setConfirmedOrder(orderRes.order);
      setStep("success");
      await Promise.all([refreshProducts(), refreshProfile()]);

      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
          colors: ["#D4AF37", "#111111", "#F4E7C4", "#25D366"],
        });
      } catch (err) {
        // safe fallback
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinish = () => {
    clearCart();
    setConfirmedOrder(null);
    setIsCheckoutOpen(false);
    setStep("form");
  };

  // WhatsApp Order Confirmation Link
  const getWhatsAppConfirmationLink = () => {
    const text = encodeURIComponent(
      `Hello ${fullBrand}! I've placed Order #${orderId}.\n\n` +
      `Name: ${formData.name}\n` +
      `Phone: ${formData.phone}\n` +
      `City: ${formData.city} (${formData.pincode})\n` +
      `Payment: ${paymentMethod.toUpperCase()}\n` +
      `Total: ₹${total.toLocaleString("en-IN")}\n\n` +
      `Please share tracking updates when dispatched.`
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
            else setIsCheckoutOpen(false);
          }}
        />

        {/* Modal Card */}
        <div className="relative bg-sand-50 w-full max-w-2xl shadow-2xl z-10 border border-sand-200 overflow-hidden my-auto animate-scale-up">
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-sand-200 bg-sand-100/50">
            <div>
              <span className="text-[10px] uppercase tracking-widest text-gold-600 font-medium block">
                {step === "form" ? "Live Gateway Checkout" : "Order Confirmed"}
              </span>
              <h3 className="font-serif text-xl text-noir-950 font-normal">
                {step === "form" ? "Shipping & Payment Details" : `Welcome to ${brandName}`}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                if (step === "success") handleFinish();
                else setIsCheckoutOpen(false);
              }}
              className="p-1.5 text-noir-800 hover:text-gold-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {step === "form" ? (
            <form onSubmit={handleSubmit} className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
              {/* Contact Details */}
              <div>
                <h4 className="text-xs uppercase tracking-widest text-noir-900 font-medium mb-3 flex items-center gap-2">
                  <span>1. Contact Information</span>
                  {currentUser && (
                    <span className="text-[10px] text-gold-600 font-light">
                      (Auto-filled from {currentUser.name})
                    </span>
                  )}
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
                      placeholder="e.g. Kiara Sharma"
                      className="w-full bg-white border border-sand-300 px-3 py-2 text-xs text-noir-900 focus:outline-none focus:border-noir-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-stone-600 font-light mb-1">
                      WhatsApp Number *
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
                  <div>
                    <label className="block text-[11px] text-stone-600 font-light mb-1">
                      Instagram Handle (Optional)
                    </label>
                    <input
                      type="text"
                      name="instagram"
                      value={formData.instagram}
                      onChange={handleChange}
                      placeholder="@yourhandle (for exclusive drops)"
                      className="w-full bg-white border border-sand-300 px-3 py-2 text-xs text-noir-900 focus:outline-none focus:border-noir-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-stone-600 font-light mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="kiara@example.com"
                      className="w-full bg-white border border-sand-300 px-3 py-2 text-xs text-noir-900 focus:outline-none focus:border-noir-900"
                    />
                  </div>
                </div>
              </div>

              {/* Delivery Address */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs uppercase tracking-widest text-noir-900 font-medium">
                    2. Delivery Destination
                  </h4>
                  {currentUser?.addresses?.length > 0 && (
                    <span className="text-[10px] text-stone-400 font-light">
                      Select saved address below:
                    </span>
                  )}
                </div>

                {/* Saved Address Quick Select Pills */}
                {currentUser?.addresses?.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-2.5 mb-2.5">
                    {currentUser.addresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr)}
                        className={`p-2 border text-left text-xs shrink-0 max-w-[200px] transition-colors ${
                          formData.address === addr.street
                            ? "border-noir-950 bg-sand-100 font-medium"
                            : "border-sand-300 bg-white hover:border-sand-400"
                        }`}
                      >
                        <div className="flex items-center gap-1 text-[10px] uppercase text-stone-500">
                          <MapPin className="w-3 h-3 text-gold-600" />
                          <span>{addr.tag}</span>
                        </div>
                        <p className="text-[11px] text-noir-900 truncate mt-0.5">
                          {addr.street}
                        </p>
                      </button>
                    ))}
                  </div>
                )}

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
                      placeholder="Flat 402, Signature Towers, Bandra West"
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
                        placeholder="Mumbai"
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
                        placeholder="400050"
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

              {/* Payment Method Selector */}
              <div className="pt-2">
                <h4 className="text-xs uppercase tracking-widest text-noir-900 font-medium mb-3">
                  3. Select Gateway Method
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("upi")}
                    className={`p-3.5 border text-left transition-all ${
                      paymentMethod === "upi"
                        ? "border-noir-950 bg-sand-100 ring-1 ring-noir-950"
                        : "border-sand-300 bg-white hover:border-sand-400"
                    }`}
                  >
                    <Smartphone className="w-4 h-4 text-emerald-600 mb-1.5" />
                    <p className="text-xs font-medium text-noir-950">Instant UPI</p>
                    <p className="text-[10px] text-stone-500 font-light">QR Code, GPay, PhonePe</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("card")}
                    className={`p-3.5 border text-left transition-all ${
                      paymentMethod === "card"
                        ? "border-noir-950 bg-sand-100 ring-1 ring-noir-950"
                        : "border-sand-300 bg-white hover:border-sand-400"
                    }`}
                  >
                    <CreditCard className="w-4 h-4 text-gold-600 mb-1.5" />
                    <p className="text-xs font-medium text-noir-950">Card Gateway</p>
                    <p className="text-[10px] text-stone-500 font-light">Visa, Master, 3D Secure</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={`p-3.5 border text-left transition-all ${
                      paymentMethod === "cod"
                        ? "border-noir-950 bg-sand-100 ring-1 ring-noir-950"
                        : "border-sand-300 bg-white hover:border-sand-400"
                    }`}
                  >
                    <Banknote className="w-4 h-4 text-stone-700 mb-1.5" />
                    <p className="text-xs font-medium text-noir-950">Cash on Delivery</p>
                    <p className="text-[10px] text-stone-500 font-light">Pay upon doorstep arrival</p>
                  </button>
                </div>
              </div>

              {/* Order Summary Recap */}
              <div className="p-4 bg-sand-100/70 border border-sand-200 text-xs space-y-1.5">
                <div className="flex justify-between text-stone-600 font-light">
                  <span>Bag Subtotal ({cart.length} items)</span>
                  <span>₹{subtotal.toLocaleString("en-IN")}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-light">
                    <span>Privilege Savings</span>
                    <span>-₹{discountAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between text-stone-600 font-light">
                  <span>Insured Doorstep Shipping</span>
                  <span>{isFreeShipping ? "FREE" : `₹${shippingFee}`}</span>
                </div>
                <div className="flex justify-between text-noir-950 font-medium text-sm pt-2 border-t border-sand-200">
                  <span>Amount to Pay</span>
                  <span className="font-serif text-base">
                    ₹{total.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-noir-950 hover:bg-gold-600 text-sand-50 py-4 px-6 text-xs uppercase tracking-widest font-medium transition-colors shadow-lg flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>
                    {paymentMethod === "cod"
                      ? `Place COD Order (₹${total.toLocaleString("en-IN")})`
                      : `Open Gateway & Pay ₹${total.toLocaleString("en-IN")}`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="flex items-center justify-center gap-3 text-[10px] text-stone-400 font-light mt-3">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-gold-500" /> 1-Year Tarnish Warranty
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Truck className="w-3.5 h-3.5 text-gold-500" /> Express 48-Hour Dispatch
                  </span>
                </div>
              </div>
            </form>
          ) : (
            /* Order Confirmed Success Screen */
            <div className="p-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8 stroke-[1.5]" />
              </div>

              <div>
                <span className="text-[11px] uppercase tracking-widest text-gold-600 font-medium block mb-1">
                  Thank You, {formData.name || "Valued Patron"}
                </span>
                <h3 className="font-serif text-2xl sm:text-3xl text-noir-950 font-normal">
                  Your Heirloom Is Being Handcrafted
                </h3>
                <p className="text-xs text-stone-500 font-light mt-2 max-w-md mx-auto">
                  Order reference <strong className="font-mono text-noir-900">{orderId}</strong> has been logged into your account and our workshop.
                </p>
              </div>

              {/* Order Card Recap */}
              <div className="bg-sand-100 border border-sand-200 p-4 max-w-sm mx-auto text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-stone-500 font-light">Payment Method:</span>
                  <span className="font-medium text-noir-900 uppercase">
                    {confirmedOrder?.paymentMethod || paymentMethod}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 font-light">Delivery to:</span>
                  <span className="font-medium text-noir-900">{formData.city || "Mumbai"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-500 font-light">Estimated Delivery:</span>
                  <span className="font-medium text-emerald-800">3–4 Business Days</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-sand-200 text-sm font-serif">
                  <span>Total Amount:</span>
                  <span>₹{(confirmedOrder?.total ?? total).toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2.5 max-w-sm mx-auto pt-2">
                {currentUser ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleFinish();
                      setIsAccountModalOpen(true);
                    }}
                    className="w-full bg-noir-950 hover:bg-gold-600 text-sand-50 py-3 px-4 text-xs uppercase tracking-widest font-medium transition-colors shadow-sm flex items-center justify-center gap-2"
                  >
                    <span>View in My Past Orders</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      handleFinish();
                      setIsAuthModalOpen(true);
                    }}
                    className="w-full bg-noir-950 hover:bg-gold-600 text-sand-50 py-3 px-4 text-xs uppercase tracking-widest font-medium transition-colors shadow-sm flex items-center justify-center gap-2"
                  >
                    <span>Sign In to Track Future Orders</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                <a
                  href={getWhatsAppConfirmationLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20ba59] text-white py-2.5 px-4 text-xs uppercase tracking-wider font-medium transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Receive Live Updates on WhatsApp</span>
                </a>

                <button
                  type="button"
                  onClick={handleFinish}
                  className="w-full text-stone-500 hover:text-stone-900 py-2 text-xs uppercase tracking-widest font-light transition-colors"
                >
                  Continue Browsing {brandName}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Payment Gateway Modal */}
      <PaymentGatewayModal
        isOpen={isGatewayOpen}
        onClose={() => setIsGatewayOpen(false)}
        amount={activeIntent?.amount ?? total}
        customerInfo={formData}
        paymentIntent={activeIntent}
        onPaymentSuccess={finishOrderSuccess}
      />
    </>
  );
}
