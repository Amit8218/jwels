import React, { createContext, useContext, useState, useEffect } from "react";
import confetti from "canvas-confetti";

const CartContext = createContext();

export const FREE_SHIPPING_THRESHOLD = 2499;

export function CartProvider({ children }) {
  // LocalStorage initialization
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem("aura_cart");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem("aura_wishlist");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // UI Modals & Drawers state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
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

  // Show Toast Helper
  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 3200);
  };

  // Add to Cart
  const addToCart = (product, metal, size, quantity = 1) => {
    const selectedMetal = metal || product.metals[0];
    const selectedSize = size || (product.sizes ? product.sizes[0] : "One Size");
    const cartItemId = `${product.id}-${selectedMetal}-${selectedSize}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.cartItemId === cartItemId);
      if (existing) {
        return prev.map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [
        ...prev,
        {
          cartItemId,
          id: product.id,
          name: product.name,
          price: product.price,
          originalPrice: product.originalPrice,
          image: product.images[0],
          metal: selectedMetal,
          size: selectedSize,
          quantity,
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
    if (newQty <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.cartItemId === cartItemId ? { ...item, quantity: newQty } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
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

  // Computations
  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const discountAmount = Math.round(subtotal * appliedDiscount);
  const isFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingFee = subtotal === 0 || isFreeShipping ? 0 : 199;
  const total = Math.max(0, subtotal - discountAmount + shippingFee);
  const amountNeededForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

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

