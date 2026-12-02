import React, { createContext, useContext, useState, useEffect } from "react";
import confetti from "canvas-confetti";
import {
  sanitizeText,
  sanitizePrice,
  sanitizeCartQuantity,
  isValidImageUrl,
} from "../utils/security";

const CartContext = createContext();

export const FREE_SHIPPING_THRESHOLD = 2499;

const FALLBACK_IMG =
  "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=600&auto=format&fit=crop";

function sanitizeStoredCartItems(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item) => item && typeof item === "object" && item.id)
    .map((item) => ({
      ...item,
      id: sanitizeText(String(item.id), 80),
      cartItemId: sanitizeText(String(item.cartItemId || item.id), 120),
      requestItemId: sanitizeText(String(item.requestItemId || item.id), 120),
      name: sanitizeText(String(item.name || "Atelier Piece"), 160),
      price: sanitizePrice(item.price),
      halfPrice: item.halfPrice !== undefined ? sanitizePrice(item.halfPrice) : Math.round(sanitizePrice(item.price) / 2),
      originalPrice: sanitizePrice(item.originalPrice || item.price),
      image: isValidImageUrl(item.image) ? item.image : FALLBACK_IMG,
      metal: sanitizeText(String(item.metal || "18K Gold Vermeil"), 80),
      size: sanitizeText(String(item.size || "One Size"), 60),
      quantity: sanitizeCartQuantity(item.quantity),
    }));
}

export function CartProvider({ children }) {
  // LocalStorage initialization for Cart & Wishlist (with strict sanitization)
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem("aura_cart");
      return saved ? sanitizeStoredCartItems(JSON.parse(saved)) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem("aura_wishlist");
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed)
        ? parsed.filter((item) => item && typeof item === "object" && item.id)
        : [];
    } catch {
      return [];
    }
  });

  // Dedicated Request Cart for Out-of-Stock / Bespoke Made-to-Order Pieces
  const [requestCart, setRequestCart] = useState(() => {
    try {
      const saved = localStorage.getItem("aura_request_cart");
      return saved ? sanitizeStoredCartItems(JSON.parse(saved)) : [];
    } catch {
      return [];
    }
  });

  // UI Modals & Drawers state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isRequestCartOpen, setIsRequestCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isRequestCheckoutOpen, setIsRequestCheckoutOpen] = useState(false);
  const [isRingGuideOpen, setIsRingGuideOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Discount code state
  const [promoCode, setPromoCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState(0); // 0.10 for 10%
  const [discountError, setDiscountError] = useState("");
  const [discountSuccess, setDiscountSuccess] = useState("");

  // Notification Toast
  const [toast, setToast] = useState(null);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem("aura_cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem("aura_wishlist", JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    localStorage.setItem("aura_request_cart", JSON.stringify(requestCart));
  }, [requestCart]);

  // Show Toast Helper
  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  // Add to Cart (Ready Stock)
  const addToCart = (product, metal, size, quantity = 1) => {
    const safeQty = sanitizeCartQuantity(quantity);
    const safePrice = sanitizePrice(product.price);
    const selectedMetal = sanitizeText(metal || product.metals?.[0] || "18K Gold Vermeil", 80);
    const selectedSize = sanitizeText(size || (product.sizes ? product.sizes[0] : "One Size"), 60);
    const cartItemId = `${product.id}-${selectedMetal}-${selectedSize}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.cartItemId === cartItemId);
      if (existing) {
        return prev.map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: sanitizeCartQuantity(item.quantity + safeQty) }
            : item
        );
      }
      return [
        ...prev,
        {
          cartItemId,
          id: product.id,
          name: sanitizeText(product.name, 160),
          price: safePrice,
          originalPrice: sanitizePrice(product.originalPrice || safePrice),
          image: isValidImageUrl(product.images?.[0]) ? product.images[0] : FALLBACK_IMG,
          metal: selectedMetal,
          size: selectedSize,
          quantity: safeQty,
        },
      ];
    });

    showToast(`Added "${product.name}" to your bag.`);
    setIsCartOpen(true);
  };

  // Remove from cart
  const removeFromCart = (cartItemId) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  // Update quantity
  const updateQuantity = (cartItemId, newQty) => {
    if (Number(newQty) <= 0 || isNaN(Number(newQty))) {
      removeFromCart(cartItemId);
      return;
    }
    const safeQty = sanitizeCartQuantity(newQty);
    setCart((prev) =>
      prev.map((item) =>
        item.cartItemId === cartItemId ? { ...item, quantity: safeQty } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    setAppliedDiscount(0);
    setPromoCode("");
    setDiscountSuccess("");
    setDiscountError("");
  };

  // ----------------------------------------------------------------------
  // Request Cart Operations (Out-of-Stock / Made-to-Order 50% Deposit)
  // ----------------------------------------------------------------------
  const addToRequestCart = (product, metal, size, quantity = 1) => {
    const safeQty = sanitizeCartQuantity(quantity);
    const safePrice = sanitizePrice(product.price);
    const selectedMetal = sanitizeText(metal || product.metals?.[0] || "18K Gold Vermeil", 80);
    const selectedSize = sanitizeText(size || (product.sizes ? product.sizes[0] : "One Size"), 60);
    const requestItemId = `req-${product.id}-${selectedMetal}-${selectedSize}`;
    const halfPrice = Math.round(safePrice / 2);

    setRequestCart((prev) => {
      const existing = prev.find((item) => item.requestItemId === requestItemId);
      if (existing) {
        return prev.map((item) =>
          item.requestItemId === requestItemId
            ? { ...item, quantity: sanitizeCartQuantity(item.quantity + safeQty) }
            : item
        );
      }
      return [
        ...prev,
        {
          requestItemId,
          id: product.id,
          name: sanitizeText(product.name, 160),
          price: safePrice,
          halfPrice,
          image: isValidImageUrl(product.images?.[0]) ? product.images[0] : FALLBACK_IMG,
          metal: selectedMetal,
          size: selectedSize,
          quantity: safeQty,
        },
      ];
    });

    showToast(`Added "${product.name}" to Request Bag. Lock custom casting with 50% deposit.`);
    setIsRequestCartOpen(true);
  };

  const removeFromRequestCart = (requestItemId) => {
    setRequestCart((prev) => prev.filter((item) => item.requestItemId !== requestItemId));
  };

  const updateRequestQuantity = (requestItemId, newQty) => {
    if (Number(newQty) <= 0 || isNaN(Number(newQty))) {
      removeFromRequestCart(requestItemId);
      return;
    }
    const safeQty = sanitizeCartQuantity(newQty);
    setRequestCart((prev) =>
      prev.map((item) =>
        item.requestItemId === requestItemId ? { ...item, quantity: safeQty } : item
      )
    );
  };

  const clearRequestCart = () => {
    setRequestCart([]);
  };

  // Wishlist toggle
  const toggleWishlist = (product) => {
    const exists = wishlist.some((item) => item.id === product.id);
    if (exists) {
      setWishlist((prev) => prev.filter((item) => item.id !== product.id));
      showToast(`Removed from Wishlist`);
    } else {
      setWishlist((prev) => [...prev, product]);
      showToast(`Saved to your Wishlist`);
    }
  };

  const isInWishlist = (productId) => {
    return wishlist.some((item) => item.id === productId);
  };

  // Apply Promo
  const applyPromoCode = (code) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;

    if (clean === "WELCOME10" || clean === "INSTA10" || clean === "AURA10") {
      setPromoCode(clean);
      setAppliedDiscount(0.1);
      setDiscountSuccess("10% Privilege Discount Applied!");
      setDiscountError("");
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 },
          colors: ["#D4AF37", "#ECE5DA", "#111111"],
        });
      } catch (e) {
        // Safe fallback
      }
    } else if (clean === "VIP20") {
      setPromoCode(clean);
      setAppliedDiscount(0.2);
      setDiscountSuccess("20% Exclusive Atelier Discount Applied!");
      setDiscountError("");
    } else {
      setDiscountError("Invalid or expired promotional code.");
      setDiscountSuccess("");
    }
  };

  const removePromoCode = () => {
    setAppliedDiscount(0);
    setPromoCode("");
    setDiscountSuccess("");
    setDiscountError("");
  };

  // Ready Cart Computations
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const discountAmount = Math.round(subtotal * appliedDiscount);
  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingFee = subtotal === 0 || isFreeShipping ? 0 : 199;
  const total = Math.max(0, subtotal - discountAmount + shippingFee);
  const amountNeededForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  // Request Cart Computations (50% Deposit & Balance calculation)
  const requestCount = requestCart.reduce((acc, item) => acc + item.quantity, 0);
  const requestTotalFull = requestCart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const requestDepositAmount = requestCart.reduce(
    (acc, item) => acc + item.halfPrice * item.quantity,
    0
  );
  const requestRemainingBalance = requestTotalFull - requestDepositAmount;

  return (
    <CartContext.Provider
      value={{
        cart,
        cartCount,
        subtotal,
        discountAmount,
        appliedDiscount,
        shippingFee,
        total,
        isFreeShipping,
        amountNeededForFreeShipping,
        freeShippingProgress,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        isCartOpen,
        setIsCartOpen,
        // Request Cart states & methods
        requestCart,
        requestCount,
        requestTotalFull,
        requestDepositAmount,
        requestRemainingBalance,
        addToRequestCart,
        removeFromRequestCart,
        updateRequestQuantity,
        clearRequestCart,
        isRequestCartOpen,
        setIsRequestCartOpen,
        isRequestCheckoutOpen,
        setIsRequestCheckoutOpen,
        // Wishlist & Modals
        isWishlistOpen,
        setIsWishlistOpen,
        wishlist,
        toggleWishlist,
        isInWishlist,
        isCheckoutOpen,
        setIsCheckoutOpen,
        isRingGuideOpen,
        setIsRingGuideOpen,
        isSearchOpen,
        setIsSearchOpen,
        quickViewProduct,
        setQuickViewProduct,
        promoCode,
        setPromoCode,
        applyPromoCode,
        removePromoCode,
        discountError,
        discountSuccess,
        toast,
        showToast,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
