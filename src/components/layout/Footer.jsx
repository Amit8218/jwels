import React, { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { InstagramIcon } from "../common/Icons";
import { useCart } from "../../context/CartContext";
import { useProducts } from "../../context/ProductContext";
import { apiPost } from "../../utils/api";

export default function Footer({ onOpenRingGuide }) {
  const { showToast } = useCart();
  const { storeSettings } = useProducts();
  const brandName = storeSettings?.brandName || "AURA";
  const brandSubtitle = storeSettings?.brandSubtitle ?? "ATELIER";
  const logoUrl = storeSettings?.logoUrl || "";
  const fullBrand = [brandName, brandSubtitle].filter(Boolean).join(" ");

  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email || !email.includes("@")) return;
    const res = await apiPost("/api/newsletter", { email });
    if (res?.success) {
      setSubscribed(true);
      showToast(`Welcome to ${fullBrand}! Use code ${res.promoCode || "WELCOME10"} for 10% off.`);
    } else {
      showToast(res?.error || "Could not subscribe.", "error");
    }
  };

  return (
    <footer className="bg-noir-950 text-sand-100 pt-16 pb-24 lg:pb-16 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Quality & Return Policy Notice */}
        <div className="pb-12 border-b border-white/10 text-center max-w-2xl mx-auto">
          <p className="text-[10px] uppercase tracking-[0.25em] text-gold-400 font-medium mb-2">
            {brandName} Quality Commitment
          </p>
          <p className="font-serif text-base sm:text-lg text-sand-100 font-light italic">
            &ldquo;To maintain the quality and experience we don&apos;t encourage item return.&rdquo;
          </p>
        </div>

        {/* Main Footer Links & Newsletter */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 py-14 border-b border-white/10">
          {/* Brand Info */}
          <div className="md:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              {logoUrl && (
                <img
                  src={logoUrl}
                  alt={brandName}
                  className="h-11 w-auto max-w-[120px] rounded-lg object-contain shrink-0 ring-1 ring-white/15 bg-white/5 shadow-sm"
                />
              )}
              <div>
                <span className="font-serif text-xl sm:text-2xl tracking-[0.16em] font-light text-sand-50 uppercase block leading-none">
                  {brandName}
                </span>
                {brandSubtitle && (
                  <span className="block text-[8px] uppercase tracking-[0.35em] text-gold-400 font-sans mt-1">
                    {brandSubtitle}
                  </span>
                )}
              </div>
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
                  href={`https://wa.me/919876543210?text=${encodeURIComponent(
                    `Hello ${fullBrand}, I'd like to track my order`
                  )}`}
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
              The {brandName} Journal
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
          <p>© {new Date().getFullYear()} {fullBrand.toUpperCase()}. Handcrafted with precision.</p>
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
