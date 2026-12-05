import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { PRODUCTS as DEFAULT_PRODUCTS } from "../data/products";
import { computeProductAvailability } from "../utils/productAvailability";
import { DEFAULT_STORE_SETTINGS, formatInlineBrandText } from "../utils/security";
import { apiGet, apiPost, apiPatch, apiDelete } from "../utils/api";
import { useAuth } from "./AuthContext";

export { computeProductAvailability };

const ProductContext = createContext();

const OWNER_MODE_KEY = "aura_store_owner_mode";

export function ProductProvider({ children }) {
  const {
    currentUser,
    isAdmin,
    authorizedAdmins,
    addAuthorizedAdmin,
    removeAuthorizedAdmin,
    setIsAuthModalOpen,
  } = useAuth();

  // Initialize with curated fallback, then hydrate live shared catalog from server SQLite
  const [products, setProducts] = useState(() =>
    DEFAULT_PRODUCTS.map((p, idx) => {
      const stock =
        p.stockQuantity !== undefined
          ? p.stockQuantity
          : p.inStock === false
          ? 0
          : idx % 3 === 0
          ? 3
          : idx % 2 === 0
          ? 8
          : 15;
      const mode = p.availabilityMode || "auto";
      return {
        ...p,
        stockQuantity: stock,
        availabilityMode: mode,
        inStock: computeProductAvailability({ ...p, stockQuantity: stock, availabilityMode: mode }),
      };
    })
  );

  const refreshProducts = useCallback(async () => {
    const res = await apiGet("/api/products");
    if (res?.success && Array.isArray(res.products)) {
      setProducts(res.products);
      return res.products;
    }
    return null;
  }, []);

  const SETTINGS_CACHE_KEY = "gwp_store_settings_v3";
  const [storeSettings, setStoreSettings] = useState(() => {
    try {
      const cached = localStorage.getItem(SETTINGS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed.brandName === "string" && parsed.brandName.trim()) {
          return {
            brandName: parsed.brandName,
            brandSubtitle: parsed.brandSubtitle ?? "",
            logoUrl: parsed.logoUrl ?? DEFAULT_STORE_SETTINGS.logoUrl,
            whatsappNumber: parsed.whatsappNumber || "",
            contactName: parsed.contactName || "",
          };
        }
      }
    } catch {
      // ignore storage errors
    }
    return { ...DEFAULT_STORE_SETTINGS };
  });

  const refreshSettings = useCallback(async () => {
    const res = await apiGet("/api/settings");
    if (res?.success && res.settings) {
      setStoreSettings(res.settings);
      try {
        localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(res.settings));
      } catch {
        // ignore
      }
      return res.settings;
    }
    return null;
  }, []);

  useEffect(() => {
    refreshProducts();
    refreshSettings();
  }, [refreshProducts, refreshSettings]);

  useEffect(() => {
    const cleanName = formatInlineBrandText(
      storeSettings.brandName,
      DEFAULT_STORE_SETTINGS.brandName
    );
    const cleanSub = formatInlineBrandText(storeSettings.brandSubtitle);
    const fullBrand = [cleanName, cleanSub].filter(Boolean).join(" ");
    if (typeof document !== "undefined" && fullBrand) {
      document.title = `${fullBrand} | Fine Minimalist Jewellery & Conscious Luxury`;
    }
  }, [storeSettings.brandName, storeSettings.brandSubtitle]);

  // Storefront Quick-Edit UI Mode (Strictly active only when server confirms isAdmin)
  const [isOwnerMode, setIsOwnerModeInternal] = useState(() => {
    try {
      const savedMode = localStorage.getItem(OWNER_MODE_KEY);
      return savedMode !== null ? JSON.parse(savedMode) : true;
    } catch {
      return true;
    }
  });

  const isOwnerModeEffective = Boolean(isAdmin && isOwnerMode);

  const setIsOwnerMode = (val) => {
    if (!isAdmin) {
      setIsAuthModalOpen(true);
      return;
    }
    setIsOwnerModeInternal(val);
    try {
      localStorage.setItem(OWNER_MODE_KEY, JSON.stringify(val));
    } catch {
      // ignore
    }
  };

  const [isStoreManagerOpen, setIsStoreManagerOpenState] = useState(false);
  const [editingProduct, setEditingProductState] = useState(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  const setIsStoreManagerOpen = (val) => {
    if (val && !isAdmin) {
      setIsAuthModalOpen(true);
      return;
    }
    setIsStoreManagerOpenState(val);
  };

  const setEditingProduct = (product) => {
    if (product && !isAdmin) {
      setIsAuthModalOpen(true);
      return;
    }
    setEditingProductState(product);
  };

  useEffect(() => {
    if (!isAdmin) {
      setIsStoreManagerOpenState(false);
      setEditingProductState(null);
      setIsCreatingNew(false);
    }
  }, [isAdmin]);

  const [adminSearch, setAdminSearch] = useState("");
  const [adminCategoryFilter, setAdminCategoryFilter] = useState("all");
  const [adminStatusFilter, setAdminStatusFilter] = useState("all");

  // -------------------------------------------------------------
  // SERVER-PERSISTED ADMIN MUTATIONS (Enforced server-side via HttpOnly Cookie)
  // -------------------------------------------------------------
  const addProduct = async (newProductData) => {
    if (!isAdmin) {
      setIsAuthModalOpen(true);
      return { success: false, error: "Unauthorized: Admin privileges required." };
    }
    const res = await apiPost("/api/products", newProductData);
    if (res?.success && res.product) {
      setProducts((prev) => [res.product, ...prev]);
      return { success: true, product: res.product };
    }
    return { success: false, error: res?.error || "Failed to add product." };
  };

  const updateProduct = async (id, updates) => {
    if (!isAdmin) {
      setIsAuthModalOpen(true);
      return { success: false, error: "Unauthorized: Admin privileges required." };
    }
    const res = await apiPatch(`/api/products/${encodeURIComponent(id)}`, updates);
    if (res?.success && res.product) {
      setProducts((prev) => prev.map((item) => (item.id === id ? res.product : item)));
      if (editingProduct && editingProduct.id === id) {
        setEditingProductState(res.product);
      }
      return { success: true, product: res.product };
    }
    return { success: false, error: res?.error || "Failed to update product." };
  };

  const deleteProduct = async (id) => {
    if (!isAdmin) {
      setIsAuthModalOpen(true);
      return { success: false, error: "Unauthorized: Admin privileges required." };
    }
    const res = await apiDelete(`/api/products/${encodeURIComponent(id)}`);
    if (res?.success) {
      setProducts((prev) => prev.filter((item) => item.id !== id));
      if (editingProduct && editingProduct.id === id) {
        setEditingProductState(null);
      }
      return { success: true };
    }
    return { success: false, error: res?.error || "Failed to delete product." };
  };

  const duplicateProduct = async (id) => {
    if (!isAdmin) {
      setIsAuthModalOpen(true);
      return { success: false, error: "Unauthorized: Admin privileges required." };
    }
    const res = await apiPost(`/api/products/${encodeURIComponent(id)}/duplicate`, {});
    if (res?.success && res.product) {
      setProducts((prev) => [res.product, ...prev]);
      return { success: true, product: res.product };
    }
    return { success: false, error: res?.error || "Failed to duplicate product." };
  };

  const adjustStock = async (id, delta) => {
    return updateProduct(id, { stockDelta: delta });
  };

  const setStockQuantity = async (id, newQty) => {
    return updateProduct(id, { stockQuantity: newQty });
  };

  const setAvailabilityMode = async (id, mode) => {
    return updateProduct(id, { availabilityMode: mode });
  };

  const toggleQuickAvailability = async (id) => {
    if (!isAdmin) {
      setIsAuthModalOpen(true);
      return { success: false, error: "Unauthorized: Admin privileges required." };
    }

    const product = products.find((p) => p.id === id);
    if (!product) return { success: false };

    let nextMode;
    if (product.availabilityMode === "force_sold_out") {
      nextMode = product.stockQuantity > 0 ? "auto" : "force_in_stock";
    } else if (product.inStock) {
      nextMode = "force_sold_out";
    } else {
      nextMode = "force_in_stock";
    }

    return setAvailabilityMode(id, nextMode);
  };

  const resetCatalogToDefaults = async () => {
    if (!isAdmin) {
      setIsAuthModalOpen(true);
      return { success: false, error: "Unauthorized: Admin privileges required." };
    }
    const res = await apiPost("/api/products/reset", {});
    if (res?.success && Array.isArray(res.products)) {
      setProducts(res.products);
      return { success: true, catalog: res.products };
    }
    return { success: false, error: res?.error || "Failed to reset catalog." };
  };

  const updateStoreSettings = async (updates) => {
    if (!isAdmin) {
      setIsAuthModalOpen(true);
      return { success: false, error: "Unauthorized: Admin privileges required." };
    }
    const res = await apiPatch("/api/admin/settings", updates);
    if (res?.success && res.settings) {
      setStoreSettings(res.settings);
      try {
        localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(res.settings));
      } catch {
        // ignore
      }
      return { success: true, settings: res.settings };
    }
    return { success: false, error: res?.error || "Failed to update store settings." };
  };

  const stats = useMemo(() => {
    const total = products.length;
    let inStockCount = 0;
    let soldOutCount = 0;
    let lowStockCount = 0;
    let forcedCount = 0;
    let totalStockUnits = 0;
    let catalogValue = 0;

    for (const p of products) {
      if (p.inStock) inStockCount++;
      else soldOutCount++;

      const qty = Number(p.stockQuantity) || 0;
      totalStockUnits += qty;
      catalogValue += (Number(p.price) || 0) * qty;

      if (qty > 0 && qty <= 3) lowStockCount++;
      if (p.availabilityMode && p.availabilityMode !== "auto") forcedCount++;
    }

    return {
      total,
      inStockCount,
      soldOutCount,
      lowStockCount,
      forcedCount,
      totalStockUnits,
      catalogValue,
    };
  }, [products]);

  const adminFilteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (adminSearch.trim()) {
        const query = adminSearch.toLowerCase();
        const matchesName = p.name?.toLowerCase().includes(query);
        const matchesCat = p.category?.toLowerCase().includes(query);
        const matchesMetal = p.metals?.some((m) => m.toLowerCase().includes(query));
        const matchesBadge = p.badge?.toLowerCase().includes(query);
        const matchesId = p.id?.toLowerCase().includes(query);
        if (!matchesName && !matchesCat && !matchesMetal && !matchesBadge && !matchesId) {
          return false;
        }
      }
      if (adminCategoryFilter !== "all" && p.category !== adminCategoryFilter) {
        return false;
      }
      if (adminStatusFilter === "in_stock" && !p.inStock) return false;
      if (adminStatusFilter === "sold_out" && p.inStock) return false;
      if (adminStatusFilter === "low_stock") {
        const qty = Number(p.stockQuantity) || 0;
        if (qty <= 0 || qty > 3) return false;
      }
      if (adminStatusFilter === "forced") {
        if (!p.availabilityMode || p.availabilityMode === "auto") return false;
      }
      return true;
    });
  }, [products, adminSearch, adminCategoryFilter, adminStatusFilter]);

  const value = {
    products,
    setProducts,
    refreshProducts,
    storeSettings,
    refreshSettings,
    updateStoreSettings,
    addProduct,
    updateProduct,
    deleteProduct,
    duplicateProduct,
    adjustStock,
    setStockQuantity,
    setAvailabilityMode,
    toggleQuickAvailability,
    resetCatalogToDefaults,
    stats,

    adminUser: currentUser,
    isAdminLoggedIn: isAdmin,
    authorizedAdmins,
    addAuthorizedAdmin,
    removeAuthorizedAdmin,

    isStoreManagerOpen,
    setIsStoreManagerOpen,
    editingProduct,
    setEditingProduct,
    isCreatingNew,
    setIsCreatingNew,
    isOwnerMode: isOwnerModeEffective,
    setIsOwnerMode,

    adminSearch,
    setAdminSearch,
    adminCategoryFilter,
    setAdminCategoryFilter,
    adminStatusFilter,
    setAdminStatusFilter,
    adminFilteredProducts,
  };

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
}

export function useProducts() {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error("useProducts must be used within a ProductProvider");
  }
  return context;
}
