import React from "react";
import { ArrowRight } from "lucide-react";

export default function CategoryShowcase({ categories, onSelectCategory }) {
  // Exclude 'all' from visual feature grid
  const featureCategories = categories.filter((c) => c.id !== "all");

  return (
    <section className="py-14 sm:py-18 bg-sand-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-xl mx-auto mb-10">
          <span className="text-[10px] uppercase tracking-widest text-gold-600 font-medium block mb-1">
            Curated Categories
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl text-noir-950 font-light">
            Architectural Silhouettes
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-light mt-2">
            Each piece is designed to be worn effortlessly alone or layered in harmonious stacks.
          </p>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-5">
          {featureCategories.map((cat) => (
            <div
              key={cat.id}
              onClick={() => {
                onSelectCategory(cat.id);
                const el = document.getElementById("shop-collection");
                if (el) el.scrollIntoView({ behavior: "smooth" });
              }}
              className="group relative aspect-[3/4] overflow-hidden bg-sand-200 cursor-pointer shadow-sm"
            >
              <img
                src={cat.image}
                alt={cat.label}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src =
                    "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?q=80&w=600&auto=format&fit=crop";
                }}
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-noir-950/70 via-noir-950/20 to-transparent flex flex-col justify-end p-4 transition-opacity group-hover:from-noir-950/80">
                <span className="text-[9px] uppercase tracking-widest text-gold-300 font-light">
                  {cat.count} Designs
                </span>
                <h3 className="font-serif text-base sm:text-lg text-sand-50 font-normal leading-snug">
                  {cat.label}
                </h3>
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-sand-300 font-light mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span>Explore</span>
                  <ArrowRight className="w-2.5 h-2.5" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

