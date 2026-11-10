import React, { useState } from "react";
import { X, Sparkles, Mail, Lock, User, Phone, ArrowRight, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

export default function AuthModal() {
  const { isAuthModalOpen, setIsAuthModalOpen, authMode, setAuthMode, login, signup, loginAsDemo } = useAuth();
  const { showToast } = useCart();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  if (!isAuthModalOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (authMode === "login") {
      login(email, password);
      showToast(`Welcome back, ${email.split("@")[0]}!`);
    } else {
      signup({ name, email, phone });
      showToast(`Welcome to the Atelier, ${name}!`);
    }
  };

  const handleDemoLogin = () => {
    loginAsDemo();
    showToast("Signed in as Patron Kiara Sharma (Gold Tier)");
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-6">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-noir-950/75 backdrop-blur-sm transition-opacity"
        onClick={() => setIsAuthModalOpen(false)}
      />

      {/* Card */}
      <div className="relative bg-sand-50 w-full max-w-md shadow-2xl z-10 border border-sand-200 overflow-hidden my-auto animate-scale-up">
        {/* Header */}
        <div className="p-5 border-b border-sand-200 bg-sand-100/50 flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-widest text-gold-600 font-medium block">
              Atelier Circle
            </span>
            <h3 className="font-serif text-xl text-noir-950 font-normal">
              {authMode === "login" ? "Sign In to Your Account" : "Create Patron Account"}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsAuthModalOpen(false)}
            className="p-1.5 text-stone-500 hover:text-noir-950 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-sand-200 bg-sand-100/30 text-xs uppercase tracking-widest">
          <button
            type="button"
            onClick={() => setAuthMode("login")}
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
            onClick={() => setAuthMode("signup")}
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
        <div className="p-6 space-y-4">
          {/* Quick Demo Button */}
          <div className="bg-gold-100/60 border border-gold-300/80 p-3.5 flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-gold-700 font-semibold block">
                Instant Review Mode
              </span>
              <p className="text-xs text-noir-900 font-medium">
                Log in as Kiara Sharma (with Past Orders)
              </p>
            </div>
            <button
              type="button"
              onClick={handleDemoLogin}
              className="bg-noir-950 hover:bg-gold-600 text-sand-50 px-3 py-1.5 text-[11px] uppercase tracking-wider font-light transition-colors"
            >
              One-Click
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
            {authMode === "signup" && (
              <>
                <div>
                  <label className="block text-[11px] text-stone-600 font-light mb-1">
                    Full Name *
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Aisha Verma"
                      className="w-full bg-white border border-sand-300 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-noir-950"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-stone-600 font-light mb-1">
                    Phone / WhatsApp Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full bg-white border border-sand-300 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-noir-950"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] text-stone-600 font-light mb-1">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="patron@example.com"
                  className="w-full bg-white border border-sand-300 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-noir-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-stone-600 font-light mb-1">
                Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white border border-sand-300 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-noir-950"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-noir-950 hover:bg-gold-600 text-sand-50 py-3 px-4 text-xs uppercase tracking-widest font-medium transition-colors shadow-md mt-2 flex items-center justify-center gap-2"
            >
              <span>{authMode === "login" ? "Sign In" : "Complete Registration"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <p className="text-[10px] text-center text-stone-400 font-light pt-2">
            By signing in, you access exclusive drop previews and track order delivery live.
          </p>
        </div>
      </div>
    </div>
  );
}
