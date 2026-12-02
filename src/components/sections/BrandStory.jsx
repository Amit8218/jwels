import React from "react";

export default function BrandStory() {
  return (
    <section id="brand-philosophy" className="py-12 sm:py-16 bg-sand-100 border-y border-sand-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Imagery Showcase */}
        <div className="grid grid-cols-2 gap-4 sm:gap-8">
          <div className="aspect-[3/4] bg-sand-200 overflow-hidden shadow-sm">
            <img
              src="https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?q=80&w=600&auto=format&fit=crop"
              alt="Jewellery Craftsmanship"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="aspect-[3/4] bg-sand-200 overflow-hidden shadow-sm">
            <img
              src="https://images.unsplash.com/photo-1618522755367-bcbb050438b6?q=80&w=600&auto=format&fit=crop"
              alt="Hand Finishing Details"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

