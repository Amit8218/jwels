import React, { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { FAQS } from "../../data/products";

export default function CustomerReviews() {
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  const toggleFaq = (index) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  return (
    <section id="customer-reviews" className="py-12 sm:py-16 bg-sand-100/50 border-t border-sand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* FAQ Section */}
        <div id="faq-section" className="max-w-3xl mx-auto">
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

