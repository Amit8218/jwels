import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  Plus,
  Search,
  Filter,
  Layers,
  Sparkles,
  Edit3,
  Copy,
  Trash2,
  Eye,
  Minus,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Sliders,
  DollarSign,
  Package,
  TrendingUp,
  Tag,
  ArrowUpDown,
  ExternalLink,
  Lock,
  LogOut,
  ShieldCheck,
  Users,
  UserPlus,
  Mail,
  Shield,
  LayoutDashboard,
  Receipt,
  Download,
  Star,
  Palette
} from "lucide-react";
import { useProducts } from "../../context/ProductContext";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { apiGet, apiPatch, apiDelete } from "../../utils/api";
import { downloadCsv } from "../../utils/exportCsv";
import { formatInlineBrandText } from "../../utils/security";
import {
  DashboardOverviewPanel,
  OrdersManagementPanel,
  BespokeRequestsPanel,
  UsersDatabasePanel,
  SubscribersPanel,
  ReviewsManagementPanel,
  BrandSettingsPanel,
} from "./AdminDatabasePanels";

const CATEGORIES = [
  { id: "all", label: "All Categories" },
  { id: "necklaces", label: "Necklaces" },
  { id: "rings", label: "Rings" },
  { id: "earrings", label: "Earrings" },
  { id: "bracelets", label: "Bracelets" },
  { id: "unisex", label: "Unisex & Men" },
];

// Buffered stock input commits on blur/Enter to avoid racing PATCH calls while typing
function StockNumberInput({ value, onCommit }) {
  const [draft, setDraft] = useState(String(value ?? 0));

  useEffect(() => {
    setDraft(String(value ?? 0));
  }, [value]);

  const commit = () => {
    const parsed = parseInt(draft, 10);
    const clean = Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
    setDraft(String(clean));
    if (clean !== value) {
      onCommit(clean);
    }
  };

  return (
    <input
      type="number"
      min="0"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.currentTarget.blur();
        }
      }}
      className="w-12 text-center text-xs font-semibold text-noir-950 bg-white py-1 focus:outline-none"
      title="Direct stock count input (press Enter or leave field to save)"
    />
  );
}

export default function StoreManagerModal() {
  const {
    products,
    stats,
    isStoreManagerOpen,
    setIsStoreManagerOpen,
    setEditingProduct,
    setIsCreatingNew,
    isOwnerMode,
    setIsOwnerMode,
    adminSearch,
    setAdminSearch,
    adminCategoryFilter,
    setAdminCategoryFilter,
    adminStatusFilter,
    setAdminStatusFilter,
    adminFilteredProducts,
    adjustStock,
    setStockQuantity,
    setAvailabilityMode,
    toggleQuickAvailability,
    duplicateProduct,
    deleteProduct,
    updateProduct,
    resetCatalogToDefaults,
    refreshProducts,
    storeSettings,
    updateStoreSettings,
    isAdminLoggedIn,
    adminUser,
  } = useProducts();

  const {
    currentUser,
    authorizedAdmins,
    authorizedStaff,
    addAuthorizedAdmin,
    removeAuthorizedAdmin,
    logout,
  } = useAuth();

  const { setQuickViewProduct, showToast } = useCart();

  const [activeView, setActiveView] = useState("overview"); // 'overview' | 'inventory' | 'orders' | 'requests' | 'users' | 'subscribers' | 'reviews' | 'staff'
  const [dashboardData, setDashboardData] = useState({
    metrics: {},
    users: [],
    orders: [],
    customRequests: [],
    subscribers: [],
    reviews: [],
  });
  const [isDashboardLoading, setIsDashboardLoading] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPasscode, setNewAdminPasscode] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [inlinePriceEditId, setInlinePriceEditId] = useState(null);
  const [inlinePriceVal, setInlinePriceVal] = useState("");

  const loadDashboard = useCallback(async () => {
    if (!isAdminLoggedIn) return;
    setIsDashboardLoading(true);
    try {
      const res = await apiGet("/api/admin/dashboard");
      if (res && res.success) {
        setDashboardData({
          metrics: res.metrics || {},
          users: res.users || [],
          orders: res.orders || [],
          customRequests: res.customRequests || [],
          subscribers: res.subscribers || [],
          reviews: res.reviews || [],
        });
      }
    } finally {
      setIsDashboardLoading(false);
    }
  }, [isAdminLoggedIn]);

  useEffect(() => {
    if (
      isStoreManagerOpen &&
      isAdminLoggedIn &&
      activeView !== "inventory" &&
      activeView !== "staff" &&
      activeView !== "branding"
    ) {
      loadDashboard();
    }
  }, [isStoreManagerOpen, isAdminLoggedIn, activeView, loadDashboard]);

  // STRICT ACCESS CONTROL: If not open or not authenticated as Admin, completely hide
  if (!isStoreManagerOpen || !isAdminLoggedIn) return null;

  const handleAddAdminSubmit = async (e) => {
    e.preventDefault();
    if (!newAdminEmail.trim()) return;
    const res = await addAuthorizedAdmin(newAdminEmail.trim(), newAdminPasscode);
    if (res.success) {
      showToast(`Authorized "${newAdminEmail.trim()}" for Store Manager access.`);
      setNewAdminEmail("");
      setNewAdminPasscode("");
    } else {
      showToast(res.error || "Could not authorize admin.", "error");
    }
  };

  const handleRevokeAdmin = async (email) => {
    const res = await removeAuthorizedAdmin(email);
    if (res.success) {
      showToast(`Revoked store access for "${email}".`);
    } else {
      showToast(res.error || "Could not revoke admin.", "error");
    }
  };

  const handleAdminLogout = async () => {
    setIsStoreManagerOpen(false);
    await logout();
    showToast("Signed out of Atelier Store Manager.");
  };

  const handleOpenAdd = () => {
    setIsCreatingNew(true);
    setEditingProduct(null);
  };

  const handleOpenEdit = (product) => {
    setIsCreatingNew(false);
    setEditingProduct(product);
  };

  const handleDuplicate = async (id, name) => {
    const res = await duplicateProduct(id);
    if (res?.success) {
      showToast(`Duplicated "${name}". New draft created.`);
    } else {
      showToast(res?.error || "Failed to duplicate piece.", "error");
    }
  };

  const handleDelete = async (id, name) => {
    const res = await deleteProduct(id);
    setConfirmDeleteId(null);
    if (res?.success) {
      showToast(`Removed "${name}" from store.`);
    } else {
      showToast(res?.error || "Failed to delete piece.", "error");
    }
  };

  const handleResetCatalog = async () => {
    const res = await resetCatalogToDefaults();
    setShowResetConfirm(false);
    if (res?.success) {
      showToast("Restored original curated atelier catalogue.");
    } else {
      showToast(res?.error || "Failed to reset catalog.", "error");
    }
  };

  const handleSaveInlinePrice = async (id) => {
    const newPrice = Number(inlinePriceVal);
    if (!isNaN(newPrice) && newPrice >= 0) {
      const res = await updateProduct(id, { price: Math.round(newPrice) });
      if (res && res.success) {
        showToast(`Updated price to ₹${Math.round(newPrice).toLocaleString("en-IN")}`);
      } else {
        showToast(res?.error || "Failed to update price.", "error");
      }
    }
    setInlinePriceEditId(null);
  };

  const handleUpdateOrderStatus = async (orderId, status, statusStep, trackingNumber) => {
    const res = await apiPatch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
      status,
      statusStep,
      trackingNumber,
    });
    if (res.success) {
      showToast(`Order ${orderId} updated (${status}).`);
      await loadDashboard();
    } else {
      showToast(res.error || "Failed to update order status.", "error");
    }
  };

  const handleUpdateRequestStatus = async (reqId, status, statusStep) => {
    const res = await apiPatch(
      `/api/admin/requests/${encodeURIComponent(reqId)}/status`,
      { status, statusStep }
    );
    if (res.success) {
      showToast(`Bespoke deposit ${reqId} updated (${status}).`);
      await loadDashboard();
    } else {
      showToast(res.error || "Failed to update bespoke request.", "error");
    }
  };

  const handleUpdateUser = async (userId, updates) => {
    const res = await apiPatch(
      `/api/admin/users/${encodeURIComponent(userId)}`,
      updates
    );
    if (res.success) {
      showToast("Patron database record updated.");
      await loadDashboard();
    } else {
      showToast(res.error || "Failed to update patron record.", "error");
    }
  };

  const handleDeleteSubscriber = async (email) => {
    const res = await apiDelete(
      `/api/admin/newsletter/${encodeURIComponent(email)}`
    );
    if (res.success) {
      showToast(`Removed ${email} from newsletter list.`);
      await loadDashboard();
    } else {
      showToast(res.error || "Failed to remove subscriber.", "error");
    }
  };

  const handleDeleteReview = async (reviewId) => {
    const res = await apiDelete(
      `/api/admin/reviews/${encodeURIComponent(reviewId)}`
    );
    if (res.success) {
      showToast("Review removed from database and product page.");
      await Promise.all([loadDashboard(), refreshProducts()]);
    } else {
      showToast(res.error || "Failed to remove review.", "error");
    }
  };

  const handleSaveBrandSettings = async (updates) => {
    const res = await updateStoreSettings(updates);
    if (res?.success) {
      showToast("Store brand name & logo updated live!");
    } else {
      showToast(res?.error || "Failed to update brand settings.", "error");
    }
  };

  const handleQuickRestock = async (productId, delta) => {
    const res = await adjustStock(productId, delta);
    if (res && res.success === false) {
      showToast(res.error || "Failed to add stock.", "error");
      return;
    }
    showToast(`Added +${delta} unit${delta === 1 ? "" : "s"} to inventory.`);
    await loadDashboard();
  };

  const handleExportInventoryCsv = () => {
    const headers = [
      "Product ID",
      "Name",
      "Category",
      "Collection",
      "Price (INR)",
      "Stock Quantity",
      "In Stock",
      "Availability Mode",
      "Metal",
      "Sold Count",
    ];
    const rows = adminFilteredProducts.map((p) => [
      p.id,
      p.name,
      p.category,
      p.collection,
      p.price,
      p.stockQuantity,
      p.inStock ? "Yes" : "No",
      p.availabilityMode || "auto",
      p.metal || "",
      p.soldCount || 0,
    ]);
    downloadCsv("aura-inventory-database.csv", headers, rows);
    showToast(`Exported ${adminFilteredProducts.length} product record(s) to CSV.`);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-1.5 sm:p-4 md:p-6 bg-noir-950/80 backdrop-blur-md">
      <div className="relative bg-sand-50 w-full max-w-7xl shadow-2xl border border-sand-300 overflow-hidden my-auto h-[94dvh] sm:h-auto max-h-[94dvh] sm:max-h-[92vh] flex flex-col animate-scale-up">
        {/* Top Header */}
        <div className="shrink-0 px-3.5 sm:px-7 py-3 sm:py-4 bg-sand-100/90 border-b border-sand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3">
            {storeSettings?.logoUrl ? (
              <img
                src={storeSettings.logoUrl}
                alt={formatInlineBrandText(storeSettings?.brandName, "Store Logo")}
                className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl object-contain bg-white shadow-sm ring-1 ring-noir-950/15 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-noir-950 text-gold-400 flex items-center justify-center font-serif text-base sm:text-lg font-bold shadow-sm border border-gold-400/30 shrink-0">
                ✦
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-serif text-lg sm:text-2xl text-noir-950 font-light truncate">
                  {formatInlineBrandText(storeSettings?.brandName, "Store")} Admin Dashboard
                </h2>
                <span className="bg-emerald-500/15 text-emerald-800 text-[10px] uppercase tracking-wider px-2 py-0.5 font-medium border border-emerald-400/40 flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  <span>{adminUser?.name || "Admin"}</span>
                </span>
              </div>
              <p className="hidden sm:block text-xs text-stone-500 font-light mt-0.5">
                Direct SQLite control for users, stock inventory, orders, bespoke deposits, subscriptions &amp; staff
              </p>
            </div>
          </div>

          {/* Top Actions: Sync, Quick Edit, Add Piece, Logout & Close */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={loadDashboard}
              disabled={isDashboardLoading}
              className="px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs uppercase tracking-wider bg-white text-noir-900 border border-sand-200 hover:bg-sand-100 flex items-center gap-1.5 transition-colors disabled:opacity-50"
              title="Refresh live SQLite records"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-gold-600 ${isDashboardLoading ? "animate-spin" : ""}`} />
              <span className="hidden md:inline">{isDashboardLoading ? "Syncing..." : "Sync DB"}</span>
            </button>

            {/* Quick Edit Mode on Storefront Toggle */}
            <button
              type="button"
              onClick={() => {
                setIsOwnerMode(!isOwnerMode);
                showToast(
                  !isOwnerMode
                    ? "Storefront Quick-Edit Mode: ACTIVE (Edit pencils visible on cards)"
                    : "Storefront Quick-Edit Mode: HIDDEN (Clean customer view)"
                );
              }}
              className={`px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs uppercase tracking-wider flex items-center gap-1.5 border transition-all ${
                isOwnerMode
                  ? "bg-amber-100 text-amber-900 border-amber-300 font-medium"
                  : "bg-white text-stone-600 border-sand-200 hover:bg-sand-100"
              }`}
              title="Toggle Quick Edit buttons on live product cards"
            >
              <Edit3 className="w-3.5 h-3.5 text-amber-600" />
              <span>Quick Edit: {isOwnerMode ? "ON" : "OFF"}</span>
            </button>

            {/* Add New Piece Button */}
            <button
              type="button"
              onClick={handleOpenAdd}
              className="bg-noir-950 text-sand-50 hover:bg-gold-600 px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest font-light flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Plus className="w-3.5 h-3.5 text-gold-400" />
              <span>Add New Piece</span>
            </button>

            {/* Admin Logout Button */}
            <button
              type="button"
              onClick={handleAdminLogout}
              className="px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs uppercase tracking-wider text-stone-600 hover:text-rose-700 bg-sand-200/70 hover:bg-rose-50 border border-sand-300 transition-colors flex items-center gap-1"
              title="Lock Admin session and return to customer view"
            >
              <LogOut className="w-3.5 h-3.5 text-stone-500 hover:text-rose-600" />
              <span className="hidden sm:inline">Logout</span>
            </button>

            {/* Close Button */}
            <button
              type="button"
              onClick={() => setIsStoreManagerOpen(false)}
              className="w-8 h-8 rounded-full bg-sand-200/80 hover:bg-noir-950 hover:text-sand-50 flex items-center justify-center text-noir-800 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* View Switcher Tabs: Wraps cleanly on narrow phones so every tab stays 100% visible */}
        <div className="shrink-0 flex flex-wrap items-center gap-1.5 sm:gap-2 border-b border-sand-200 bg-sand-100/70 px-3 sm:px-7 py-2 sm:py-2.5 text-[10px] sm:text-[11px] uppercase tracking-wider font-light">
          <button
            type="button"
            onClick={() => setActiveView("overview")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-sm border transition-all flex items-center gap-1.5 ${
              activeView === "overview"
                ? "bg-noir-950 text-sand-50 border-noir-950 font-medium shadow-sm"
                : "bg-white text-stone-600 border-sand-200 hover:border-gold-400 hover:text-noir-950"
            }`}
          >
            <LayoutDashboard className={`w-3.5 h-3.5 ${activeView === "overview" ? "text-gold-400" : "text-gold-600"}`} />
            <span>Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("inventory")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-sm border transition-all flex items-center gap-1.5 ${
              activeView === "inventory"
                ? "bg-noir-950 text-sand-50 border-noir-950 font-medium shadow-sm"
                : "bg-white text-stone-600 border-sand-200 hover:border-gold-400 hover:text-noir-950"
            }`}
          >
            <Package className={`w-3.5 h-3.5 ${activeView === "inventory" ? "text-gold-400" : "text-gold-600"}`} />
            <span>Stock</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-sans ${activeView === "inventory" ? "bg-white/15 text-sand-100" : "bg-sand-200 text-stone-700"}`}>
              {products.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("orders")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-sm border transition-all flex items-center gap-1.5 ${
              activeView === "orders"
                ? "bg-noir-950 text-sand-50 border-noir-950 font-medium shadow-sm"
                : "bg-white text-stone-600 border-sand-200 hover:border-gold-400 hover:text-noir-950"
            }`}
          >
            <Receipt className={`w-3.5 h-3.5 ${activeView === "orders" ? "text-gold-400" : "text-gold-600"}`} />
            <span>Orders</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-sans font-medium ${activeView === "orders" ? "bg-emerald-500/30 text-emerald-200" : "bg-emerald-100 text-emerald-800"}`}>
              {dashboardData.orders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("requests")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-sm border transition-all flex items-center gap-1.5 ${
              activeView === "requests"
                ? "bg-noir-950 text-sand-50 border-noir-950 font-medium shadow-sm"
                : "bg-white text-stone-600 border-sand-200 hover:border-gold-400 hover:text-noir-950"
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${activeView === "requests" ? "text-gold-400" : "text-gold-600"}`} />
            <span>Bespoke</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-sans font-medium ${activeView === "requests" ? "bg-amber-500/30 text-amber-200" : "bg-amber-100 text-amber-800"}`}>
              {dashboardData.customRequests.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("users")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-sm border transition-all flex items-center gap-1.5 ${
              activeView === "users"
                ? "bg-noir-950 text-sand-50 border-noir-950 font-medium shadow-sm"
                : "bg-white text-stone-600 border-sand-200 hover:border-gold-400 hover:text-noir-950"
            }`}
          >
            <Users className={`w-3.5 h-3.5 ${activeView === "users" ? "text-gold-400" : "text-gold-600"}`} />
            <span>Users</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-sans ${activeView === "users" ? "bg-white/15 text-sand-100" : "bg-sand-200 text-stone-700"}`}>
              {dashboardData.users.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("subscribers")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-sm border transition-all flex items-center gap-1.5 ${
              activeView === "subscribers"
                ? "bg-noir-950 text-sand-50 border-noir-950 font-medium shadow-sm"
                : "bg-white text-stone-600 border-sand-200 hover:border-gold-400 hover:text-noir-950"
            }`}
          >
            <Mail className={`w-3.5 h-3.5 ${activeView === "subscribers" ? "text-gold-400" : "text-gold-600"}`} />
            <span>Subscribers</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-sans ${activeView === "subscribers" ? "bg-white/15 text-sand-100" : "bg-sand-200 text-stone-700"}`}>
              {dashboardData.subscribers.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("reviews")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-sm border transition-all flex items-center gap-1.5 ${
              activeView === "reviews"
                ? "bg-noir-950 text-sand-50 border-noir-950 font-medium shadow-sm"
                : "bg-white text-stone-600 border-sand-200 hover:border-gold-400 hover:text-noir-950"
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${activeView === "reviews" ? "text-amber-400" : "text-amber-500"}`} />
            <span>Reviews</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-sans ${activeView === "reviews" ? "bg-white/15 text-sand-100" : "bg-sand-200 text-stone-700"}`}>
              {dashboardData.reviews.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("branding")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-sm border transition-all flex items-center gap-1.5 ${
              activeView === "branding"
                ? "bg-noir-950 text-sand-50 border-noir-950 font-medium shadow-sm"
                : "bg-white text-stone-600 border-sand-200 hover:border-gold-400 hover:text-noir-950"
            }`}
          >
            <Palette className={`w-3.5 h-3.5 ${activeView === "branding" ? "text-gold-400" : "text-gold-600"}`} />
            <span>Brand &amp; Logo</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView("staff")}
            className={`px-2.5 sm:px-3 py-1.5 rounded-sm border transition-all flex items-center gap-1.5 ${
              activeView === "staff"
                ? "bg-noir-950 text-sand-50 border-noir-950 font-medium shadow-sm"
                : "bg-white text-stone-600 border-sand-200 hover:border-gold-400 hover:text-noir-950"
            }`}
          >
            <ShieldCheck className={`w-3.5 h-3.5 ${activeView === "staff" ? "text-gold-400" : "text-gold-600"}`} />
            <span>Staff</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-sans font-medium ${activeView === "staff" ? "bg-gold-500/30 text-gold-200" : "bg-gold-400/20 text-gold-800"}`}>
              {authorizedAdmins?.length || 1}
            </span>
          </button>
        </div>

        {activeView === "overview" && (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <DashboardOverviewPanel
              metrics={dashboardData.metrics}
              orders={dashboardData.orders}
              products={products}
              onNavigateTab={setActiveView}
              onQuickRestock={handleQuickRestock}
            />
          </div>
        )}

        {activeView === "inventory" && (
          <div className="min-h-0 flex-1 overflow-y-auto">
            {/* Live KPI Metric Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 p-4 sm:px-7 bg-white border-b border-sand-200">
          <div className="p-3 bg-sand-50 border border-sand-200">
            <span className="text-[10px] uppercase tracking-wider text-stone-500 font-medium block">
              Total Catalog
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="font-serif text-xl sm:text-2xl text-noir-950 font-normal">
                {stats.total}
              </span>
              <span className="text-[10px] text-stone-500">pieces</span>
            </div>
          </div>

          <div className="p-3 bg-emerald-50/60 border border-emerald-200">
            <span className="text-[10px] uppercase tracking-wider text-emerald-800 font-medium block">
              In Stock & Ready
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="font-serif text-xl sm:text-2xl text-emerald-900 font-normal">
                {stats.inStockCount}
              </span>
              <span className="text-[10px] text-emerald-700">active</span>
            </div>
          </div>

          <div className="p-3 bg-rose-50/60 border border-rose-200">
            <span className="text-[10px] uppercase tracking-wider text-rose-800 font-medium block">
              Sold Out / Bespoke
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="font-serif text-xl sm:text-2xl text-rose-900 font-normal">
                {stats.soldOutCount}
              </span>
              <span className="text-[10px] text-rose-700">pieces</span>
            </div>
          </div>

          <div className="p-3 bg-amber-50/60 border border-amber-200">
            <span className="text-[10px] uppercase tracking-wider text-amber-800 font-medium block">
              Low Stock (&le; 3 units)
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="font-serif text-xl sm:text-2xl text-amber-900 font-normal">
                {stats.lowStockCount}
              </span>
              <span className="text-[10px] text-amber-700">need restock</span>
            </div>
          </div>

          <div className="p-3 bg-sand-50 border border-sand-200 col-span-2 sm:col-span-1">
            <span className="text-[10px] uppercase tracking-wider text-stone-500 font-medium block">
              Total Inventory Units
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span className="font-serif text-xl sm:text-2xl text-noir-950 font-normal">
                {stats.totalStockUnits}
              </span>
              <span className="text-[10px] text-stone-500">items</span>
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 sm:px-7 bg-sand-100/60 border-b border-sand-200 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Filter by piece name, category, metal, badge, ID..."
              value={adminSearch}
              onChange={(e) => setAdminSearch(e.target.value)}
              className="w-full bg-white border border-sand-200 pl-9 pr-8 py-2 text-xs text-noir-950 font-light focus:outline-none focus:border-gold-500 shadow-sm"
            />
            {adminSearch && (
              <button
                type="button"
                onClick={() => setAdminSearch("")}
                className="absolute right-2.5 top-2.5 text-stone-400 hover:text-stone-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Tabs & Status Filters */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            {/* Category Select */}
            <select
              value={adminCategoryFilter}
              onChange={(e) => setAdminCategoryFilter(e.target.value)}
              className="bg-white border border-sand-200 px-3 py-2 text-xs text-noir-900 font-light focus:outline-none focus:border-gold-500"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>

            {/* Status Filter Buttons */}
            <div className="flex items-center gap-1 bg-white border border-sand-200 p-0.5">
              <button
                type="button"
                onClick={() => setAdminStatusFilter("all")}
                className={`px-2.5 py-1 text-[11px] font-light transition-colors ${
                  adminStatusFilter === "all"
                    ? "bg-noir-950 text-sand-50"
                    : "text-stone-600 hover:bg-sand-100"
                }`}
              >
                All ({products.length})
              </button>

              <button
                type="button"
                onClick={() => setAdminStatusFilter("in_stock")}
                className={`px-2.5 py-1 text-[11px] font-light transition-colors ${
                  adminStatusFilter === "in_stock"
                    ? "bg-emerald-900 text-sand-50"
                    : "text-stone-600 hover:bg-emerald-50"
                }`}
              >
                In Stock ({stats.inStockCount})
              </button>

              <button
                type="button"
                onClick={() => setAdminStatusFilter("sold_out")}
                className={`px-2.5 py-1 text-[11px] font-light transition-colors ${
                  adminStatusFilter === "sold_out"
                    ? "bg-rose-900 text-sand-50"
                    : "text-stone-600 hover:bg-rose-50"
                }`}
              >
                Sold Out ({stats.soldOutCount})
              </button>

              <button
                type="button"
                onClick={() => setAdminStatusFilter("low_stock")}
                className={`px-2.5 py-1 text-[11px] font-light transition-colors ${
                  adminStatusFilter === "low_stock"
                    ? "bg-amber-800 text-sand-50"
                    : "text-stone-600 hover:bg-amber-50"
                }`}
              >
                Low Stock ({stats.lowStockCount})
              </button>

              <button
                type="button"
                onClick={() => setAdminStatusFilter("forced")}
                className={`px-2.5 py-1 text-[11px] font-light transition-colors ${
                  adminStatusFilter === "forced"
                    ? "bg-purple-900 text-sand-50"
                    : "text-stone-600 hover:bg-purple-50"
                }`}
                title="Pieces with forced availability overrides"
              >
                Forced ({stats.forcedCount})
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportInventoryCsv}
              className="bg-white hover:bg-noir-950 hover:text-sand-50 text-noir-950 border border-sand-300 px-3 py-1.5 text-[11px] uppercase tracking-wider font-light flex items-center gap-1.5 transition-colors shrink-0"
              title="Export visible product inventory to CSV"
            >
              <Download className="w-3.5 h-3.5 text-gold-600" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Product Items Table / List */}
        <div className="p-4 sm:p-7">
          {adminFilteredProducts.length === 0 ? (
            <div className="py-16 text-center bg-white border border-sand-200">
              <p className="font-serif text-lg text-stone-600">No jewellery pieces match your criteria.</p>
              <button
                type="button"
                onClick={() => {
                  setAdminSearch("");
                  setAdminCategoryFilter("all");
                  setAdminStatusFilter("all");
                }}
                className="mt-3 bg-noir-950 text-sand-50 px-4 py-2 text-xs uppercase tracking-wider font-light"
              >
                Clear Search &amp; Filters
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {adminFilteredProducts.map((product) => {
                const isForced = product.availabilityMode && product.availabilityMode !== "auto";
                const isSoldOut = !product.inStock;
                const isLowStock = product.stockQuantity > 0 && product.stockQuantity <= 3;

                return (
                  <div
                    key={product.id}
                    className={`p-3.5 sm:p-4 bg-white border transition-all hover:shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                      isSoldOut ? "border-rose-200/80 bg-rose-50/20" : "border-sand-200 hover:border-gold-300"
                    }`}
                  >
                    {/* Left: Thumbnail & Details */}
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      {/* Image Thumbnail with click to preview */}
                      <div
                        className="relative w-16 h-20 bg-sand-200 shrink-0 overflow-hidden cursor-pointer group/thumb border border-sand-300"
                        onClick={() => handleOpenEdit(product)}
                        title="Click to edit photos"
                      >
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className={`w-full h-full object-cover transition-all ${
                            isSoldOut ? "filter blur-[1.5px] opacity-80" : ""
                          }`}
                        />
                        {isSoldOut && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <span className="text-[7px] text-white font-bold uppercase tracking-wider bg-black/80 px-1 py-0.5">
                              Sold Out
                            </span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-noir-950/60 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-opacity text-white text-[9px] uppercase font-light">
                          Edit
                        </div>
                      </div>

                      {/* Title & Metadata */}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] uppercase tracking-wider text-stone-500 font-light">
                            {product.category}
                          </span>
                          {product.badge && (
                            <span className="bg-sand-100 text-noir-900 border border-sand-200 text-[9px] uppercase px-1.5 py-0.2 font-light">
                              {product.badge}
                            </span>
                          )}
                          {isForced && (
                            <span className="bg-purple-100 text-purple-800 border border-purple-200 text-[9px] uppercase px-1.5 py-0.2 font-medium">
                              Forced: {product.availabilityMode === "force_sold_out" ? "Sold Out" : "In Stock"}
                            </span>
                          )}
                        </div>

                        <h4
                          onClick={() => handleOpenEdit(product)}
                          className="font-serif text-sm sm:text-base text-noir-950 font-medium truncate cursor-pointer hover:text-gold-600 transition-colors"
                        >
                          {product.name}
                        </h4>

                        <div className="flex items-center gap-2 text-xs text-stone-500 mt-0.5">
                          {product.metals?.[0] && (
                            <>
                              <span>{product.metals[0]}</span>
                              <span>•</span>
                            </>
                          )}
                          <span>{product.images.length} photo{product.images.length > 1 ? "s" : ""}</span>
                          <span>•</span>
                          <span className="font-mono text-[10px] text-stone-400">ID: {product.id}</span>
                        </div>
                      </div>
                    </div>

                    {/* Middle: Price & Stock Controls */}
                    <div className="flex flex-wrap items-center gap-4 sm:gap-6 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-sand-100">
                      {/* Price Control */}
                      <div className="text-right">
                        <span className="text-[10px] uppercase tracking-wider text-stone-400 block font-light">
                          Price
                        </span>
                        {inlinePriceEditId === product.id ? (
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="text-xs">₹</span>
                            <input
                              type="number"
                              value={inlinePriceVal}
                              onChange={(e) => setInlinePriceVal(e.target.value)}
                              className="w-20 border border-gold-500 px-1 py-0.5 text-xs text-noir-950 font-bold"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveInlinePrice(product.id)}
                              className="bg-noir-950 text-white text-[10px] px-1.5 py-1"
                            >
                              OK
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => {
                              setInlinePriceEditId(product.id);
                              setInlinePriceVal(product.price);
                            }}
                            className="cursor-pointer group/price"
                            title="Click to quickly edit price"
                          >
                            <span className="font-serif text-sm sm:text-base font-semibold text-noir-950 group-hover/price:text-gold-600">
                              ₹{product.price?.toLocaleString()}
                            </span>
                            {product.originalPrice > product.price && (
                              <span className="text-[10px] text-stone-400 line-through block">
                                ₹{product.originalPrice?.toLocaleString()}
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Stock Quantity (+ / -) Control (Key requirement: "Products ko km jyada ye sb kr pae") */}
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] uppercase tracking-wider text-stone-400 block font-light mb-0.5">
                          Inventory Stock
                        </span>
                        <div className="flex items-center border border-sand-300 bg-sand-50 shadow-sm">
                          <button
                            type="button"
                            onClick={() => adjustStock(product.id, -1)}
                            className="w-7 h-7 hover:bg-noir-950 hover:text-white flex items-center justify-center transition-colors text-stone-700"
                            title="Decrease stock by 1"
                          >
                            <Minus className="w-3 h-3" />
                          </button>

                          <StockNumberInput
                            value={product.stockQuantity || 0}
                            onCommit={(cleanQty) => setStockQuantity(product.id, cleanQty)}
                          />

                          <button
                            type="button"
                            onClick={() => adjustStock(product.id, 1)}
                            className="w-7 h-7 hover:bg-noir-950 hover:text-white flex items-center justify-center transition-colors text-stone-700"
                            title="Increase stock by 1"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Low stock notice */}
                        {isLowStock && (
                          <span className="text-[9px] text-amber-700 font-medium mt-0.5 flex items-center gap-0.5">
                            <AlertTriangle className="w-2.5 h-2.5" />
                            Low ({product.stockQuantity})
                          </span>
                        )}
                      </div>

                      {/* Availability & Force Sold Out Dropdown (Key requirement: "Sold out sign ya availability ko change kr pae, Inventory se alag bhi, Agar forcefully krna ho to") */}
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] uppercase tracking-wider text-stone-400 block font-light mb-0.5">
                          Availability Mode
                        </span>
                        <div className="flex items-center gap-1.5">
                          {/* Live Status Indicator Pill */}
                          <button
                            type="button"
                            onClick={() => toggleQuickAvailability(product.id)}
                            className={`px-2.5 py-1 text-[11px] font-medium transition-all border shadow-sm ${
                              isSoldOut
                                ? "bg-rose-100 text-rose-800 border-rose-300 hover:bg-rose-200"
                                : "bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200"
                            }`}
                            title="Click to quickly toggle availability"
                          >
                            {isSoldOut ? "● Sold Out" : "● In Stock"}
                          </button>

                          {/* Specific Mode Selector */}
                          <select
                            value={product.availabilityMode || "auto"}
                            onChange={(e) => setAvailabilityMode(product.id, e.target.value)}
                            className="bg-white border border-sand-300 px-2 py-1 text-[10px] text-stone-800 font-light focus:outline-none focus:border-gold-500"
                            title="Override availability rule"
                          >
                            <option value="auto">Auto (Stock)</option>
                            <option value="force_in_stock">Force In Stock</option>
                            <option value="force_sold_out">Force Sold Out</option>
                          </select>
                        </div>
                      </div>

                      {/* Action Buttons: Edit, Duplicate, Delete, View */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(product)}
                          className="p-1.5 bg-sand-100 hover:bg-noir-950 hover:text-sand-50 text-stone-700 border border-sand-200 transition-colors"
                          title="Full Edit (Photos, Prices, Specs)"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDuplicate(product.id, product.name)}
                          className="p-1.5 bg-sand-100 hover:bg-noir-950 hover:text-sand-50 text-stone-700 border border-sand-200 transition-colors"
                          title="Duplicate Piece"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setQuickViewProduct(product)}
                          className="p-1.5 bg-sand-100 hover:bg-noir-950 hover:text-sand-50 text-stone-700 border border-sand-200 transition-colors"
                          title="Preview Customer View"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Button */}
                        {confirmDeleteId === product.id ? (
                          <div className="flex items-center gap-1 ml-1">
                            <button
                              type="button"
                              onClick={() => handleDelete(product.id, product.name)}
                              className="bg-rose-700 hover:bg-rose-800 text-white text-[10px] px-2 py-1 uppercase"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="bg-sand-200 text-stone-700 text-[10px] px-1.5 py-1 uppercase"
                            >
                              X
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(product.id)}
                            className="p-1.5 bg-sand-100 hover:bg-rose-700 hover:text-white text-stone-400 hover:text-white border border-sand-200 transition-colors"
                            title="Remove Piece"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    )}

    {activeView === "orders" && (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <OrdersManagementPanel
          orders={dashboardData.orders}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          showToast={showToast}
        />
      </div>
    )}

    {activeView === "requests" && (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <BespokeRequestsPanel
          customRequests={dashboardData.customRequests}
          onUpdateRequestStatus={handleUpdateRequestStatus}
          showToast={showToast}
          brandName={[formatInlineBrandText(storeSettings?.brandName, "AURA"), formatInlineBrandText(storeSettings?.brandSubtitle)].filter(Boolean).join(" ")}
        />
      </div>
    )}

    {activeView === "users" && (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <UsersDatabasePanel
          users={dashboardData.users}
          onUpdateUser={handleUpdateUser}
          showToast={showToast}
        />
      </div>
    )}

    {activeView === "subscribers" && (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <SubscribersPanel
          subscribers={dashboardData.subscribers}
          onDeleteSubscriber={handleDeleteSubscriber}
          showToast={showToast}
        />
      </div>
    )}

    {activeView === "reviews" && (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <ReviewsManagementPanel
          reviews={dashboardData.reviews}
          onDeleteReview={handleDeleteReview}
        />
      </div>
    )}

    {activeView === "branding" && (
      <div className="min-h-0 flex-1 overflow-y-auto">
        <BrandSettingsPanel
          storeSettings={storeSettings}
          onSaveSettings={handleSaveBrandSettings}
          showToast={showToast}
        />
      </div>
    )}

    {activeView === "staff" && (
      /* Staff & Admin Access Management View */
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-7 space-y-6">
        {/* Header Card */}
        <div className="bg-sand-100/70 p-5 sm:p-6 border border-sand-300">
          <div className="flex items-center gap-2.5 mb-2">
            <div className="w-8 h-8 rounded-full bg-gold-500 text-white flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif text-lg text-noir-950 font-normal">
                Staff &amp; Admin Access Management
              </h3>
              <p className="text-xs text-stone-500 font-light">
                Grant or revoke Store Manager privileges for trusted team members and managers
              </p>
            </div>
          </div>

          <div className="mt-4 p-3.5 bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 font-light flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>
              <strong>Role Access Policy:</strong> Only email addresses authorized in this list can view or access this Store Manager, update prices, adjust inventory, upload photos, or forcefully toggle availability. Regular customers and visitors have strictly view-only shopping access and cannot see or open this management portal.
            </p>
          </div>

          {/* Add New Admin Email + Passcode Form */}
          <form onSubmit={handleAddAdminSubmit} className="mt-5 flex flex-col sm:flex-row gap-2 max-w-2xl">
            <div className="relative flex-1">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                placeholder="Staff email (e.g. manager@atelier.com)"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                className="w-full bg-white border border-sand-300 pl-9 pr-3 py-2 text-xs text-noir-950 font-light focus:outline-none focus:border-gold-500 shadow-sm"
              />
            </div>
            <div className="relative sm:w-48">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Passcode (min 6 chars)"
                value={newAdminPasscode}
                onChange={(e) => setNewAdminPasscode(e.target.value)}
                className="w-full bg-white border border-sand-300 pl-9 pr-3 py-2 text-xs text-noir-950 font-light focus:outline-none focus:border-gold-500 shadow-sm"
              />
            </div>
            <button
              type="submit"
              className="bg-noir-950 hover:bg-gold-600 text-sand-50 px-4 py-2 text-xs uppercase tracking-wider font-light flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shadow-sm"
            >
              <UserPlus className="w-3.5 h-3.5 text-gold-400" />
              <span>Authorize Admin</span>
            </button>
          </form>
        </div>

        {/* Authorized Staff Table */}
        <div className="bg-white border border-sand-300 shadow-sm">
          <div className="p-4 border-b border-sand-200 bg-sand-50/70 flex items-center justify-between">
            <div>
              <span className="text-xs uppercase tracking-wider font-medium text-stone-800">
                Active Store Administrators
              </span>
              <span className="text-xs text-stone-400 ml-2">
                ({authorizedAdmins?.length || 1} Total)
              </span>
            </div>
            <span className="text-[11px] text-stone-500 font-light hidden sm:inline">
              Permissions: Full Atelier Catalog &amp; Inventory Edit
            </span>
          </div>

          <div className="divide-y divide-sand-200">
            {(authorizedStaff && authorizedStaff.length > 0
              ? authorizedStaff
              : (authorizedAdmins || []).map((email) => ({ email, isSuperAdmin: false }))
            ).map((staffMember) => {
              const adminEmail = staffMember.email;
              const isPrimaryOwner = Boolean(staffMember.isSuperAdmin);
              const isCurrentSession = currentUser?.email?.toLowerCase() === adminEmail.toLowerCase();

              return (
                <div
                  key={adminEmail}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-sand-50/40 transition-colors"
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-serif font-bold shrink-0 ${
                        isPrimaryOwner
                          ? "bg-noir-950 text-gold-400 border border-gold-400/40 shadow-sm"
                          : "bg-sand-200 text-stone-700"
                      }`}
                    >
                      {adminEmail.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-medium text-noir-950">
                          {adminEmail}
                        </span>
                        {isPrimaryOwner ? (
                          <span className="text-[10px] bg-gold-400/20 text-gold-800 border border-gold-400/40 px-2 py-0.5 rounded font-medium">
                            Primary Store Owner
                          </span>
                        ) : (
                          <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded font-medium">
                            Authorized Staff Admin
                          </span>
                        )}
                        {isCurrentSession && (
                          <span className="text-[10px] bg-sand-200 text-stone-700 px-1.5 py-0.5 rounded font-mono">
                            Active Session
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-stone-400 font-light mt-0.5">
                        {isPrimaryOwner
                          ? "Primary Super Admin account with permanent ownership and staff delegation rights."
                          : "Authorized staff manager with catalogue edit and stock control privileges."}
                      </p>
                    </div>
                  </div>

                  <div className="self-end sm:self-center">
                    {isPrimaryOwner ? (
                      <span className="text-[11px] text-stone-400 font-light italic px-3 py-1 bg-sand-100 border border-sand-200">
                        Protected (Cannot be removed)
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRevokeAdmin(adminEmail)}
                        className="text-xs text-rose-700 hover:text-white hover:bg-rose-700 border border-rose-300 hover:border-rose-700 px-3 py-1.5 transition-colors font-light flex items-center gap-1.5"
                        title={`Revoke admin privileges for ${adminEmail}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Revoke Access</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    )}

    {/* Bottom Bar: Catalog Reset & Summary */}
    <div className="shrink-0 p-3 sm:px-7 sm:py-3.5 bg-sand-100/80 border-t border-sand-200 flex flex-wrap items-center justify-between gap-2.5 text-xs text-stone-500">
      <div className="flex items-center gap-4">
        {activeView === "inventory" ? (
          <>
            <span>
              Showing <strong>{adminFilteredProducts.length}</strong> of{" "}
              <strong>{products.length}</strong> pieces
            </span>

            {showResetConfirm ? (
              <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 p-1.5">
                <span className="text-rose-800 font-medium">Reset all products to factory sample data?</span>
                <button
                  type="button"
                  onClick={handleResetCatalog}
                  className="bg-rose-700 hover:bg-rose-800 text-white text-[10px] px-2 py-0.5 uppercase"
                >
                  Yes, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="bg-sand-200 text-stone-700 text-[10px] px-2 py-0.5 uppercase"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="text-stone-500 hover:text-rose-700 underline font-light flex items-center gap-1"
                title="Restore default jewellery catalog"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset to Default Catalog</span>
              </button>
            )}
          </>
        ) : activeView === "overview" ? (
          <div className="flex items-center gap-2">
            <LayoutDashboard className="w-4 h-4 text-gold-600" />
            <span>
              Live SQLite overview synced •{" "}
              <strong>{dashboardData.orders.length}</strong> orders,{" "}
              <strong>{dashboardData.customRequests.length}</strong> bespoke deposits,{" "}
              <strong>{dashboardData.users.length}</strong> patrons
            </span>
          </div>
        ) : activeView === "orders" ? (
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-600" />
            <span>
              <strong>{dashboardData.orders.length}</strong> order records synced from SQLite
            </span>
          </div>
        ) : activeView === "requests" ? (
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>
              <strong>{dashboardData.customRequests.length}</strong> bespoke 50% deposit records
            </span>
          </div>
        ) : activeView === "users" ? (
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gold-600" />
            <span>
              <strong>{dashboardData.users.length}</strong> registered user accounts in database
            </span>
          </div>
        ) : activeView === "subscribers" ? (
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-gold-600" />
            <span>
              <strong>{dashboardData.subscribers.length}</strong> active newsletter subscriptions
            </span>
          </div>
        ) : activeView === "reviews" ? (
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>
              <strong>{dashboardData.reviews.length}</strong> verified buyer product reviews
            </span>
          </div>
        ) : activeView === "branding" ? (
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-gold-600" />
            <span>
              Live store brand: <strong>{formatInlineBrandText(storeSettings?.brandName, "AURA")}</strong>{" "}
              {formatInlineBrandText(storeSettings?.brandSubtitle)
                ? `(${formatInlineBrandText(storeSettings?.brandSubtitle)})`
                : ""}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>
              <strong>{authorizedAdmins?.length || 1}</strong> authorized administrators with active Store Manager access
            </span>
          </div>
        )}
      </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsStoreManagerOpen(false)}
              className="bg-noir-950 text-sand-50 hover:bg-gold-600 px-5 py-2 text-xs uppercase tracking-wider font-light transition-colors"
            >
              Done &amp; Return to Shop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
