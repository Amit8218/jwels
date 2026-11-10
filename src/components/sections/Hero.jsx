import React from "react";
import { ArrowRight, Sparkles, ShieldCheck, Award } from "lucide-react";

export default function Hero({ onExploreClick, onBestsellerClick }) {
  return (
    <section className="relative overflow-hidden bg-sand-50 border-b border-sand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left: Editorial Copy */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-7 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-sand-100 border border-sand-300/80 px-3.5 py-1.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-gold-500 animate-pulse-subtle" />
              <span className="text-[10px] sm:text-[11px] uppercase tracking-widest text-noir-900 font-light">
                Autumn / Winter 2026 Atelier Collection
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl text-noir-950 font-light leading-[1.12] tracking-tight">
              Quiet Luxury. <br />
              <span className="italic font-normal gold-gradient-text">
                Modern Heirlooms.
              </span>
            </h1>

            <p className="text-xs sm:text-sm md:text-base text-stone-600 font-light max-w-xl mx-auto lg:mx-0 leading-relaxed">
              Architecturally sculpted in 2.5 microns thick 18k gold vermeil and recycled 925 sterling silver. Thoughtfully designed for everyday rituals without the 10x traditional retail markups.
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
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

            {/* Micro Trust Indicators */}
            <div className="grid grid-cols-3 gap-2 sm:gap-4 pt-6 border-t border-sand-200/80 text-center lg:text-left">
              <div>
                <p className="font-serif text-lg sm:text-xl text-noir-950 font-normal">
                  2.5 Micron
                </p>
                <p className="text-[10px] sm:text-[11px] text-stone-500 font-light">
                  18K Gold Vermeil
                </p>
              </div>
              <div>
                <p className="font-serif text-lg sm:text-xl text-noir-950 font-normal">
                  100% Recycled
                </p>
                <p className="text-[10px] sm:text-[11px] text-stone-500 font-light">
                  Eco 925 Sterling Silver
                </p>
              </div>
              <div>
                <p className="font-serif text-lg sm:text-xl text-noir-950 font-normal">
                  365 Days
                </p>
                <p className="text-[10px] sm:text-[11px] text-stone-500 font-light">
                  Tarnish Protection
                </p>
              </div>
            </div>
          </div>

          {/* Right: Architectural Imagery Grid */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              {/* Primary Main Feature Card */}
              <div className="relative aspect-[4/5] bg-sand-200 overflow-hidden shadow-2xl border border-sand-300">
                <img
                  src="https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=1000&auto=format&fit=crop"
                  alt="Aura Atelier Fine Jewellery"
                  className="w-full h-full object-cover object-center transform hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-noir-950/70 via-transparent to-transparent flex items-end p-6">
                  <div className="text-sand-50">
                    <span className="text-[9px] uppercase tracking-widest text-gold-300 font-medium">
                      Featured Piece
                    </span>
                    <h3 className="font-serif text-lg sm:text-xl font-normal text-white">
                      The Celestia Solitaire Pendant
                    </h3>
                    <p className="text-xs text-sand-300 font-light">
                      18K Gold Vermeil & Simulated Moissanite • ₹3,490
                    </p>
                  </div>
                </div>
              </div>

              {/* Floating Miniature Card */}
              <div className="hidden sm:block absolute -bottom-6 -left-8 bg-sand-50/95 backdrop-blur-md p-3.5 shadow-xl border border-sand-200 max-w-[210px] animate-slide-up">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-14 bg-sand-200 shrink-0 overflow-hidden">
                    <img
                      src="https://images.unsplash.com/photo-1605100804763-247f67b3557e?q=80&w=400&auto=format&fit=crop"
                      alt="L'Éternité Baguette Band"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <span className="text-[9px] text-gold-600 uppercase tracking-wider font-medium">
                      Instagram Must-Have
                    </span>
                    <p className="font-serif text-xs text-noir-950 font-normal">
                      Baguette Eternity Band
                    </p>
                    <p className="text-[11px] font-medium text-noir-900">
                      ₹3,890
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

