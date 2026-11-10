import React, { useState } from "react";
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
  ShoppingBag
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";

export default function AccountModal() {
  const { currentUser, isAccountModalOpen, setIsAccountModalOpen, logout, addAddress, deleteAddress, setDefaultAddress } = useAuth();
  const { addToCart, showToast } = useCart();

  const [activeTab, setActiveTab] = useState("orders"); // 'orders' | 'addresses' | 'rewards'
  const [selectedOrder, setSelectedOrder] = useState(null);

  // New address state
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

  const handleCreateAddress = (e) => {
    e.preventDefault();
    if (!newAddr.street || !newAddr.city || !newAddr.pincode) return;
    addAddress(newAddr);
    setIsAddingAddress(false);
    setNewAddr({
      tag: "Home",
      name: currentUser.name,
      street: "",
      city: "",
      state: "Maharashtra",
      pincode: "",
    });
    showToast("New delivery address added.");
  };

  const handlePrintInvoice = (order) => {
    window.print();
  };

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
            <div className="w-12 h-12 bg-noir-950 text-gold-400 rounded-full flex items-center justify-center font-serif text-xl shadow-sm border border-gold-400/30">
              {currentUser.name ? currentUser.name.charAt(0) : "P"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-serif text-lg sm:text-xl text-noir-950 font-normal">
                  {currentUser.name}
                </h3>
                <span className="bg-gold-400/20 text-gold-700 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded font-medium border border-gold-400/40">
                  {currentUser.tier || "Atelier Patron"}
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
                Aura Rewards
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
        <div className="flex border-b border-sand-200 bg-sand-50 text-xs uppercase tracking-widest font-light">
          <button
            type="button"
            onClick={() => {
              setActiveTab("orders");
              setSelectedOrder(null);
            }}
            className={`flex items-center gap-2 px-5 py-3.5 transition-colors ${
              activeTab === "orders"
                ? "border-b-2 border-noir-950 text-noir-950 font-medium bg-sand-100/50"
                : "text-stone-500 hover:text-noir-900"
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Past Orders ({currentUser.orders?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("addresses");
              setSelectedOrder(null);
            }}
            className={`flex items-center gap-2 px-5 py-3.5 transition-colors ${
              activeTab === "addresses"
                ? "border-b-2 border-noir-950 text-noir-950 font-medium bg-sand-100/50"
                : "text-stone-500 hover:text-noir-900"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Saved Addresses ({currentUser.addresses?.length || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("rewards");
              setSelectedOrder(null);
            }}
            className={`flex items-center gap-2 px-5 py-3.5 transition-colors ${
              activeTab === "rewards"
                ? "border-b-2 border-noir-950 text-noir-950 font-medium bg-sand-100/50"
                : "text-stone-500 hover:text-noir-900"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Privileges & Perks</span>
          </button>
        </div>

        {/* Tab 1: Orders History */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {activeTab === "orders" && (
            <div>
              {/* If Single Order is Selected (Detail View) */}
              {selectedOrder ? (
                <div className="space-y-6 animate-fade-in">
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="text-xs text-gold-600 hover:text-gold-700 flex items-center gap-1 font-light mb-2"
                  >
                    <span>← Back to all orders</span>
                  </button>

                  {/* Order Overview Header */}
                  <div className="bg-sand-100 p-4 sm:p-5 border border-sand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-serif text-lg text-noir-950 font-medium">
                          Order {selectedOrder.id}
                        </h4>
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] uppercase tracking-wider px-2 py-0.5 font-medium rounded">
                          {selectedOrder.status}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 font-light mt-0.5">
                        Placed on {selectedOrder.date} • Paid via {selectedOrder.paymentMethod}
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

                  {/* 4-Step Order Progress Timeline */}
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
                        <span>Courier Waybill: <strong className="font-mono text-noir-900">{selectedOrder.trackingNumber}</strong></span>
                        <a
                          href="https://wa.me/919876543210?text=Tracking%20Update%20Request"
                          target="_blank"
                          rel="noreferrer"
                          className="text-gold-600 hover:underline flex items-center gap-1 text-[11px]"
                        >
                          <span>Live WhatsApp Sync</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Items breakdown */}
                  <div className="border border-sand-200 bg-white divide-y divide-sand-200">
                    {selectedOrder.items?.map((item, idx) => (
                      <div key={idx} className="p-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-14 h-16 object-cover bg-sand-100"
                          />
                          <div>
                            <h5 className="font-serif text-sm text-noir-900 font-medium">
                              {item.name}
                            </h5>
                            <p className="text-xs text-stone-500 font-light">
                              {item.metal} • {item.size} • Qty: {item.quantity}
                            </p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-xs font-medium text-noir-950">
                            ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              addToCart(
                                { id: item.id, name: item.name, price: item.price, images: [item.image], metals: [item.metal] },
                                item.metal,
                                item.size,
                                item.quantity
                              );
                              showToast(`Added ${item.name} to bag.`);
                            }}
                            className="text-[10px] text-gold-600 hover:text-gold-700 underline font-light mt-1"
                          >
                            Buy Again
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Delivery destination */}
                  <div className="p-4 bg-sand-100 text-xs space-y-1 border border-sand-200 font-light">
                    <p className="text-[10px] uppercase tracking-wider text-stone-400 font-medium">
                      Delivered To:
                    </p>
                    <p className="text-noir-900 font-normal">
                      {selectedOrder.shippingAddress}
                    </p>
                  </div>
                </div>
              ) : (
                /* Orders List */
                <div className="space-y-4">
                  {(!currentUser.orders || currentUser.orders.length === 0) ? (
                    <div className="py-12 text-center">
                      <Package className="w-10 h-10 text-stone-300 mx-auto mb-2" />
                      <p className="font-serif text-base text-stone-600">
                        No orders recorded yet.
                      </p>
                      <p className="text-xs text-stone-400 font-light mt-1">
                        When you place an order, it will appear here with live tracking.
                      </p>
                    </div>
                  ) : (
                    currentUser.orders.map((order) => (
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
                                {order.status}
                              </span>
                            </div>
                            <span className="text-xs text-stone-400 font-light">
                              Placed {order.date}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-serif text-base font-semibold text-noir-950">
                              ₹{order.total.toLocaleString("en-IN")}
                            </span>
                            <ChevronRight className="w-4 h-4 text-stone-400 group-hover:translate-x-1 group-hover:text-gold-600 transition-all" />
                          </div>
                        </div>

                        {/* Thumbnail previews */}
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

          {/* Tab 2: Addresses */}
          {activeTab === "addresses" && (
            <div className="space-y-4">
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

              {/* Add Address Form Modal / Box */}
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

              {/* Address list */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {currentUser.addresses?.map((addr) => (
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

          {/* Tab 3: Rewards & Privileges */}
          {activeTab === "rewards" && (
            <div className="space-y-6">
              <div className="p-6 bg-gradient-to-br from-noir-950 via-noir-900 to-stone-900 text-sand-50 border border-gold-400/30">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-gold-400 font-medium">
                      Atelier Privilege Card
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
                    ID: {currentUser.id.slice(0, 10).toUpperCase()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-light">
                <div className="p-4 bg-white border border-sand-200">
                  <h5 className="font-serif text-sm text-noir-950 font-medium mb-1">
                    5% Atelier Cashback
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
                    Atelier Concierge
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
