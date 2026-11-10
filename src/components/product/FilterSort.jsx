import React from "react";
import { SlidersHorizontal, ArrowUpDown, X } from "lucide-react";

export default function FilterSort({
  categories,
  activeCategory,
  onSelectCategory,
  selectedMetal,
  onSelectMetal,
  sortBy,
  onSelectSort,
  showInStockOnly,
  onToggleInStock,
  totalItems
}) {
  const metals = ["All Metals", "18K Gold Vermeil", "925 Sterling Silver", "Rose Gold"];

  const hasActiveFilters =
    activeCategory !== "all" ||
    selectedMetal !== "All Metals" ||
    showInStockOnly ||
    sortBy !== "featured";

  const resetFilters = () => {
    onSelectCategory("all");
    onSelectMetal("All Metals");
    if (showInStockOnly) onToggleInStock();
    onSelectSort("featured");
  };

  return (
    <div className="mb-8 space-y-4">
      {/* Category Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map((cat) => {
          const isSelected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`whitespace-nowrap px-4 py-2 text-xs uppercase tracking-widest font-light transition-all rounded-none border ${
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

      {/* Secondary Controls Bar: Metal, Sort, Stock Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-sand-200/60">
        {/* Metal Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] uppercase tracking-wider text-sand-400 font-light hidden sm:inline mr-1">
            Finish:
          </span>
          {metals.map((metal) => (
            <button
              key={metal}
              onClick={() => onSelectMetal(metal)}
              className={`text-[11px] px-2.5 py-1 border transition-all ${
                selectedMetal === metal
                  ? "border-gold-500 bg-gold-100/70 text-noir-900 font-medium"
                  : "border-transparent text-stone-600 hover:text-noir-900"
              }`}
            >
              {metal}
            </button>
          ))}
        </div>

        {/* Right side: In-stock checkbox & Sort Dropdown */}
        <div className="flex items-center gap-4 ml-auto">
          {/* In Stock toggle */}
          <label className="flex items-center gap-1.5 cursor-pointer text-xs text-stone-600 font-light select-none">
            <input
              type="checkbox"
              checked={showInStockOnly}
              onChange={onToggleInStock}
              className="accent-noir-950 w-3.5 h-3.5 rounded-none cursor-pointer"
            />
            <span className="text-[11px]">In Stock Only</span>
          </label>

          {/* Sort By Selector */}
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-stone-400" />
            <select
              value={sortBy}
              onChange={(e) => onSelectSort(e.target.value)}
              className="bg-transparent border border-sand-300 px-2 py-1 text-xs text-noir-900 font-light focus:outline-none focus:border-noir-900 rounded-none cursor-pointer"
            >
              <option value="featured">Featured Curations</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="flex items-center justify-between text-xs text-sand-400 font-light pt-1">
        <span>
          Displaying <strong className="font-medium text-noir-900">{totalItems}</strong> handcrafted pieces
        </span>

        {hasActiveFilters && (
          <button
            onClick={resetFilters}
            className="flex items-center gap-1 text-[11px] text-gold-600 hover:text-gold-700 underline"
          >
            <X className="w-3 h-3" />
            <span>Clear Filters</span>
          </button>
        )}
      </div>
    </div>
  );
}

