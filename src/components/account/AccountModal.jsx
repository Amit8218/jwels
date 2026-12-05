import React, { useState, useEffect, useCallback } from "react";
import {
  X,
  Package,
  MapPin,
  Sparkles,
  LogOut,
  Clock,
  CheckCircle,
  Truck,
  ExternalLink,
  ChevronRight,
  Plus,
  Trash2,
  Printer,
  ShoppingBag,
  MessageCircle,
  Info,
  Sliders,
  Star
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useProducts } from "../../context/ProductContext";
import { apiGet, apiPost } from "../../utils/api";
import { resolveStoreBrand, buildWhatsAppUrl } from "../../utils/security";

export default function AccountModal() {
  const { storeSettings } = useProducts();
  const { brandName, recipientName } = resolveStoreBrand(storeSettings);
  const {
    currentUser,
    isAccountModalOpen,
    setIsAccountModalOpen,
    logout,
    addAddress,
    deleteAddress,
    setDefaultAddress,
  } = useAuth();

  const { addToCart, addToRequestCart, showToast } = useCart();
  const { products, refreshProducts, setIsStoreManagerOpen, isAdminLoggedIn } = useProducts();

  const [activeTab, setActiveTab] = useState("orders"); // 'orders' | 'requests' | 'addresses' | 'rewards'
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [myReviewsMap, setMyReviewsMap] = useState({});
  const [reviewFormKey, setReviewFormKey] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadMyReviews = useCallback(async () => {
    if (!currentUser) return;
    const res = await apiGet("/api/reviews/mine");
    if (res?.success && Array.isArray(res.reviews)) {
      const map = {};
      for (const r of res.reviews) {
        map[`${r.orderId}::${r.productId}`] = r;
      }
      setMyReviewsMap(map);
    }
  }, [currentUser]);

  useEffect(() => {
    if (isAccountModalOpen && currentUser) {
      loadMyReviews();
    }
  }, [isAccountModalOpen, currentUser, loadMyReviews]);

  const openReviewForm = (orderId, itemId) => {
    const key = `${orderId}::${itemId}`;
    const existing = myReviewsMap[key];
    setReviewFormKey(reviewFormKey === key ? null : key);
    setReviewRating(existing?.rating || 5);
    setReviewTitle(existing?.title || "");
    setReviewComment(existing?.comment || "");
  };

  const handleSubmitItemReview = async (e, orderId, productId) => {
    e.preventDefault();
    if (submittingReview) return;
    if (!reviewComment.trim() && !reviewTitle.trim()) {
      showToast("Please write a short review comment.", "error");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await apiPost("/api/reviews", {
        orderId,
        productId,
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });
      if (res?.success && res.review) {
        setMyReviewsMap((prev) => ({
          ...prev,
          [`${orderId}::${productId}`]: res.review,
        }));
        setReviewFormKey(null);
        await refreshProducts();
        showToast("Thank you! Your 5-star review is now live on this product.");
      } else {
        showToast(res?.error || "Could not submit review.", "error");
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  // New address form state
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    tag: "Home",
    name: currentUser?.name || "",
    street: "",
    city: "",
    state: "Maharashtra",
    pincode: "",
  });

  if (!isAccountModalOpen || !currentUser) return null;

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    if (!newAddr.street || !newAddr.city || !newAddr.pincode) return;
    const res = await addAddress(newAddr);
    if (res?.success) {
      setIsAddingAddress(false);
      setNewAddr({
        tag: "Home",
        name: currentUser.name || "Patron",
        street: "",
        city: "",
        state: "Maharashtra",
        pincode: "",
      });
      showToast("New delivery address added.");
    } else {
      showToast(res?.error || "Failed to add address.", "error");
    }
  };

  const handlePrintInvoice = (order) => {
    window.print();
  };

  const customRequestsList = currentUser?.customRequests || [];
  const ordersList = currentUser?.orders || [];
  const addressesList = currentUser?.addresses || [];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-6 md:p-8">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-noir-950/75 backdrop-blur-sm transition-opacity"
        onClick={() => setIsAccountModalOpen(false)}
      />

      {/* Modal Container */}
      <div className="relative bg-sand-50 w-full max-w-4xl shadow-2xl z-10 border border-sand-200 overflow-hidden my-auto max-h-[90vh] flex flex-col animate-scale-up">
        {/* Top User Profile Header */}
        <div className="p-5 sm:p-6 bg-sand-100 border-b border-sand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 bg-noir-950 text-gold-400 rounded-full flex items-center justify-center font-serif text-xl shadow-sm border border-gold-400/30 shrink-0">
              {currentUser.name ? currentUser.name.charAt(0) : "P"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-lg sm:text-xl text-noir-950 font-normal">
                  {currentUser.name || "Valued Patron"}
                </h3>
                <span className="bg-gold-400/20 text-gold-700 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded font-medium border border-gold-400/40">
                  {currentUser.tier || `${brandName} Patron`}
                </span>
              </div>
              <p className="text-xs text-stone-500 font-light">
                {currentUser.email} • {currentUser.phone || "No phone linked"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 self-end sm:self-auto">
            <div className="text-right">
              <span className="text-[10px] uppercase tracking-wider text-stone-400 block font-light">
                {brandName} Rewards
              </span>
              <span className="font-serif text-base font-semibold text-gold-600 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{currentUser.auraPoints || 0} pts</span>
              </span>
            </div>

            <button
              type="button"
              onClick={logout}
              className="p-2 border border-sand-300 hover:border-noir-950 hover:bg-sand-200 text-stone-600 hover:text-noir-950 transition-colors rounded-none"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsAccountModalOpen(false)}
              className="p-2 text-stone-500 hover:text-noir-950 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-sand-200 bg-sand-50 text-xs uppercase tracking-widest font-light overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => {
              setActiveTab("orders");
              setSelectedOrder(null);
            }}
            className={`flex items-center gap-2 px-5 py-3.5 transition-colors whitespace-nowrap ${
              activeTab === "orders"
                ? "border-b-2 border-noir-950 text-noir-950 font-medium bg-sand-100/50"
                : "text-stone-500 hover:text-noir-900"
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Orders ({ordersList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("requests");
              setSelectedOrder(null);
            }}
            className={`flex items-center gap-2 px-5 py-3.5 transition-colors whitespace-nowrap ${
              activeTab === "requests"
                ? "border-b-2 border-gold-600 text-gold-800 font-medium bg-sand-100/50"
                : "text-stone-500 hover:text-gold-700"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-gold-600" />
            <span>Bespoke Requests ({customRequestsList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("addresses");
              setSelectedOrder(null);
            }}
            className={`flex items-center gap-2 px-5 py-3.5 transition-colors whitespace-nowrap ${
              activeTab === "addresses"
                ? "border-b-2 border-noir-950 text-noir-950 font-medium bg-sand-100/50"
                : "text-stone-500 hover:text-noir-900"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Saved Addresses ({addressesList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("rewards");
              setSelectedOrder(null);
            }}
            className={`flex items-center gap-2 px-5 py-3.5 transition-colors whitespace-nowrap ${
              activeTab === "rewards"
                ? "border-b-2 border-noir-950 text-noir-950 font-medium bg-sand-100/50"
                : "text-stone-500 hover:text-noir-900"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Privileges & Perks</span>
          </button>

          {/* Direct link to Store Manager - Strictly only rendered when logged in as authorized admin */}
          {isAdminLoggedIn && (
            <button
              type="button"
              onClick={() => {
                setIsAccountModalOpen(false);
                setIsStoreManagerOpen(true);
              }}
              className="flex items-center gap-1.5 px-4 py-3.5 transition-colors whitespace-nowrap font-medium ml-auto text-gold-800 hover:text-gold-950 bg-gold-400/15"
              title="Open Atelier Store & Inventory Manager"
            >
              <Sliders className="w-3.5 h-3.5 text-gold-600" />
              <span>Store Manager</span>
            </button>
          )}
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {/* -------------------- TAB 1: ORDERS -------------------- */}
          {activeTab === "orders" && (
            <div>
              {selectedOrder ? (
                <div className="space-y-6 animate-fade-in">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="text-xs text-gold-600 hover:text-gold-700 flex items-center gap-1 font-light mb-2"
                  >
                    <span>← Back to all orders</span>
                  </button>

                  <div className="bg-sand-100 p-4 sm:p-5 border border-sand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-serif text-lg text-noir-950 font-medium">
                          Order {selectedOrder.id}
                        </h4>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] uppercase tracking-wider px-2 py-0.5 font-medium rounded">
                          {selectedOrder.status || "Confirmed"}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 font-light mt-0.5">
                        Placed on {selectedOrder.date} • Paid via {selectedOrder.paymentMethod || "Gateway"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePrintInvoice(selectedOrder)}
                      className="border border-sand-300 hover:border-noir-950 bg-white px-3 py-1.5 text-xs text-noir-900 font-light flex items-center gap-1.5 transition-colors self-start sm:self-auto"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Print Tax Invoice</span>
                    </button>
                  </div>

                  <div className="p-5 bg-white border border-sand-200 space-y-3">
                    <p className="text-[11px] uppercase tracking-widest text-stone-400 font-medium">
                      Real-Time Atelier Tracking
                    </p>
                    <div className="grid grid-cols-4 gap-2 text-center relative">
                      {[
                        { step: 1, title: "Order Placed", desc: "Payment Verified" },
                        { step: 2, title: "In Atelier", desc: "Handcrafted & Polished" },
                        { step: 3, title: "Dispatched", desc: "Insured Air Courier" },
                        { step: 4, title: "Delivered", desc: "Doorstep Received" },
                      ].map((s) => {
                        const isDone = (selectedOrder.statusStep || 2) >= s.step;
                        const isCurrent = (selectedOrder.statusStep || 2) === s.step;
                        return (
                          <div key={s.step} className="flex flex-col items-center">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold mb-1.5 transition-colors ${
                                isDone
                                  ? "bg-noir-950 text-gold-400"
                                  : "bg-sand-200 text-stone-400"
                              } ${isCurrent ? "ring-2 ring-gold-400 ring-offset-2" : ""}`}
                            >
                              {s.step}
                            </div>
                            <span className="text-[11px] font-medium text-noir-900">
                              {s.title}
                            </span>
                            <span className="text-[9px] text-stone-400 hidden sm:block">
                              {s.desc}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    {selectedOrder.trackingNumber && (
                      <div className="pt-3 border-t border-sand-200 text-xs text-stone-600 flex items-center justify-between font-light">
                        <span>
                          Courier Waybill:{" "}
                          <strong className="font-mono text-noir-900">
                            {selectedOrder.trackingNumber}
                          </strong>
                        </span>
                        <a
                          href={buildWhatsAppUrl(
                            storeSettings,
                            `Hello ${recipientName}! Requesting tracking update for Order #${selectedOrder.id} (Customer: ${selectedOrder.customerName || currentUser.name}).`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gold-600 hover:underline flex items-center gap-1 text-[11px]"
                        >
                          <span>Live WhatsApp Sync</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="border border-sand-200 bg-white divide-y divide-sand-200">
                    {selectedOrder.items?.map((item, idx) => {
                      const revKey = `${selectedOrder.id}::${item.id}`;
                      const existingReview = myReviewsMap[revKey];
                      const isFormOpen = reviewFormKey === revKey;

                      return (
                        <div key={idx} className="p-4 space-y-3">
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-14 h-16 object-cover bg-sand-100 shrink-0"
                              />
                              <div className="min-w-0">
                                <h5 className="font-serif text-sm text-noir-900 font-medium truncate">
                                  {item.name}
                                </h5>
                                <p className="text-xs text-stone-500 font-light">
                                  {[item.metal, item.size, `Qty: ${item.quantity}`].filter(Boolean).join(" • ")}
                                </p>
                              </div>
                            </div>

                            <div className="text-right shrink-0 space-y-1">
                              <p className="text-xs font-medium text-noir-950">
                                ₹{((item.price || 0) * (item.quantity || 1)).toLocaleString("en-IN")}
                              </p>
                              <div className="flex items-center justify-end gap-2.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => openReviewForm(selectedOrder.id, item.id)}
                                  className="text-[10px] text-amber-700 hover:text-noir-950 font-medium flex items-center gap-1 bg-amber-50 border border-amber-200 px-2 py-0.5 transition-colors"
                                >
                                  <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                  <span>
                                    {existingReview
                                      ? `Rated ${existingReview.rating}/5 • Edit`
                                      : "Rate & Review"}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const liveProduct = products.find((p) => p.id === item.id);
                                    if (liveProduct && liveProduct.inStock === false) {
                                      addToRequestCart(liveProduct, item.metal, item.size, item.quantity || 1);
                                    } else {
                                      addToCart(
                                        liveProduct || {
                                          id: item.id,
                                          name: item.name,
                                          price: item.price,
                                          images: [item.image],
                                          metals: item.metal ? [item.metal] : [],
                                        },
                                        item.metal,
                                        item.size,
                                        item.quantity || 1
                                      );
                                    }
                                  }}
                                  className="text-[10px] text-gold-600 hover:text-gold-700 underline font-light"
                                >
                                  Buy Again
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* 5-Star Per-Product Review Form */}
                          {isFormOpen && (
                            <form
                              onSubmit={(e) => handleSubmitItemReview(e, selectedOrder.id, item.id)}
                              className="p-3.5 bg-sand-50 border border-sand-200 space-y-3 animate-fade-in"
                            >
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="text-[11px] uppercase tracking-wider font-medium text-noir-900">
                                  Rate "{item.name}"
                                </span>
                                <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
                                  {[1, 2, 3, 4, 5].map((starVal) => (
                                    <button
                                      key={starVal}
                                      type="button"
                                      onClick={() => setReviewRating(starVal)}
                                      className="p-0.5 hover:scale-110 transition-transform"
                                      aria-label={`${starVal} Star`}
                                    >
                                      <Star
                                        className={`w-5 h-5 ${
                                          starVal <= reviewRating
                                            ? "fill-amber-500 text-amber-500"
                                            : "text-stone-300"
                                        }`}
                                      />
                                    </button>
                                  ))}
                                  <span className="text-xs font-medium text-noir-900 ml-1.5">
                                    {reviewRating}/5
                                  </span>
                                </div>
                              </div>

                              <input
                                type="text"
                                placeholder="Short headline (optional, e.g. Loved the finish!)"
                                value={reviewTitle}
                                onChange={(e) => setReviewTitle(e.target.value)}
                                maxLength={120}
                                className="w-full bg-white border border-sand-200 px-3 py-1.5 text-xs text-noir-950 font-light focus:outline-none focus:border-gold-500"
                              />

                              <textarea
                                rows={2}
                                required={!reviewTitle.trim()}
                                placeholder="Write your review for this jewellery piece..."
                                value={reviewComment}
                                onChange={(e) => setReviewComment(e.target.value)}
                                maxLength={1000}
                                className="w-full bg-white border border-sand-200 p-2.5 text-xs text-noir-950 font-light focus:outline-none focus:border-gold-500"
                              />

                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setReviewFormKey(null)}
                                  className="px-3 py-1.5 text-xs text-stone-600 hover:text-noir-950 font-light"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  disabled={submittingReview}
                                  className="px-4 py-1.5 bg-noir-950 hover:bg-gold-600 text-sand-50 text-xs uppercase tracking-wider font-light transition-colors disabled:opacity-50"
                                >
                                  {submittingReview
                                    ? "Saving..."
                                    : existingReview
                                    ? "Update Review"
                                    : "Submit Review"}
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="p-4 bg-sand-100 text-xs space-y-1 border border-sand-200 font-light">
                    <p className="text-[10px] uppercase tracking-wider text-stone-400 font-medium">
                      Delivered To:
                    </p>
                    <p className="text-noir-900 font-normal">
                      {selectedOrder.shippingAddress || "Registered Destination"}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {ordersList.length === 0 ? (
                    <div className="py-12 text-center bg-white border border-sand-200 p-6">
                      <Package className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                      <p className="font-serif text-base text-stone-600">
                        No orders recorded yet.
                      </p>
                      <p className="text-xs text-stone-400 font-light mt-1">
                        When you place an order, it will appear here with live tracking.
                      </p>
                    </div>
                  ) : (
                    ordersList.map((order) => (
                      <div
                        key={order.id}
                        onClick={() => setSelectedOrder(order)}
                        className="p-4 sm:p-5 bg-white border border-sand-200 hover:border-noir-950 transition-all cursor-pointer shadow-sm group"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-sand-200">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-serif text-base font-medium text-noir-900 group-hover:text-gold-600 transition-colors">
                                Order {order.id}
                              </span>
                              <span className="text-[10px] uppercase tracking-wider bg-sand-100 px-2 py-0.5 text-stone-700 font-light">
                                {order.status || "Confirmed"}
                              </span>
                            </div>
                            <span className="text-xs text-stone-400 font-light">
                              Placed {order.date}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-serif text-base font-semibold text-noir-950">
                              ₹{(order.total || 0).toLocaleString("en-IN")}
                            </span>
                            <ChevronRight className="w-4 h-4 text-stone-400 group-hover:translate-x-1 group-hover:text-gold-600 transition-all" />
                          </div>
                        </div>

                        <div className="flex items-center gap-3 pt-3 overflow-x-auto">
                          {order.items?.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-2 shrink-0">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-12 h-14 object-cover bg-sand-100 border border-sand-200"
                              />
                              <div className="text-left text-xs">
                                <p className="font-serif text-xs text-noir-900 truncate max-w-[140px]">
                                  {item.name}
                                </p>
                                <p className="text-[10px] text-stone-400 font-light">
                                  Qty: {item.quantity}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* -------------------- TAB 2: BESPOKE REQUESTS -------------------- */}
          {activeTab === "requests" && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-sand-100 p-4 border border-sand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="font-serif text-base text-noir-950 font-medium flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-gold-600" />
                    <span>Bespoke & Made-to-Order Commissions</span>
                  </h4>
                  <p className="text-xs text-stone-500 font-light mt-0.5">
                    Track your 50% deposit requests and artisan casting status. Linked to: <strong>{currentUser.email}</strong>
                  </p>
                </div>
              </div>

              {customRequestsList.length === 0 ? (
                <div className="py-12 text-center bg-white border border-sand-200 p-6">
                  <Sparkles className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                  <p className="font-serif text-base text-stone-600">
                    No custom made-to-order requests yet.
                  </p>
                  <p className="text-xs text-stone-400 font-light mt-1 max-w-sm mx-auto">
                    When you request a sold-out piece by placing a 50% advance booking deposit, your commission and casting tracking will appear here.
                  </p>
                </div>
              ) : (
                customRequestsList.map((req) => {
                  const fullAmount = Number(req.fullAmount) || 0;
                  const advancePaid = Number(req.advancePaid) || Math.round(fullAmount / 2);
                  const balanceDue = Number(req.balanceDue) || (fullAmount - advancePaid);

                  return (
                    <div
                      key={req.id}
                      className="p-5 bg-white border border-sand-300 shadow-sm space-y-4"
                    >
                      {/* Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-sand-200">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-serif text-base font-medium text-noir-900">
                              Request {req.id}
                            </span>
                            <span className="text-[10px] uppercase tracking-wider bg-gold-100 text-gold-800 px-2.5 py-0.5 font-medium border border-gold-300">
                              {req.status || "Atelier Casting Initiated"}
                            </span>
                          </div>
                          <p className="text-xs text-stone-500 font-light mt-0.5">
                            Commissioned on {req.date} • Registered to <strong>{req.userEmail || currentUser.email}</strong>
                          </p>
                        </div>

                        <div className="text-left sm:text-right">
                          <span className="text-[10px] uppercase tracking-wider text-stone-400 block font-light">
                            50% Advance Paid
                          </span>
                          <span className="font-serif text-base font-semibold text-emerald-800">
                            ₹{advancePaid.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>

                      {/* 4-Stage Casting progress */}
                      <div className="p-3.5 bg-sand-50 border border-sand-200 space-y-2">
                        <p className="text-[10px] uppercase tracking-widest text-stone-400 font-medium">
                          Atelier Handcrafting Stages
                        </p>
                        <div className="grid grid-cols-4 gap-2 text-center text-xs">
                          {[
                            { step: 1, label: "50% Paid & Booked" },
                            { step: 2, label: "Atelier Casting" },
                            { step: 3, label: "Hallmark Assay" },
                            { step: 4, label: "Final 50% & Dispatch" }
                          ].map((s) => {
                            const isDone = (req.statusStep || 1) >= s.step;
                            return (
                              <div key={s.step} className="flex flex-col items-center">
                                <div
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold mb-1 ${
                                    isDone
                                      ? "bg-noir-950 text-gold-400 ring-1 ring-gold-400"
                                      : "bg-sand-200 text-stone-400"
                                  }`}
                                >
                                  {s.step}
                                </div>
                                <span className="text-[10px] font-medium text-noir-900 leading-tight">
                                  {s.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Financial breakdown */}
                      <div className="grid grid-cols-3 gap-2 p-3 bg-sand-100/60 border border-sand-200 text-xs">
                        <div>
                          <span className="text-[10px] text-stone-400 block uppercase font-light">Total Value:</span>
                          <span className="font-medium text-noir-900">₹{fullAmount.toLocaleString("en-IN")}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-stone-400 block uppercase font-light">Advance Paid (50%):</span>
                          <span className="font-semibold text-emerald-800">₹{advancePaid.toLocaleString("en-IN")} (Verified)</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-stone-400 block uppercase font-light">Balance on Dispatch:</span>
                          <span className="font-semibold text-noir-900">₹{balanceDue.toLocaleString("en-IN")}</span>
                        </div>
                      </div>

                      {/* Items requested */}
                      <div className="divide-y divide-sand-200 pt-1">
                        {req.items?.map((item, idx) => {
                          const itemPrice = Number(item.price) || 0;
                          const itemQty = Number(item.quantity) || 1;
                          const itemHalfPrice = Number(item.halfPrice) || Math.round(itemPrice / 2);

                          return (
                            <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="w-12 h-14 object-cover bg-sand-100 border border-sand-200"
                                />
                                <div>
                                  <h5 className="font-serif text-sm text-noir-900 font-medium">
                                    {item.name}
                                  </h5>
                                  <p className="text-xs text-stone-500 font-light">
                                    {item.metal} • {item.size} • Qty: {itemQty}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right text-xs">
                                <span className="font-medium text-noir-900">
                                  ₹{(itemPrice * itemQty).toLocaleString("en-IN")}
                                </span>
                                <span className="block text-[10px] text-gold-700 font-medium">
                                  50% Dep: ₹{(itemHalfPrice * itemQty).toLocaleString("en-IN")}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Footer & WhatsApp sync */}
                      <div className="pt-3 border-t border-sand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-stone-600">
                        <span>
                          Delivery Destination:{" "}
                          <strong className="font-normal text-noir-900">
                            {req.shippingAddress || "Recorded Destination"}
                          </strong>
                        </span>
                        <a
                          href={buildWhatsAppUrl(
                            storeSettings,
                            `Hello ${recipientName}! Inquiring about status for Bespoke Request #${req.id} (Customer: ${req.userName || currentUser.name}, ${req.userEmail || currentUser.email}).`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gold-700 hover:text-gold-800 underline flex items-center gap-1 font-medium text-[11px]"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                          <span>Chat with Artisan on WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* -------------------- TAB 3: ADDRESSES -------------------- */}
          {activeTab === "addresses" && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center justify-between">
                <p className="text-xs text-stone-500 font-light">
                  Manage your saved shipping and billing destinations.
                </p>
                <button
                  type="button"
                  onClick={() => setIsAddingAddress(true)}
                  className="bg-noir-950 hover:bg-gold-600 text-sand-50 px-3.5 py-1.5 text-xs uppercase tracking-wider font-light flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Address</span>
                </button>
              </div>

              {isAddingAddress && (
                <form
                  onSubmit={handleCreateAddress}
                  className="p-4 bg-sand-100 border border-sand-300 space-y-3 animate-fade-in"
                >
                  <div className="flex justify-between items-center pb-2 border-b border-sand-200">
                    <span className="font-serif text-sm font-medium text-noir-950">
                      New Shipping Address
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingAddress(false)}
                      className="text-stone-400 hover:text-noir-900"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase text-stone-500 mb-1">
                        Tag (e.g. Home, Office)
                      </label>
                      <input
                        type="text"
                        value={newAddr.tag}
                        onChange={(e) => setNewAddr({ ...newAddr, tag: e.target.value })}
                        className="w-full bg-white border border-sand-300 px-3 py-1.5 text-xs focus:outline-none focus:border-noir-950"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-stone-500 mb-1">
                        Recipient Name
                      </label>
                      <input
                        type="text"
                        value={newAddr.name}
                        onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })}
                        className="w-full bg-white border border-sand-300 px-3 py-1.5 text-xs focus:outline-none focus:border-noir-950"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase text-stone-500 mb-1">
                      Street Address
                    </label>
                    <input
                      type="text"
                      required
                      value={newAddr.street}
                      onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
                      placeholder="House / Flat No., Landmark"
                      className="w-full bg-white border border-sand-300 px-3 py-1.5 text-xs focus:outline-none focus:border-noir-950"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[10px] uppercase text-stone-500 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddr.city}
                        onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                        className="w-full bg-white border border-sand-300 px-3 py-1.5 text-xs focus:outline-none focus:border-noir-950"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-stone-500 mb-1">
                        PIN Code
                      </label>
                      <input
                        type="text"
                        required
                        value={newAddr.pincode}
                        onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                        className="w-full bg-white border border-sand-300 px-3 py-1.5 text-xs focus:outline-none focus:border-noir-950"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase text-stone-500 mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        value={newAddr.state}
                        onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                        className="w-full bg-white border border-sand-300 px-3 py-1.5 text-xs focus:outline-none focus:border-noir-950"
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingAddress(false)}
                      className="px-3 py-1 text-xs text-stone-600 hover:text-noir-900"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="bg-noir-950 text-sand-50 px-4 py-1.5 text-xs uppercase tracking-wider font-light"
                    >
                      Save Address
                    </button>
                  </div>
                </form>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {addressesList.map((addr) => (
                  <div
                    key={addr.id}
                    className={`p-4 border bg-white relative transition-colors ${
                      addr.isDefault ? "border-gold-500 ring-1 ring-gold-400" : "border-sand-200"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] uppercase tracking-wider font-medium bg-sand-100 px-2 py-0.5 text-noir-900">
                        {addr.tag}
                      </span>
                      {addr.isDefault ? (
                        <span className="text-[10px] uppercase text-gold-600 font-medium">
                          Default Destination
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDefaultAddress(addr.id)}
                          className="text-[10px] text-stone-400 hover:text-stone-700 underline"
                        >
                          Make Default
                        </button>
                      )}
                    </div>

                    <p className="font-serif text-sm text-noir-900 font-medium">
                      {addr.name}
                    </p>
                    <p className="text-xs text-stone-500 font-light mt-1 leading-relaxed">
                      {addr.street}, {addr.city}, {addr.state} - {addr.pincode}
                    </p>

                    <button
                      type="button"
                      onClick={() => deleteAddress(addr.id)}
                      className="text-stone-400 hover:text-rose-600 mt-3 text-xs flex items-center gap-1 font-light"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* -------------------- TAB 4: REWARDS -------------------- */}
          {activeTab === "rewards" && (
            <div className="space-y-6 animate-fade-in">
              <div className="p-6 bg-gradient-to-br from-noir-950 via-noir-900 to-stone-900 text-sand-50 border border-gold-400/30">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-gold-400 font-medium">
                      {brandName} Privilege Card
                    </span>
                    <h4 className="font-serif text-2xl text-sand-50 font-normal mt-1">
                      {currentUser.tier || "Gold Patron"}
                    </h4>
                  </div>
                  <Sparkles className="w-6 h-6 text-gold-400" />
                </div>

                <div className="mt-8 flex justify-between items-end">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-sand-400">
                      Available Points
                    </p>
                    <p className="font-serif text-3xl font-light text-gold-300">
                      {currentUser.auraPoints || 0}{" "}
                      <span className="text-xs font-sans text-sand-300">(₹{currentUser.auraPoints || 0} Value)</span>
                    </p>
                  </div>
                  <span className="text-xs font-mono text-sand-400">
                    ID: {currentUser.id?.slice(0, 10).toUpperCase() || brandName.slice(0, 10).toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-light">
                <div className="p-4 bg-white border border-sand-200">
                  <h5 className="font-serif text-sm text-noir-950 font-medium mb-1">
                    5% Member Cashback
                  </h5>
                  <p className="text-stone-500 text-[11px]">
                    Earn 5 reward points for every ₹100 spent, redeemable on any heirloom drop.
                  </p>
                </div>
                <div className="p-4 bg-white border border-sand-200">
                  <h5 className="font-serif text-sm text-noir-950 font-medium mb-1">
                    Complimentary Express
                  </h5>
                  <p className="text-stone-500 text-[11px]">
                    Priority courier shipping on every order with zero minimum threshold.
                  </p>
                </div>
                <div className="p-4 bg-white border border-sand-200">
                  <h5 className="font-serif text-sm text-noir-950 font-medium mb-1">
                    {brandName} Concierge
                  </h5>
                  <p className="text-stone-500 text-[11px]">
                    Direct 24/7 WhatsApp consultation with our master Jaipur & Milan gemologists.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
