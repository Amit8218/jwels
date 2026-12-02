import React, { useState, useEffect, useRef } from "react";
import { Search, X, ArrowRight, ShoppingBag } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useProducts } from "../../context/ProductContext";

export default function SearchModal() {
  const { isSearchOpen, setIsSearchOpen, setQuickViewProduct, addToCart } = useCart();
  const { products } = useProducts();
  const [searchTerm, setSearchTerm] = useState("");
  const inputRef = useRef(null);

  const quickPills = ["Solitaire", "Hoops", "Baguette Band", "Herringbone", "Pearl", "Tennis Bracelet"];

  useEffect(() => {
    if (isSearchOpen && inputRef.current) {
      setTimeout(() => inputRef.current.focus(), 100);
    }
  }, [isSearchOpen]);

  if (!isSearchOpen) return null;

  const results = searchTerm.trim()
    ? products.filter((item) => {
        const query = searchTerm.toLowerCase();
        return (
          item.name.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query) ||
          item.description?.toLowerCase().includes(query) ||
          item.metals?.some((m) => m.toLowerCase().includes(query))
        );
      })
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 md:p-10 pt-16 sm:pt-20">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-noir-950/75 backdrop-blur-sm transition-opacity"
        onClick={() => setIsSearchOpen(false)}
      />

      {/* Search Container */}
      <div className="relative bg-sand-50 w-full max-w-2xl shadow-2xl z-10 border border-sand-200 overflow-hidden animate-slide-down">
        {/* Input Bar */}
        <div className="p-4 sm:p-5 border-b border-sand-200 flex items-center gap-3 bg-white">
          <Search className="w-5 h-5 text-stone-400 stroke-[1.5]" />
          <input
            ref={inputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search necklaces, rings, hoops, vermeil..."
            className="flex-1 bg-transparent text-sm sm:text-base text-noir-900 placeholder:text-stone-400 focus:outline-none font-light"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="text-stone-400 hover:text-stone-700 text-xs px-2"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="p-1.5 text-stone-500 hover:text-noir-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Suggestion Pills */}
        <div className="px-5 py-3 bg-sand-100/70 border-b border-sand-200/80 flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-[10px] uppercase tracking-wider text-stone-400 shrink-0 font-light">
            Popular:
          </span>
          {quickPills.map((pill) => (
            <button
              key={pill}
              type="button"
              onClick={() => setSearchTerm(pill)}
              className="bg-white hover:bg-noir-950 hover:text-sand-50 border border-sand-200 px-2.5 py-1 text-[11px] font-light text-stone-700 whitespace-nowrap transition-colors"
            >
              {pill}
            </button>
          ))}
        </div>

        {/* Results Body */}
        <div className="max-h-[60vh] overflow-y-auto p-5">
          {searchTerm.trim() === "" ? (
            <div className="py-8 text-center">
              <p className="font-serif text-base text-stone-400">
                Discover pieces by typing jewellery name, metal, or style.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="py-8 text-center text-xs text-stone-500 font-light">
              No pieces found matching "<strong>{searchTerm}</strong>".
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-[10px] uppercase tracking-widest text-stone-400 font-medium mb-2">
                Found {results.length} piece{results.length > 1 ? "s" : ""}
              </p>
              {results.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between gap-4 p-2.5 hover:bg-sand-100 transition-colors border border-transparent hover:border-sand-200 group cursor-pointer"
                  onClick={() => {
                    setIsSearchOpen(false);
                    setQuickViewProduct(product);
                  }}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-12 h-14 object-cover bg-sand-200"
                    />
                    <div>
                      <h5 className="font-serif text-sm text-noir-900 group-hover:text-gold-600 transition-colors">
                        {product.name}
                      </h5>
                      <p className="text-[11px] text-stone-500 font-light">
                        {product.metals[0]} • ₹{product.price.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product, product.metals[0], product.sizes ? product.sizes[0] : "One Size");
                        setIsSearchOpen(false);
                      }}
                      className="p-2 bg-sand-200 hover:bg-noir-950 hover:text-sand-50 transition-colors"
                      title="Add to Bag"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                    </button>
                    <ArrowRight className="w-4 h-4 text-stone-400 group-hover:translate-x-1 group-hover:text-gold-600 transition-all" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

