import React, { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();

const DEMO_USER = {
  id: "usr_kiara_01",
  name: "Kiara Sharma",
  email: "kiara.sharma@example.com",
  phone: "+91 98201 54321",
  instagram: "@kiara.atelier",
  tier: "Atelier Gold Patron",
  auraPoints: 480,
  addresses: [
    {
      id: "addr-1",
      tag: "Home",
      name: "Kiara Sharma",
      street: "Flat 804, The Grandeur, Altamount Road",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400026",
      isDefault: true,
    },
    {
      id: "addr-2",
      tag: "Studio / Work",
      name: "Kiara Sharma",
      street: "Studio 12, Design Quarters, Lower Parel",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400013",
      isDefault: false,
    },
  ],
  orders: [
    {
      id: "AUR-89214",
      date: "Oct 18, 2026",
      status: "Delivered",
      statusStep: 4, // 1: Placed, 2: Crafting, 3: Dispatched, 4: Delivered
      total: 6280,
      subtotal: 6280,
      shippingFee: 0,
      discount: 0,
      paymentMethod: "UPI (Google Pay)",
      trackingNumber: "BLUEDART-98214-IN",
      shippingAddress: "Flat 804, The Grandeur, Altamount Road, Mumbai 400026",
      items: [
        {
          id: "aura-solitaire-pendant",
          name: "The Celestia Solitaire Pendant",
          price: 3490,
          metal: "18K Gold Vermeil",
          size: "16-18 Inch Adjustable",
          quantity: 1,
          image: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=600&auto=format&fit=crop",
        },
        {
          id: "ridge-dome-hoops",
          name: "Aura Bold Dome Hoops",
          price: 2790,
          metal: "18K Gold Vermeil",
          size: "18mm Medium",
          quantity: 1,
          image: "https://images.unsplash.com/photo-1630019852942-f89202989a59?q=80&w=600&auto=format&fit=crop",
        },
      ],
    },
    {
      id: "AUR-94182",
      date: "Nov 08, 2026",
      status: "Out for Delivery",
      statusStep: 3,
      total: 3890,
      subtotal: 3890,
      shippingFee: 0,
      discount: 0,
      paymentMethod: "Credit Card (Visa ending in 4242)",
      trackingNumber: "EXPRESS-77123-IN",
      shippingAddress: "Flat 804, The Grandeur, Altamount Road, Mumbai 400026",
      items: [
        {
          id: "eternity-baguette-ring",
          name: "L'Éternité Baguette Band",
          price: 3890,
          metal: "18K Gold Vermeil",
          size: "US 7",
          quantity: 1,
          image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?q=80&w=600&auto=format&fit=crop",
        },
      ],
    },
  ],
};

export function AuthProvider({ children }) {
  // Load user from localStorage or use null
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem("aura_user");
      return saved ? JSON.parse(saved) : DEMO_USER; // Default to demo user so patron can immediately inspect account
    } catch {
      return DEMO_USER;
    }
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login"); // 'login' | 'signup'

  // Persist user changes
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("aura_user", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("aura_user");
    }
  }, [currentUser]);

  // Login
  const login = (email, password) => {
    // If logging in as demo
    if (email.toLowerCase().includes("kiara") || email.toLowerCase().includes("demo")) {
      setCurrentUser(DEMO_USER);
      setIsAuthModalOpen(false);
      return { success: true, user: DEMO_USER };
    }

    // Generic login
    const newUser = {
      id: `usr_${Date.now()}`,
      name: email.split("@")[0].replace(".", " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      email: email,
      phone: "+91 98765 00000",
      tier: "Atelier Silver Patron",
      auraPoints: 100,
      addresses: [],
      orders: [],
    };
    setCurrentUser(newUser);
    setIsAuthModalOpen(false);
    return { success: true, user: newUser };
  };

  // Demo Login helper
  const loginAsDemo = () => {
    setCurrentUser(DEMO_USER);
    setIsAuthModalOpen(false);
  };

  // Signup
  const signup = ({ name, email, phone }) => {
    const newUser = {
      id: `usr_${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      phone: phone ? phone.trim() : "+91 98000 00000",
      tier: "Atelier Silver Patron",
      auraPoints: 150, // Welcome bonus points
      addresses: [],
      orders: [],
    };
    setCurrentUser(newUser);
    setIsAuthModalOpen(false);
    return { success: true, user: newUser };
  };

  // Logout
  const logout = () => {
    setCurrentUser(null);
    setIsAccountModalOpen(false);
  };

  // Add new order into user's history
  const addOrder = (orderData) => {
    const newOrder = {
      id: orderData.id || `AUR-${Math.floor(100000 + Math.random() * 900000)}`,
      date: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      status: "Handcrafting in Atelier",
      statusStep: 2,
      total: orderData.total,
      subtotal: orderData.subtotal,
      shippingFee: orderData.shippingFee || 0,
      discount: orderData.discount || 0,
      paymentMethod: orderData.paymentMethod || "Instant UPI",
      paymentId: orderData.paymentId || `PAY-${Date.now().toString(36).toUpperCase()}`,
      trackingNumber: `EXP-${Math.floor(10000 + Math.random() * 90000)}-IN`,
      shippingAddress:
        typeof orderData.shippingAddress === "string"
          ? orderData.shippingAddress
          : `${orderData.shippingAddress?.street}, ${orderData.shippingAddress?.city} ${orderData.shippingAddress?.pincode}`,
      items: orderData.items || [],
    };

    if (currentUser) {
      setCurrentUser((prev) => ({
        ...prev,
        auraPoints: (prev.auraPoints || 0) + Math.round(orderData.total * 0.05), // 5% cashback in reward points
        orders: [newOrder, ...(prev.orders || [])],
      }));
    }

    return newOrder;
  };

  // Add shipping address
  const addAddress = (addr) => {
    if (!currentUser) return;
    const newAddr = {
      ...addr,
      id: `addr-${Date.now()}`,
      isDefault: currentUser.addresses.length === 0,
    };
    setCurrentUser((prev) => ({
      ...prev,
      addresses: [...prev.addresses, newAddr],
    }));
  };

  // Delete address
  const deleteAddress = (id) => {
    if (!currentUser) return;
    setCurrentUser((prev) => ({
      ...prev,
      addresses: prev.addresses.filter((a) => a.id !== id),
    }));
  };

  // Set default address
  const setDefaultAddress = (id) => {
    if (!currentUser) return;
    setCurrentUser((prev) => ({
      ...prev,
      addresses: prev.addresses.map((a) => ({
        ...a,
        isDefault: a.id === id,
      })),
    }));
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthModalOpen,
        setIsAuthModalOpen,
        isAccountModalOpen,
        setIsAccountModalOpen,
        authMode,
        setAuthMode,
        login,
        loginAsDemo,
        signup,
        logout,
        addOrder,
        addAddress,
        deleteAddress,
        setDefaultAddress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
