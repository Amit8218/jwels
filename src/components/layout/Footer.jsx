import React, { useState } from "react";
import { ArrowRight, ShieldCheck, RefreshCw, Sparkles, Check } from "lucide-react";
import { InstagramIcon } from "../common/Icons";
import { useCart } from "../../context/CartContext";
import { apiPost } from "../../utils/api";

export default function Footer({ onOpenRingGuide }) {
  const { showToast } = useCart();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email || !email.includes("@")) return;
    const res = await apiPost("/api/newsletter", { email });
    if (res?.success) {
      setSubscribed(true);
      showToast(`Welcome to the Atelier! Use code ${res.promoCode || "WELCOME10"} for 10% off.`);
    } else {
      showToast(res?.error || "Could not subscribe.", "error");
    }
  };

  return (
    <footer className="bg-noir-950 text-sand-100 pt-16 pb-24 lg:pb-16 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Value Proposition Badges */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-14 border-b border-white/10 text-center">
          <div className="flex flex-col items-center">
            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-3 text-gold-400">
              <Sparkles className="w-5 h-5 stroke-[1.5]" />
            </div>
            <h4 className="text-xs uppercase tracking-widest font-medium text-sand-100 mb-1">
              18K Solid & Vermeil
            </h4>
            <p className="text-[11px] text-sand-400 font-light max-w-[180px]">
              2.5 microns thick gold over recycled 925 sterling silver
            </p>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-3 text-gold-400">
              <ShieldCheck className="w-5 h-5 stroke-[1.5]" />
            </div>
            <h4 className="text-xs uppercase tracking-widest font-medium text-sand-100 mb-1">
              1-Year Warranty
            </h4>
            <p className="text-[11px] text-sand-400 font-light max-w-[180px]">
              Complimentary tarnish protection guarantee on every piece
            </p>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-3 text-gold-400">
              <RefreshCw className="w-5 h-5 stroke-[1.5]" />
            </div>
            <h4 className="text-xs uppercase tracking-widest font-medium text-sand-100 mb-1">
              Hassle-Free Returns
            </h4>
            <p className="text-[11px] text-sand-400 font-light max-w-[180px]">
              7-day exchange window with doorstep reverse pickup
            </p>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center mb-3 text-gold-400">
              <InstagramIcon className="w-5 h-5 stroke-[1.5]" />
            </div>
            <h4 className="text-xs uppercase tracking-widest font-medium text-sand-100 mb-1">
              Instagram Concierge
            </h4>
            <p className="text-[11px] text-sand-400 font-light max-w-[180px]">
              DM us @aura.atelier or tap for instant WhatsApp assistance
            </p>
          </div>
        </div>

        {/* Main Footer Links & Newsletter */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 py-14 border-b border-white/10">
          {/* Brand Info */}
          <div className="md:col-span-4 space-y-4">
            <div>
              <span className="font-serif text-2xl tracking-[0.25em] font-light text-sand-50 uppercase">
                AURA
              </span>
              <span className="block text-[8px] uppercase tracking-[0.45em] text-gold-400 font-sans">
                ATELIER
              </span>
            </div>
            <p className="text-xs text-sand-400 font-light leading-relaxed max-w-sm">
              Consciously crafted fine jewellery designed for modern ritual. Architectural forms, recycled precious metals, and ethical craftsmanship without traditional luxury markups.
            </p>
            <div className="flex items-center gap-4 pt-2">
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center text-sand-300 hover:text-gold-300 hover:border-gold-400/50 transition-colors"
                aria-label="Instagram Profile"
              >
                <InstagramIcon className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-2 space-y-3">
            <p className="text-[11px] uppercase tracking-widest text-gold-400 font-medium">
              Collections
            </p>
            <ul className="space-y-2 text-xs text-sand-300 font-light">
              <li>
                <a href="#shop-collection" className="hover:text-gold-300 transition-colors">
                  The Celestial Solitaires
                </a>
              </li>
              <li>
                <a href="#shop-collection" className="hover:text-gold-300 transition-colors">
                  Liquid Herringbone
                </a>
              </li>
              <li>
                <a href="#shop-collection" className="hover:text-gold-300 transition-colors">
                  Baguette Eternity Bands
                </a>
              </li>
              <li>
                <a href="#shop-collection" className="hover:text-gold-300 transition-colors">
                  Sculptural Dome Hoops
                </a>
              </li>
              <li>
                <a href="#shop-collection" className="hover:text-gold-300 transition-colors">
                  Men's & Unisex Chains
                </a>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div className="md:col-span-2 space-y-3">
            <p className="text-[11px] uppercase tracking-widest text-gold-400 font-medium">
              Client Care
            </p>
            <ul className="space-y-2 text-xs text-sand-300 font-light">
              <li>
                <button
                  type="button"
                  onClick={onOpenRingGuide}
                  className="hover:text-gold-300 transition-colors text-left"
                >
                  Ring Size & Sizer Guide
                </button>
              </li>
              <li>
                <a href="#faq-section" className="hover:text-gold-300 transition-colors">
                  Jewellery Care & Cleaning
                </a>
              </li>
              <li>
                <a href="#faq-section" className="hover:text-gold-300 transition-colors">
                  Shipping & Doorstep Delivery
                </a>
              </li>
              <li>
                <a
                  href="https://wa.me/919876543210?text=Hello%20Aura%20Atelier,%20I'd%20like%20to%20track%20my%20order"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-gold-300 transition-colors"
                >
                  Track Order on WhatsApp
                </a>
              </li>
            </ul>
          </div>

          {/* Newsletter Box */}
          <div className="md:col-span-4 space-y-4">
            <p className="text-[11px] uppercase tracking-widest text-gold-400 font-medium">
              The Atelier Journal
            </p>
            <p className="text-xs text-sand-400 font-light leading-relaxed">
              Join our private circle for early access to limited seasonal runs and a 10% welcome privilege code.
            </p>
            {subscribed ? (
              <div className="bg-white/5 border border-gold-400/30 p-3.5 text-xs text-gold-300 flex items-center gap-2">
                <Check className="w-4 h-4 text-gold-400" />
                <span>You're subscribed! Use code <strong>WELCOME10</strong> at checkout.</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-2">
                <div className="flex">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    required
                    className="flex-1 bg-white/5 border border-white/15 px-3.5 py-2.5 text-xs text-sand-100 placeholder:text-sand-500 focus:outline-none focus:border-gold-400 rounded-none transition-colors"
                  />
                  <button
                    type="submit"
                    className="bg-gold-500 hover:bg-gold-600 text-noir-950 px-4 py-2.5 text-xs uppercase tracking-widest transition-colors flex items-center justify-center font-medium"
                    aria-label="Subscribe"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-[10px] text-sand-500 font-light">
                  No spam. Only quiet luxury releases & private sale invites.
                </p>
              </form>
            )}
          </div>
        </div>

        {/* Copyright & Disclaimer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-[11px] text-sand-500 font-light gap-4">
          <p>© {new Date().getFullYear()} AURA ATELIER. Handcrafted with precision.</p>
          <div className="flex items-center space-x-6">
            <span>Privacy Policy</span>
            <span>Terms of Service</span>
            <span>Hallmark Authenticity</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
