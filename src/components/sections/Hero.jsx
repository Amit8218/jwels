import React from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { useProducts } from "../../context/ProductContext";
import { formatInlineBrandText } from "../../utils/security";

export default function Hero({ onExploreClick, onBestsellerClick }) {
  const { storeSettings } = useProducts();
  const brandName = formatInlineBrandText(storeSettings?.brandName, "AURA");

  return (
    <section className="relative overflow-hidden bg-sand-50 border-b border-sand-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-18 lg:py-20">
        <div className="space-y-6 sm:space-y-7 text-center">
          <div className="inline-flex items-center gap-2 bg-sand-100 border border-sand-300/80 px-3.5 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-gold-500 animate-pulse-subtle" />
            <span className="text-[10px] sm:text-[11px] uppercase tracking-widest text-noir-900 font-light">
              Autumn / Winter 2026 {brandName} Collection
            </span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-noir-950 font-light leading-[1.12] tracking-tight">
            Quiet Luxury. <br />
            <span className="italic font-normal gold-gradient-text">
              Modern Heirlooms.
            </span>
          </h1>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={onExploreClick}
              className="w-full sm:w-auto bg-noir-950 hover:bg-gold-600 text-sand-50 py-3.5 px-8 text-xs uppercase tracking-widest font-medium transition-all duration-300 shadow-md flex items-center justify-center gap-2 group"
            >
              <span>Shop The Collection</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>

            <button
              type="button"
              onClick={onBestsellerClick}
              className="w-full sm:w-auto bg-transparent hover:bg-sand-100 text-noir-900 border border-sand-300 py-3.5 px-8 text-xs uppercase tracking-widest font-light transition-all duration-300"
            >
              Explore Bestsellers
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

