// Pure helper to determine if a piece is in stock based on inventory and force overrides
export function computeProductAvailability(product) {
  if (!product) return false;
  if (product.availabilityMode === "force_sold_out") {
    return false;
  }
  if (product.availabilityMode === "force_in_stock") {
    return true;
  }
  // Auto mode: in stock only if stockQuantity > 0
  const qty = Number(product.stockQuantity);
  if (!isNaN(qty)) {
    return qty > 0;
  }
  return product.inStock !== false;
}
