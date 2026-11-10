import React, { useState } from "react";
import { Star, CheckCircle, ChevronDown, ChevronUp, MessageSquare } from "lucide-react";
import { REVIEWS, FAQS } from "../../data/products";

export default function CustomerReviews() {
  const [openFaqIndex, setOpenFaqIndex] = useState(null);

  const toggleFaq = (index) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  return (
    <section id="customer-reviews" className="py-16 sm:py-24 bg-sand-100/50 border-t border-sand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Testimonials Header */}
        <div className="text-center max-w-xl mx-auto mb-12">
          <div className="flex items-center justify-center gap-1 text-amber-500 mb-2">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-amber-500" />
            ))}
          </div>
          <span className="text-[10px] uppercase tracking-widest text-gold-600 font-medium block">
            Client Words & Proof
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl text-noir-950 font-light mt-1">
            Loved By 10,000+ Patrons
          </h2>
          <p className="text-xs sm:text-sm text-stone-500 font-light mt-1.5">
            4.9 / 5.0 Average rating across India and worldwide deliveries.
          </p>
        </div>

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
          {REVIEWS.map((review) => (
            <div
              key={review.id}
              className="bg-sand-50 p-6 border border-sand-200/90 shadow-sm flex flex-col justify-between"
            >
              <div>
                {/* Stars */}
                <div className="flex items-center gap-1 text-amber-500 mb-3">
                  {[...Array(review.rating)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                  ))}
                </div>

                {/* Title */}
                <h4 className="font-serif text-base text-noir-950 font-normal mb-2 leading-snug">
                  "{review.title}"
                </h4>

                {/* Comment */}
                <p className="text-xs text-stone-600 font-light leading-relaxed">
                  {review.comment}
                </p>
              </div>

              {/* Author & Piece */}
              <div className="pt-4 mt-4 border-t border-sand-200/60 flex items-center justify-between text-xs">
                <div>
                  <div className="flex items-center gap-1 font-medium text-noir-900">
                    <span>{review.author}</span>
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <span className="text-[10px] text-stone-400 font-light">
                    {review.city} • Verified Patron
                  </span>
                </div>
                <span className="text-[10px] text-gold-700 bg-gold-100/70 px-2 py-0.5 max-w-[120px] truncate">
                  {review.product}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* FAQ Section */}
        <div id="faq-section" className="max-w-3xl mx-auto pt-8 border-t border-sand-200">
          <div className="text-center mb-8">
            <span className="text-[10px] uppercase tracking-widest text-gold-600 font-medium block">
              Transparency
            </span>
            <h3 className="font-serif text-xl sm:text-2xl text-noir-950 font-normal">
              Frequently Asked Questions
            </h3>
          </div>

          <div className="divide-y divide-sand-200 bg-sand-50 border border-sand-200">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx} className="transition-colors">
                  <button
                    type="button"
                    onClick={() => toggleFaq(idx)}
                    className="w-full py-4 px-5 text-left flex items-center justify-between text-xs sm:text-sm font-normal text-noir-900 hover:text-gold-600 transition-colors"
                  >
                    <span className="font-serif text-sm sm:text-base pr-4">
                      {faq.q}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-stone-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-4 text-xs text-stone-600 font-light leading-relaxed animate-fade-in">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

