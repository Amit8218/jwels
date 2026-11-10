import React from "react";
import { Sparkles, Shield, HeartHandshake, Gem } from "lucide-react";

export default function BrandStory() {
  return (
    <section id="brand-philosophy" className="py-16 sm:py-24 bg-sand-100 border-y border-sand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left: Imagery Grid */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="aspect-[3/4] bg-sand-200 overflow-hidden">
              <img
                src="https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?q=80&w=600&auto=format&fit=crop"
                alt="Jewellery Craftsmanship"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[3/4] bg-sand-200 overflow-hidden translate-y-6">
              <img
                src="https://images.unsplash.com/photo-1611591475152-4c09113eab81?q=80&w=600&auto=format&fit=crop"
                alt="Hand Finishing Details"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Right: Editorial Narrative */}
          <div className="lg:col-span-7 space-y-6 lg:pl-6">
            <span className="text-[10px] uppercase tracking-widest text-gold-600 font-medium block">
              The Atelier Philosophy
            </span>
            <h2 className="font-serif text-2xl sm:text-4xl text-noir-950 font-light leading-tight">
              Democratizing Fine Jewellery, <br />
              <span className="italic font-normal">Without the Heritage Markup.</span>
            </h2>

            <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed">
              Traditional fine jewellery houses mark up their pieces by up to 1000% to fund opulent flagship stores, celebrity billboards, and middleman distributors. At AURA Atelier, we reject this archaic structure.
            </p>

            <p className="text-xs sm:text-sm text-stone-600 font-light leading-relaxed">
              We partner directly with certified master artisans in Jaipur and Milan, utilizing exclusively recycled 925 sterling silver layered with an authentic 2.5-micron blanket of pure 18k solid gold. The outcome? Heavyweight heirloom durability you can wear from your morning espresso to midnight galas.
            </p>

            {/* Feature Bullets */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
              <div className="flex items-start gap-3 p-3.5 bg-sand-50 border border-sand-200">
                <Gem className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-medium text-noir-950 uppercase tracking-wider">
                    Conflict-Free Stones
                  </h4>
                  <p className="text-[11px] text-stone-500 font-light mt-0.5">
                    Lab-perfected simulated diamonds and ethically farmed freshwater pearls.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 bg-sand-50 border border-sand-200">
                <Shield className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-medium text-noir-950 uppercase tracking-wider">
                    Anti-Tarnish Shield
                  </h4>
                  <p className="text-[11px] text-stone-500 font-light mt-0.5">
                    Proprietary organic nano-coating ensuring water & sweat resilience.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

