import React, { useState } from "react";
import { X, Mail, Lock, User, Phone, ArrowRight, AlertCircle, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useProducts } from "../../context/ProductContext";
import { formatInlineBrandText } from "../../utils/security";

export default function AuthModal() {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    authMode,
    setAuthMode,
    login,
    signup,
    loginAsDemo,
  } = useAuth();

  const { showToast } = useCart();
  const { storeSettings } = useProducts();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setErrorMsg("");
    setIsSubmitting(true);

    try {
      if (authMode === "login") {
        const res = await login(email, password);
        if (res.success) {
          if (res.isAdmin) {
            showToast("Authenticated with Administrator Privileges.");
          } else {
            showToast(`Welcome back, ${res.user.name || email.split("@")[0]}!`);
          }
          setIsAuthModalOpen(false);
          setEmail("");
          setPassword("");
        } else {
          setErrorMsg(res.error || "Invalid email or password.");
        }
      } else {
        const res = await signup({ name, email, phone, password });
        if (res.success) {
          showToast(`Welcome to ${[formatInlineBrandText(storeSettings?.brandName, "AURA"), formatInlineBrandText(storeSettings?.brandSubtitle)].filter(Boolean).join(" ")}, ${name || email.split("@")[0]}!`);
          setIsAuthModalOpen(false);
          setName("");
          setEmail("");
          setPhone("");
          setPassword("");
        } else {
          setErrorMsg(res.error || "Failed to create account.");
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoCustomerLogin = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const res = await loginAsDemo();
      if (res.success) {
        showToast("Signed in as Patron Kiara Sharma");
        setIsAuthModalOpen(false);
      } else {
        setErrorMsg(res.error || "Demo sign-in unavailable.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-6 bg-noir-950/75 backdrop-blur-sm animate-fade-in">
      <div className="relative bg-sand-50 w-full max-w-md shadow-2xl z-10 border border-sand-300 overflow-hidden my-auto animate-scale-up">
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-sand-200 bg-sand-100/60 flex items-center justify-between">
          <div>
            <span className="text-[10px] tracking-widest text-gold-600 font-medium block mb-0.5">
              {[formatInlineBrandText(storeSettings?.brandName, "AURA"), formatInlineBrandText(storeSettings?.brandSubtitle || "Circle")].filter(Boolean).join(" ")}
            </span>
            <h3 className="font-serif text-xl sm:text-2xl text-noir-950 font-normal">
              {authMode === "login" ? "Sign In to Your Account" : "Create Patron Account"}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(false)}
            className="w-8 h-8 rounded-full bg-sand-200/80 hover:bg-noir-950 hover:text-sand-50 flex items-center justify-center text-stone-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-sand-200 bg-sand-100/30 text-xs uppercase tracking-widest font-light">
          <button
            type="button"
            onClick={() => {
              setAuthMode("login");
              setErrorMsg("");
            }}
            className={`flex-1 py-3 text-center transition-colors ${
              authMode === "login"
                ? "border-b-2 border-noir-950 font-medium text-noir-950 bg-sand-50"
                : "text-stone-500 hover:text-stone-900"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthMode("signup");
              setErrorMsg("");
            }}
            className={`flex-1 py-3 text-center transition-colors ${
              authMode === "signup"
                ? "border-b-2 border-noir-950 font-medium text-noir-950 bg-sand-50"
                : "text-stone-500 hover:text-stone-900"
            }`}
          >
            New Patron
          </button>
        </div>

        {/* Form Body */}
        <div className="p-6 sm:p-7 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {authMode === "signup" && (
              <>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Kiara Sharma"
                      className="w-full bg-white border border-sand-300 pl-9 pr-3 py-2 text-xs text-noir-950 focus:outline-none focus:border-gold-500 font-light"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium mb-1">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98000 00000"
                      className="w-full bg-white border border-sand-300 pl-9 pr-3 py-2 text-xs text-noir-950 focus:outline-none focus:border-gold-500 font-light"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium mb-1">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setErrorMsg("");
                  }}
                  placeholder="patron@example.com"
                  className="w-full bg-white border border-sand-300 pl-9 pr-3 py-2 text-xs text-noir-950 focus:outline-none focus:border-gold-500 font-light"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium">
                  Password <span className="text-rose-500">*</span>
                </label>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={authMode === "signup" ? 6 : undefined}
                  autoComplete={authMode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg("");
                  }}
                  placeholder={authMode === "signup" ? "Min 6 characters" : "••••••••"}
                  className="w-full bg-white border border-sand-300 pl-9 pr-10 py-2 text-xs text-noir-950 focus:outline-none focus:border-gold-500 font-light"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-700"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-noir-950 text-sand-50 hover:bg-gold-600 py-3 text-xs uppercase tracking-widest font-light transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <span>{authMode === "login" ? "Sign In" : "Create Account"}</span>
              <ArrowRight className="w-4 h-4 text-gold-400" />
            </button>
          </form>

          {/* Quick Demo Customer Button */}
          <div className="pt-3 border-t border-sand-200">
            <button
              type="button"
              onClick={handleDemoCustomerLogin}
              className="w-full py-2 px-3 bg-sand-100 hover:bg-sand-200 text-stone-700 text-[11px] font-light flex items-center justify-center gap-1.5 transition-colors border border-sand-200"
            >
              <span>One-Click Customer Demo (Kiara Sharma)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
