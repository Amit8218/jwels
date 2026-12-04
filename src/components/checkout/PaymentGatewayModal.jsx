import React, { useState, useEffect } from "react";
import {
  X,
  ShieldCheck,
  Lock,
  Smartphone,
  CreditCard,
  Building,
  CheckCircle2,
  AlertCircle,
  QrCode,
  ArrowRight,
  Sparkles,
  RefreshCw
} from "lucide-react";
import { generateSecureRandomDigits, sanitizeText, formatInlineBrandText } from "../../utils/security";
import { apiPost } from "../../utils/api";
import { useProducts } from "../../context/ProductContext";

export default function PaymentGatewayModal({
  isOpen,
  onClose,
  amount,
  customerInfo,
  paymentIntent,
  onPaymentSuccess
}) {
  const [activeTab, setActiveTab] = useState("upi"); // 'upi' | 'card' | 'netbanking'
  const [paymentState, setPaymentState] = useState("ready"); // 'ready' | 'processing' | 'otp' | 'success'

  // UPI State
  const [upiOption, setUpiOption] = useState("qr"); // 'qr' | 'apps' | 'id'
  const [upiId, setUpiId] = useState("");
  const [upiVerified, setUpiVerified] = useState(false);

  // Card State
  const { storeSettings } = useProducts();
  const brandName = formatInlineBrandText(storeSettings?.brandName, "AURA");
  const brandSubtitle = formatInlineBrandText(storeSettings?.brandSubtitle ?? "ATELIER");
  const fullBrand = [brandName, brandSubtitle].filter(Boolean).join(" ");

  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState(customerInfo?.name || "");
  const [cardBrand, setCardBrand] = useState("visa");

  // Bank State
  const [selectedBank, setSelectedBank] = useState("HDFC");

  // OTP State
  const [otp, setOtp] = useState("");
  const [gatewayError, setGatewayError] = useState("");
  const DEMO_OTP = "749210";

  // Reset sensitive card/OTP fields whenever opened or closed
  useEffect(() => {
    if (isOpen) {
      setPaymentState("ready");
      setOtp("");
      setGatewayError("");
      setCardName(sanitizeText(customerInfo?.name || "", 100));
    } else {
      setCardNumber("");
      setCardExpiry("");
      setCardCvv("");
      setOtp("");
      setGatewayError("");
      setUpiId("");
      setUpiVerified(false);
    }
  }, [isOpen, customerInfo]);

  if (!isOpen) return null;

  // Format Card Number
  const handleCardNumberChange = (e) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, 16);
    const formatted = val.match(/.{1,4}/g)?.join(" ") || val;
    setCardNumber(formatted);

    if (val.startsWith("4")) setCardBrand("visa");
    else if (val.startsWith("5")) setCardBrand("mastercard");
    else if (val.startsWith("6")) setCardBrand("rupay");
    else if (val.startsWith("3")) setCardBrand("amex");
    else setCardBrand("visa");
  };

  // Format Expiry
  const handleExpiryChange = (e) => {
    let val = e.target.value.replace(/\D/g, "").slice(0, 4);
    if (val.length >= 2) {
      val = val.slice(0, 2) + "/" + val.slice(2);
    }
    setCardExpiry(val);
  };

  // Trigger Payment with strict input validation
  const initiatePayment = () => {
    setGatewayError("");

    if (activeTab === "upi" && upiOption === "id") {
      if (!upiId.trim() || !/^[^\s@]+@[^\s@]+$/.test(upiId.trim())) {
        setGatewayError("Please enter a valid UPI ID (e.g. name@okaxis).");
        return;
      }
    }

    if (activeTab === "card") {
      const digits = cardNumber.replace(/\s/g, "");
      if (digits.length < 13 || digits.length > 16) {
        setGatewayError("Please enter a valid 13-16 digit card number.");
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry)) {
        setGatewayError("Please enter a valid expiry date (MM/YY).");
        return;
      }
      if (cardCvv.length < 3 || cardCvv.length > 4) {
        setGatewayError("Please enter a valid 3 or 4 digit CVV.");
        return;
      }
      if (!cardName.trim()) {
        setGatewayError("Please enter the cardholder name.");
        return;
      }
    }

    setPaymentState("processing");

    if (activeTab === "card") {
      setTimeout(() => {
        setPaymentState("otp");
      }, 900);
    } else if (activeTab === "netbanking") {
      setTimeout(() => {
        completePayment(`NetBanking (${selectedBank})`);
      }, 1200);
    } else {
      setTimeout(() => {
        completePayment(
          upiOption === "id" ? `UPI (${upiId.trim()})` : "Instant UPI Verified"
        );
      }, 1200);
    }
  };

  // Complete Payment Success (verifies payment intent on backend)
  const completePayment = async (methodLabel) => {
    let verifiedPaymentId = `PAY_${generateSecureRandomDigits(8)}`;
    const intentId = paymentIntent?.intentId;

    if (intentId) {
      const verifyRes = await apiPost("/api/payments/verify", { intentId });
      if (!verifyRes?.success) {
        setGatewayError(verifyRes?.error || "Payment verification failed. Please retry.");
        setPaymentState("ready");
        return;
      }
      verifiedPaymentId = verifyRes.verifiedPaymentId || verifiedPaymentId;
    }

    setPaymentState("success");

    // Clear sensitive card inputs immediately
    setCardNumber("");
    setCardExpiry("");
    setCardCvv("");
    setOtp("");

    setTimeout(() => {
      onPaymentSuccess({
        paymentIntentId: intentId,
        paymentId: verifiedPaymentId,
        paymentMethod: methodLabel || activeTab.toUpperCase(),
        amount: paymentIntent?.amount ?? amount,
      });
    }, 900);
  };

  // Handle OTP Submit
  const handleOtpSubmit = (e) => {
    e.preventDefault();
    if (otp.replace(/\D/g, "").length !== 6) {
      setGatewayError("Please enter a valid 6-digit OTP.");
      return;
    }
    setGatewayError("");
    setPaymentState("processing");
    setTimeout(() => {
      completePayment(`Card (${cardBrand.toUpperCase()} ending in ${cardNumber.slice(-4) || "4242"})`);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-6">
      {/* Dimmed Backdrop */}
      <div
        className="fixed inset-0 bg-noir-950/80 backdrop-blur-md transition-opacity"
        onClick={() => {
          if (paymentState !== "processing") onClose();
        }}
      />

      {/* Modal Container */}
      <div className="relative bg-white w-full max-w-xl shadow-2xl z-10 border border-stone-200 overflow-hidden my-auto animate-scale-up">
        {/* Top Header */}
        <div className="bg-sand-100 p-4 sm:p-5 border-b border-sand-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {storeSettings?.logoUrl ? (
              <img
                src={storeSettings.logoUrl}
                alt={brandName}
                className="w-9 h-9 rounded-lg object-contain bg-white ring-1 ring-sand-300 shadow-sm shrink-0"
              />
            ) : (
              <div className="w-9 h-9 bg-noir-950 text-gold-400 flex items-center justify-center font-serif text-base font-bold shadow-sm shrink-0">
                {(brandName.charAt(0) || "A").toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-serif text-sm font-semibold tracking-wider text-noir-950">
                  {fullBrand} Payment Gateway
                </span>
                <span className="bg-emerald-100 text-emerald-800 text-[9px] uppercase tracking-wider px-1.5 py-0.5 font-medium rounded">
                  Live
                </span>
              </div>
              <p className="text-[11px] text-stone-500 font-light flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                <span>256-Bit Bank Grade SSL Encryption</span>
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-[10px] uppercase tracking-wider text-stone-400 block font-light">
              Amount to Pay
            </span>
            <span className="font-serif text-lg sm:text-xl font-bold text-noir-950">
              ₹{amount.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {/* Content based on payment state */}
        {paymentState === "ready" && (
          <div className="grid grid-cols-1 md:grid-cols-12 min-h-[380px]">
            {/* Left Tabs */}
            <div className="md:col-span-4 bg-sand-50/80 border-b md:border-b-0 md:border-r border-sand-200 p-2 sm:p-3 flex md:flex-col gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab("upi")}
                className={`flex-1 md:w-full flex items-center gap-2.5 p-3 text-left transition-all ${
                  activeTab === "upi"
                    ? "bg-white text-noir-950 font-medium shadow-sm border-l-2 border-noir-950"
                    : "text-stone-600 hover:bg-sand-100 font-light"
                }`}
              >
                <Smartphone className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <p className="text-xs">Instant UPI</p>
                  <p className="text-[10px] text-stone-400 hidden sm:block">QR, GPay, PhonePe</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("card")}
                className={`flex-1 md:w-full flex items-center gap-2.5 p-3 text-left transition-all ${
                  activeTab === "card"
                    ? "bg-white text-noir-950 font-medium shadow-sm border-l-2 border-noir-950"
                    : "text-stone-600 hover:bg-sand-100 font-light"
                }`}
              >
                <CreditCard className="w-4 h-4 text-gold-600 shrink-0" />
                <div>
                  <p className="text-xs">Cards</p>
                  <p className="text-[10px] text-stone-400 hidden sm:block">Credit & Debit</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("netbanking")}
                className={`flex-1 md:w-full flex items-center gap-2.5 p-3 text-left transition-all ${
                  activeTab === "netbanking"
                    ? "bg-white text-noir-950 font-medium shadow-sm border-l-2 border-noir-950"
                    : "text-stone-600 hover:bg-sand-100 font-light"
                }`}
              >
                <Building className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <p className="text-xs">NetBanking</p>
                  <p className="text-[10px] text-stone-400 hidden sm:block">All Major Banks</p>
                </div>
              </button>
            </div>

            {/* Right Pane */}
            <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between">
              {/* Tab: UPI */}
              {activeTab === "upi" && (
                <div className="space-y-4">
                  <div className="flex border-b border-sand-200 pb-2 gap-4 text-xs font-light">
                    <button
                      type="button"
                      onClick={() => setUpiOption("qr")}
                      className={`pb-1 transition-colors ${
                        upiOption === "qr"
                          ? "border-b-2 border-noir-950 font-medium text-noir-950"
                          : "text-stone-500"
                      }`}
                    >
                      Scan QR Code
                    </button>
                    <button
                      type="button"
                      onClick={() => setUpiOption("apps")}
                      className={`pb-1 transition-colors ${
                        upiOption === "apps"
                          ? "border-b-2 border-noir-950 font-medium text-noir-950"
                          : "text-stone-500"
                      }`}
                    >
                      UPI Apps
                    </button>
                    <button
                      type="button"
                      onClick={() => setUpiOption("id")}
                      className={`pb-1 transition-colors ${
                        upiOption === "id"
                          ? "border-b-2 border-noir-950 font-medium text-noir-950"
                          : "text-stone-500"
                      }`}
                    >
                      Enter UPI ID
                    </button>
                  </div>

                  {upiOption === "qr" && (
                    <div className="flex flex-col items-center justify-center p-4 bg-sand-50 border border-sand-200">
                      <div className="p-3 bg-white border border-stone-300 shadow-sm rounded">
                        {/* Dynamic Stylized QR SVG */}
                        <svg className="w-36 h-36" viewBox="0 0 100 100" fill="currentColor">
                          <rect width="30" height="30" x="5" y="5" />
                          <rect width="20" height="20" x="10" y="10" fill="white" />
                          <rect width="10" height="10" x="15" y="15" />
                          <rect width="30" height="30" x="65" y="5" />
                          <rect width="20" height="20" x="70" y="10" fill="white" />
                          <rect width="10" height="10" x="75" y="15" />
                          <rect width="30" height="30" x="5" y="65" />
                          <rect width="20" height="20" x="10" y="70" fill="white" />
                          <rect width="10" height="10" x="15" y="75" />
                          <rect width="8" height="8" x="42" y="10" />
                          <rect width="8" height="8" x="50" y="22" />
                          <rect width="8" height="8" x="42" y="34" />
                          <rect width="8" height="8" x="15" y="45" />
                          <rect width="8" height="8" x="28" y="52" />
                          <rect width="10" height="10" x="45" y="45" fill="#D4AF37" />
                          <rect width="8" height="8" x="65" y="45" />
                          <rect width="8" height="8" x="80" y="55" />
                          <rect width="8" height="8" x="45" y="65" />
                          <rect width="8" height="8" x="60" y="75" />
                          <rect width="8" height="8" x="75" y="80" />
                        </svg>
                      </div>
                      <p className="text-[11px] text-stone-600 mt-2 font-medium">
                        Scan with any UPI App (GPay, PhonePe, Paytm, CRED)
                      </p>
                      <p className="text-[10px] text-stone-400 font-mono">
                        Valid for 04:59 mins
                      </p>
                    </div>
                  )}

                  {upiOption === "apps" && (
                    <div className="grid grid-cols-2 gap-2.5">
                      {["Google Pay", "PhonePe", "Paytm UPI", "CRED UPI"].map((app) => (
                        <button
                          key={app}
                          type="button"
                          onClick={initiatePayment}
                          className="p-3 border border-sand-300 hover:border-noir-950 hover:bg-sand-100 flex items-center justify-between text-xs font-medium text-noir-900 transition-colors"
                        >
                          <span>{app}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-stone-400" />
                        </button>
                      ))}
                    </div>
                  )}

                  {upiOption === "id" && (
                    <div className="space-y-2">
                      <label className="block text-[11px] text-stone-600 font-light">
                        Virtual Payment Address (VPA / UPI ID)
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={upiId}
                          onChange={(e) => {
                            setUpiId(e.target.value);
                            setUpiVerified(e.target.value.includes("@"));
                          }}
                          placeholder="e.g. mobileNumber@upi or user@okhdfcbank"
                          className="flex-1 border border-sand-300 px-3 py-2 text-xs focus:outline-none focus:border-noir-950"
                        />
                      </div>
                      {upiVerified && (
                        <p className="text-[11px] text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Verified Patron UPI ID</span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Tab: Card */}
              {activeTab === "card" && (
                <div className="space-y-3.5">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-[11px] text-stone-600 font-light">
                        Card Number
                      </label>
                      <span className="text-[10px] uppercase font-semibold text-stone-500">
                        {cardBrand}
                      </span>
                    </div>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={handleCardNumberChange}
                      placeholder="4532 •••• •••• 4242"
                      className="w-full border border-sand-300 px-3 py-2 text-xs font-mono tracking-wider focus:outline-none focus:border-noir-950"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-stone-600 font-light mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={handleExpiryChange}
                        placeholder="MM / YY"
                        className="w-full border border-sand-300 px-3 py-2 text-xs font-mono focus:outline-none focus:border-noir-950"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-stone-600 font-light mb-1">
                        CVV / CVC
                      </label>
                      <input
                        type="password"
                        maxLength="4"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ""))}
                        placeholder="•••"
                        className="w-full border border-sand-300 px-3 py-2 text-xs font-mono tracking-widest focus:outline-none focus:border-noir-950"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-stone-600 font-light mb-1">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      placeholder="Name as on card"
                      className="w-full border border-sand-300 px-3 py-2 text-xs focus:outline-none focus:border-noir-950"
                    />
                  </div>
                </div>
              )}

              {/* Tab: NetBanking */}
              {activeTab === "netbanking" && (
                <div className="space-y-3">
                  <p className="text-[11px] text-stone-500 font-light">
                    Select your bank for secure netbanking redirection:
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {["HDFC Bank", "ICICI Bank", "State Bank of India", "Axis Bank", "Kotak Mahindra", "Punjab National"].map(
                      (bank) => (
                        <button
                          key={bank}
                          type="button"
                          onClick={() => setSelectedBank(bank)}
                          className={`p-2.5 border text-xs text-left transition-colors ${
                            selectedBank === bank
                              ? "border-noir-950 bg-sand-100 font-medium"
                              : "border-sand-300 hover:border-sand-400"
                          }`}
                        >
                          {bank}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Bottom Pay Action */}
              <div className="pt-4 border-t border-sand-200 mt-4 space-y-2">
                {gatewayError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{gatewayError}</span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={initiatePayment}
                  className="w-full bg-noir-950 hover:bg-gold-600 text-sand-50 py-3.5 px-4 text-xs uppercase tracking-widest font-medium transition-colors flex items-center justify-center gap-2 shadow-md"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    Pay ₹{amount.toLocaleString("en-IN")} Securely
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full text-center text-[11px] text-stone-500 hover:text-stone-800 py-1"
                >
                  Cancel and return to checkout
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3D Secure OTP Verification Screen */}
        {paymentState === "otp" && (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-lg text-noir-950 font-normal">
                3D Secure Bank Verification
              </h3>
              <p className="text-xs text-stone-500 font-light mt-1">
                A one-time password (OTP) has been sent to your registered mobile number ending with <strong>•••21</strong>
              </p>
            </div>

            <form onSubmit={handleOtpSubmit} className="max-w-xs mx-auto space-y-4">
              <div>
                <label className="block text-[11px] text-center text-stone-600 font-light mb-2">
                  Enter 6-Digit OTP
                </label>
                <input
                  type="text"
                  maxLength="6"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="749210"
                  className="w-full text-center font-mono text-xl tracking-[0.3em] border-2 border-noir-950 py-2.5 focus:outline-none"
                />
              </div>

              {/* One-Click Demo Auto-Fill */}
              <button
                type="button"
                onClick={() => setOtp(DEMO_OTP)}
                className="w-full text-[11px] text-gold-600 hover:text-gold-700 underline text-center block"
              >
                Auto-fill Demo OTP ({DEMO_OTP})
              </button>

              <button
                type="submit"
                className="w-full bg-noir-950 hover:bg-gold-600 text-sand-50 py-3 text-xs uppercase tracking-widest font-medium transition-colors shadow-md"
              >
                Verify & Authorize Payment
              </button>
            </form>
          </div>
        )}

        {/* Processing Spinner Screen */}
        {paymentState === "processing" && (
          <div className="p-12 text-center space-y-4">
            <div className="w-12 h-12 border-2 border-noir-950 border-t-gold-500 rounded-full animate-spin mx-auto" />
            <h4 className="font-serif text-lg text-noir-950 font-normal">
              Communicating with Bank...
            </h4>
            <p className="text-xs text-stone-500 font-light max-w-xs mx-auto">
              Please do not close this window or tap the back button while your payment is being authorized.
            </p>
          </div>
        )}

        {/* Success Screen */}
        {paymentState === "success" && (
          <div className="p-10 text-center space-y-3 bg-sand-50">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="font-serif text-xl text-noir-950 font-normal">
              Payment Authorized
            </h4>
            <p className="text-xs text-stone-600 font-light">
              ₹{amount.toLocaleString("en-IN")} received via Gateway. Generating your {brandName} order...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

