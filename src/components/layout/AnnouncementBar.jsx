import React, { useState, useEffect } from "react";
import { Sparkles, ShieldCheck, Truck, ArrowRight } from "lucide-react";
import { useProducts } from "../../context/ProductContext";
import { formatInlineBrandText } from "../../utils/security";

const ANNOUNCEMENTS = [
  {
    icon: Truck,
    text: "Complimentary Express Courier on orders above ₹2,499",
    code: "CODE: WELCOME10 for 10% OFF"
  },
  {
    icon: ShieldCheck,
    text: "Quality Checked Packaging & Pan-India Insured Shipping",
    code: "Crafted with Care"
  },
  {
    icon: Sparkles,
    text: "New Drop: Signature Luxury Collection is now live",
    code: "Shop New In"
  }
];

export default function AnnouncementBar() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const { storeSettings } = useProducts();
  const brandName = formatInlineBrandText(storeSettings?.brandName, "AURA");
  const brandSubtitle = formatInlineBrandText(storeSettings?.brandSubtitle ?? "ATELIER");
  const fullBrand = [brandName, brandSubtitle].filter(Boolean).join(" ");

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % ANNOUNCEMENTS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const current = ANNOUNCEMENTS[currentIndex];
  const Icon = current.icon;

  return (
    <aside aria-label="Announcements" className="bg-noir-950 text-sand-100 text-[11px] sm:text-xs py-2 px-4 transition-all border-b border-white/5">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        <div className="hidden md:flex items-center gap-2 text-gold-300 font-serif italic tracking-wider shrink-0">
          <span>{fullBrand}</span>
          <span className="text-white/30">•</span>
          <span className="text-[10px] tracking-widest uppercase font-sans font-light text-sand-300">
            Fine Minimalist Jewellery
          </span>
        </div>

        <div className="flex-1 flex items-center justify-center gap-2 text-center transition-all duration-500 ease-in-out">
          <Icon className="w-3.5 h-3.5 text-gold-400 shrink-0 animate-pulse-subtle" />
          <span className="font-light tracking-wide text-sand-100">
            {current.text}
          </span>
          <span className="hidden sm:inline-block text-[10px] uppercase tracking-widest font-medium text-gold-300 bg-white/10 px-2 py-0.5 rounded-full ml-1.5">
            {current.code}
          </span>
        </div>

        <div className="hidden md:flex items-center gap-4 text-[10px] tracking-widest uppercase text-sand-300 font-light shrink-0">
          <a
            href={`https://wa.me/919876543210?text=${encodeURIComponent(
              `Hello ${fullBrand}, I'm inquiring about a jewellery piece`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-gold-300 transition-colors flex items-center gap-1"
          >
            <span>Concierge Support</span>
            <ArrowRight className="w-2.5 h-2.5" />
          </a>
        </div>
      </div>
    </aside>
  );
}

