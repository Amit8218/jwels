import React from "react";
import { ArrowUpDown, X } from "lucide-react";

export default function FilterSort({
  categories,
  activeCategory,
  onSelectCategory,
  sortBy,
  onSelectSort,
  showInStockOnly,
  onToggleInStock,
  totalItems
}) {
  const hasActiveFilters =
    activeCategory !== "all" ||
    showInStockOnly ||
    sortBy !== "featured";

  const resetFilters = () => {
    onSelectCategory("all");
    if (showInStockOnly) onToggleInStock();
    onSelectSort("featured");
  };

  return (
    <div className="mb-4 sm:mb-6 space-y-2.5">
      {/* Category Pills Bar */}
      <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 scrollbar-none">
        {categories.map((cat) => {
          const isSelected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`whitespace-nowrap px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs uppercase tracking-widest font-light transition-all rounded-none border ${
                isSelected
                  ? "bg-noir-950 text-sand-50 border-noir-950 font-normal shadow-sm"
                  : "bg-sand-100/60 text-noir-800 border-sand-200/80 hover:border-noir-900"
              }`}
            >
              {cat.label} {cat.count ? `(${cat.count})` : ""}
            </button>
          );
        })}
      </div>

      {/* Compact Single-Row Controls & Count Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-sand-200/60 text-xs">
        <div className="flex items-center gap-2.5 text-sand-400 font-light">
          <span>
            <strong className="font-medium text-noir-900">{totalItems}</strong> pieces
          </span>
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="flex items-center gap-1 text-[11px] text-gold-600 hover:text-gold-700 underline"
            >
              <X className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 ml-auto">
          <label className="flex items-center gap-1.5 cursor-pointer text-xs text-stone-600 font-light select-none">
            <input
              type="checkbox"
              checked={showInStockOnly}
              onChange={onToggleInStock}
              className="accent-noir-950 w-3.5 h-3.5 rounded-none cursor-pointer"
            />
            <span className="text-[11px]">In Stock Only</span>
          </label>

          <div className="flex items-center gap-1">
            <ArrowUpDown className="w-3.5 h-3.5 text-stone-400" />
            <select
              value={sortBy}
              onChange={(e) => onSelectSort(e.target.value)}
              className="bg-transparent border border-sand-300 px-2 py-1 text-xs text-noir-900 font-light focus:outline-none focus:border-noir-900 rounded-none cursor-pointer"
            >
              <option value="featured">Popular</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

