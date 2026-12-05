import React, { useState, useEffect, useRef } from "react";
import {
  IndianRupee,
  ShoppingBag,
  Users,
  Mail,
  Sparkles,
  AlertTriangle,
  Search,
  Download,
  Copy,
  Trash2,
  PackageCheck,
  Truck,
  CheckCircle2,
  Clock,
  ExternalLink,
  Plus,
  Award,
  Star,
  Upload,
  Palette,
  RotateCcw,
  Check,
  Image as ImageIcon,
  X,
  MessageCircle,
  Phone,
  User,
} from "lucide-react";
import { downloadCsv } from "../../utils/exportCsv";
import {
  validateImageFile,
  isValidImageUrl,
  sanitizeText,
  sanitizeBrandText,
  normalizeWhatsAppNumber,
  buildWhatsAppUrl,
  DEFAULT_STORE_SETTINGS,
} from "../../utils/security";
import { apiPost } from "../../utils/api";
import BrandWordmark from "../common/BrandWordmark";

const ORDER_STAGES = [
  { step: 1, label: "Order Placed" },
  { step: 2, label: "Handcrafting in Atelier" },
  { step: 3, label: "Out for Delivery" },
  { step: 4, label: "Delivered" },
];

const BESPOKE_STAGES = [
  { step: 1, label: "Deposit Received" },
  { step: 2, label: "Atelier Handcrafting in Progress" },
  { step: 3, label: "Assay Complete — Balance Requested" },
  { step: 4, label: "Dispatched & Delivered" },
];

const PATRON_TIERS = [
  "Atelier Silver Patron",
  "Atelier Gold Patron",
  "Atelier VIP Circle",
];

function QuickRestockControl({ productId, onRestock }) {
  const [qty, setQty] = useState(5);
  const submit = () => {
    const parsed = parseInt(qty, 10);
    const amount = Number.isNaN(parsed) || parsed < 1 ? 1 : Math.min(10000, parsed);
    setQty(amount);
    onRestock(productId, amount);
  };

  return (
    <div className="flex items-center gap-1 shrink-0">
      <input
        type="number"
        min="1"
        max="10000"
        value={qty}
        onChange={(e) => setQty(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            submit();
          }
        }}
        className="w-12 text-center bg-sand-50 border border-sand-300 py-1 text-xs font-medium text-noir-950 focus:outline-none focus:border-gold-500"
        title="Enter stock quantity to add"
      />
      <button
        type="button"
        onClick={submit}
        className="px-2.5 py-1.5 bg-noir-950 hover:bg-gold-600 text-sand-50 text-[10px] uppercase tracking-wider flex items-center gap-1 shrink-0 transition-colors"
        title="Add stock quantity to this piece"
      >
        <Plus className="w-3 h-3 text-gold-400" />
        <span>Add</span>
      </button>
    </div>
  );
}

// ------------------------------------------------------------------
// 1. OVERVIEW PANEL
// ------------------------------------------------------------------
export function DashboardOverviewPanel({
  metrics,
  orders,
  products,
  onNavigateTab,
  onQuickRestock,
}) {
  const lowOrOutProducts = products
    .filter((p) => !p.inStock || (Number(p.stockQuantity) || 0) <= 3)
    .slice(0, 6);

  const recentOrders = (orders || []).slice(0, 5);

  return (
    <div className="p-4 sm:p-7 space-y-6">
      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div
          onClick={() => onNavigateTab("orders")}
          className="p-4 bg-white border border-sand-200 hover:border-gold-400 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[10px] uppercase tracking-wider font-medium">Total Revenue</span>
            <IndianRupee className="w-3.5 h-3.5 text-gold-600" />
          </div>
          <p className="font-serif text-xl sm:text-2xl text-noir-950 mt-1.5">
            ₹{(metrics?.totalRevenue || 0).toLocaleString("en-IN")}
          </p>
          <span className="text-[10px] text-emerald-700 font-light block mt-0.5">
            Orders + 50% Deposits
          </span>
        </div>

        <div
          onClick={() => onNavigateTab("orders")}
          className="p-4 bg-white border border-sand-200 hover:border-gold-400 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[10px] uppercase tracking-wider font-medium">Orders</span>
            <ShoppingBag className="w-3.5 h-3.5 text-noir-800" />
          </div>
          <p className="font-serif text-xl sm:text-2xl text-noir-950 mt-1.5">
            {metrics?.totalOrders || 0}
          </p>
          <span className="text-[10px] text-amber-700 font-light block mt-0.5">
            {metrics?.pendingOrders || 0} in progress
          </span>
        </div>

        <div
          onClick={() => onNavigateTab("requests")}
          className="p-4 bg-white border border-sand-200 hover:border-gold-400 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[10px] uppercase tracking-wider font-medium">Bespoke (50%)</span>
            <Sparkles className="w-3.5 h-3.5 text-gold-600" />
          </div>
          <p className="font-serif text-xl sm:text-2xl text-noir-950 mt-1.5">
            {metrics?.totalBespokeRequests || 0}
          </p>
          <span className="text-[10px] text-stone-500 font-light block mt-0.5">
            ₹{(metrics?.pendingBespokeBalance || 0).toLocaleString("en-IN")} balance due
          </span>
        </div>

        <div
          onClick={() => onNavigateTab("users")}
          className="p-4 bg-white border border-sand-200 hover:border-gold-400 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[10px] uppercase tracking-wider font-medium">Registered Users</span>
            <Users className="w-3.5 h-3.5 text-stone-600" />
          </div>
          <p className="font-serif text-xl sm:text-2xl text-noir-950 mt-1.5">
            {metrics?.totalUsers || 0}
          </p>
          <span className="text-[10px] text-stone-500 font-light block mt-0.5">
            {metrics?.totalCustomers || 0} Patrons • {metrics?.totalAdmins || 1} Admins
          </span>
        </div>

        <div
          onClick={() => onNavigateTab("subscribers")}
          className="p-4 bg-white border border-sand-200 hover:border-gold-400 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[10px] uppercase tracking-wider font-medium">Subscriptions</span>
            <Mail className="w-3.5 h-3.5 text-gold-600" />
          </div>
          <p className="font-serif text-xl sm:text-2xl text-noir-950 mt-1.5">
            {metrics?.totalSubscribers || 0}
          </p>
          <span className="text-[10px] text-stone-500 font-light block mt-0.5">
            Newsletter emails
          </span>
        </div>

        <div
          onClick={() => onNavigateTab("inventory")}
          className="p-4 bg-white border border-sand-200 hover:border-gold-400 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-[10px] uppercase tracking-wider font-medium">Catalog Value</span>
            <Award className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <p className="font-serif text-xl sm:text-2xl text-noir-950 mt-1.5">
            ₹{(metrics?.catalogValue || 0).toLocaleString("en-IN")}
          </p>
          <span className="text-[10px] text-stone-500 font-light block mt-0.5">
            {metrics?.totalStockUnits || 0} units across {metrics?.totalProducts || 0} pieces
          </span>
        </div>
      </div>

      {/* Two-Column Action Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low Stock / Restock Radar */}
        <div className="bg-white border border-sand-200 flex flex-col">
          <div className="px-4 py-3.5 border-b border-sand-200 bg-amber-50/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700" />
              <span className="text-xs uppercase tracking-wider font-medium text-amber-950">
                Stock Attention Needed
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("inventory")}
              className="text-[11px] text-amber-900 underline hover:text-noir-950 font-light"
            >
              Manage All Stocks →
            </button>
          </div>
          <div className="divide-y divide-sand-100 flex-1">
            {lowOrOutProducts.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500 font-light">
                All jewellery pieces are well-stocked!
              </div>
            ) : (
              lowOrOutProducts.map((p) => (
                <div key={p.id} className="p-3 sm:p-3.5 flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <img
                      src={p.images?.[0]}
                      alt={p.name}
                      className="w-10 h-12 object-cover bg-sand-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-noir-950 truncate">{p.name}</p>
                      <span
                        className={`text-[10px] font-light ${
                          !p.inStock ? "text-rose-700 font-medium" : "text-amber-700"
                        }`}
                      >
                        {!p.inStock
                          ? `Sold Out (Stock: ${p.stockQuantity})`
                          : `Low Stock: ${p.stockQuantity} left`}
                      </span>
                    </div>
                  </div>
                  <QuickRestockControl
                    productId={p.id}
                    onRestock={onQuickRestock}
                  />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Latest Customer Orders */}
        <div className="bg-white border border-sand-200 flex flex-col">
          <div className="px-4 py-3.5 border-b border-sand-200 bg-sand-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-gold-600" />
              <span className="text-xs uppercase tracking-wider font-medium text-noir-950">
                Recent Orders
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("orders")}
              className="text-[11px] text-gold-700 underline hover:text-noir-950 font-light"
            >
              View All Orders →
            </button>
          </div>
          <div className="divide-y divide-sand-100 flex-1">
            {recentOrders.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500 font-light">
                No orders recorded in database yet.
              </div>
            ) : (
              recentOrders.map((ord) => (
                <div key={ord.id} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-noir-950">{ord.id}</span>
                      <span className="text-[10px] text-stone-400">• {ord.createdAt}</span>
                    </div>
                    <p className="text-xs text-stone-600 font-light truncate">
                      {ord.customerName} ({ord.items?.length || 0} item
                      {(ord.items?.length || 0) !== 1 ? "s" : ""})
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-semibold text-noir-950">
                      ₹{(ord.total || 0).toLocaleString("en-IN")}
                    </p>
                    <span className="text-[10px] px-1.5 py-0.5 bg-sand-100 border border-sand-200 text-stone-700">
                      {ord.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// 2. ORDERS MANAGEMENT PANEL
// ------------------------------------------------------------------
export function OrdersManagementPanel({ orders, onUpdateOrderStatus, showToast }) {
  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [editingTrackId, setEditingTrackId] = useState(null);
  const [trackDraft, setTrackDraft] = useState("");

  const filtered = (orders || []).filter((o) => {
    if (stageFilter !== "all" && String(o.statusStep) !== stageFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      o.id?.toLowerCase().includes(q) ||
      o.customerName?.toLowerCase().includes(q) ||
      o.customerEmail?.toLowerCase().includes(q) ||
      o.customerPhone?.toLowerCase().includes(q) ||
      o.trackingNumber?.toLowerCase().includes(q)
    );
  });

  const handleExport = () => {
    downloadCsv(
      `aura-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { label: "Order ID", key: "id" },
        { label: "Date", key: "createdAt" },
        { label: "Customer", key: "customerName" },
        { label: "Email", key: "customerEmail" },
        { label: "Phone", key: "customerPhone" },
        { label: "Address", key: "shippingAddress" },
        { label: "Items", get: (r) => (r.items || []).map((i) => `${i.name} x${i.quantity}`).join("; ") },
        { label: "Total (INR)", key: "total" },
        { label: "Payment Method", key: "paymentMethod" },
        { label: "Status", key: "status" },
        { label: "Tracking Number", key: "trackingNumber" },
      ],
      filtered
    );
    showToast(`Exported ${filtered.length} order(s) to CSV.`);
  };

  return (
    <div className="p-4 sm:p-7 space-y-4">
      {/* Search & Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 border border-sand-200">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by Order ID, customer name, email, tracking..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-sand-50 border border-sand-200 pl-9 pr-8 py-1.5 text-xs text-noir-950 focus:outline-none focus:border-gold-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-2 text-stone-400 hover:text-stone-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="bg-white border border-sand-200 px-3 py-1.5 text-xs text-noir-900 font-light focus:outline-none focus:border-gold-500"
          >
            <option value="all">All Stages ({orders?.length || 0})</option>
            {ORDER_STAGES.map((st) => (
              <option key={st.step} value={String(st.step)}>
                {st.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExport}
            className="px-3 py-1.5 bg-noir-950 hover:bg-gold-600 text-sand-50 text-xs uppercase tracking-wider font-light flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-gold-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center bg-white border border-sand-200 text-xs text-stone-500">
          No orders found matching your filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((ord) => (
            <div key={ord.id} className="bg-white border border-sand-200 p-4 space-y-3 hover:border-gold-400 transition-colors">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-sand-100 pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-semibold text-noir-950">{ord.id}</span>
                    <span className="text-[11px] text-stone-400">• {ord.createdAt}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                        ord.statusStep === 4
                          ? "bg-emerald-100 text-emerald-800"
                          : ord.statusStep === 3
                          ? "bg-blue-100 text-blue-800"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {ord.status}
                    </span>
                    <span className="text-[10px] bg-sand-100 text-stone-700 border border-sand-200 px-2 py-0.5">
                      {ord.paymentMethod}
                    </span>
                  </div>
                  <p className="text-xs text-stone-700 mt-1">
                    <strong>{ord.customerName}</strong> • {ord.customerEmail || "Guest"} • {ord.customerPhone}
                  </p>
                  <p className="text-[11px] text-stone-500 font-light mt-0.5">
                    Ship to: {ord.shippingAddress}
                  </p>
                </div>

                {/* Live Status & Tracking Controls */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right">
                    <span className="text-[10px] uppercase text-stone-400 block">Order Total</span>
                    <span className="font-serif text-base font-semibold text-noir-950">
                      ₹{(ord.total || 0).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase tracking-wider text-stone-400">
                      Fulfillment Stage
                    </label>
                    <select
                      value={ord.statusStep || 2}
                      onChange={(e) => {
                        const step = Number(e.target.value);
                        const stageObj = ORDER_STAGES.find((s) => s.step === step) || ORDER_STAGES[1];
                        onUpdateOrderStatus(ord.id, stageObj.label, stageObj.step, ord.trackingNumber);
                      }}
                      className="bg-sand-50 border border-sand-300 px-2.5 py-1 text-xs text-noir-950 focus:outline-none focus:border-gold-500"
                    >
                      {ORDER_STAGES.map((st) => (
                        <option key={st.step} value={st.step}>
                          {st.step}. {st.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase tracking-wider text-stone-400">
                      Tracking Number
                    </label>
                    {editingTrackId === ord.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={trackDraft}
                          onChange={(e) => setTrackDraft(e.target.value)}
                          className="w-36 border border-gold-500 px-2 py-0.5 text-xs font-mono"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateOrderStatus(ord.id, ord.status, ord.statusStep, trackDraft);
                            setEditingTrackId(null);
                          }}
                          className="bg-noir-950 text-white text-[10px] px-2 py-1"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTrackId(ord.id);
                          setTrackDraft(ord.trackingNumber || "");
                        }}
                        className="text-left font-mono text-xs bg-sand-50 hover:bg-sand-100 border border-sand-200 px-2.5 py-1 text-noir-800 flex items-center gap-1.5"
                        title="Click to edit courier tracking code"
                      >
                        <Truck className="w-3 h-3 text-gold-600" />
                        <span>{ord.trackingNumber || "Assign AWB"}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Line Items */}
              <div className="flex flex-wrap gap-2.5">
                {(ord.items || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 bg-sand-50 border border-sand-200 p-1.5 pr-3 text-xs"
                  >
                    {item.image && (
                      <img src={item.image} alt={item.name} className="w-8 h-9 object-cover bg-sand-200" />
                    )}
                    <div>
                      <p className="font-medium text-noir-950 text-[11px]">{item.name}</p>
                      <p className="text-[10px] text-stone-500">
                        {item.metal} • {item.size} • Qty {item.quantity} × ₹{(item.price || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------
// 3. BESPOKE 50% DEPOSIT REQUESTS PANEL
// ------------------------------------------------------------------
export function BespokeRequestsPanel({
  customRequests,
  onUpdateRequestStatus,
  showToast,
  brandName = "Store",
  contactName = "",
}) {
  const [search, setSearch] = useState("");

  const filtered = (customRequests || []).filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.id?.toLowerCase().includes(q) ||
      r.userName?.toLowerCase().includes(q) ||
      r.userEmail?.toLowerCase().includes(q) ||
      r.userPhone?.toLowerCase().includes(q)
    );
  });

  const handleExport = () => {
    downloadCsv(
      `aura-bespoke-requests-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { label: "Request ID", key: "id" },
        { label: "Date", key: "createdAt" },
        { label: "Patron", key: "userName" },
        { label: "Email", key: "userEmail" },
        { label: "Phone", key: "userPhone" },
        { label: "Full Price", key: "fullAmount" },
        { label: "50% Advance Paid", key: "advancePaid" },
        { label: "50% Balance Due", key: "balanceDue" },
        { label: "Status", key: "status" },
      ],
      filtered
    );
    showToast(`Exported ${filtered.length} bespoke request(s).`);
  };

  return (
    <div className="p-4 sm:p-7 space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 border border-sand-200">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search Bespoke ID, patron name, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-sand-50 border border-sand-200 pl-9 pr-3 py-1.5 text-xs text-noir-950 focus:outline-none focus:border-gold-500"
          />
        </div>
        <button
          type="button"
          onClick={handleExport}
          className="px-3 py-1.5 bg-noir-950 hover:bg-gold-600 text-sand-50 text-xs uppercase tracking-wider font-light flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5 text-gold-400" />
          <span>Export CSV</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center bg-white border border-sand-200 text-xs text-stone-500">
          No bespoke 50% deposit requests found.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => (
            <div key={req.id} className="bg-white border border-sand-200 p-4 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-sand-100 pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-sm font-semibold text-noir-950">{req.id}</span>
                    <span className="text-[11px] text-stone-400">• {req.createdAt}</span>
                    <span className="text-[10px] bg-gold-400/20 text-gold-900 border border-gold-400/40 px-2 py-0.5 font-medium">
                      {req.status}
                    </span>
                  </div>
                  <p className="text-xs text-stone-700 mt-1">
                    <strong>{req.userName}</strong> • {req.userEmail} • {req.userPhone}
                  </p>
                  <p className="text-[11px] text-stone-500 font-light">
                    Address: {req.shippingAddress} • ETA: {req.estimatedReady}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-3 text-xs bg-sand-50 border border-sand-200 px-3 py-1.5">
                    <div>
                      <span className="text-[9px] uppercase text-stone-400 block">50% Paid</span>
                      <span className="font-semibold text-emerald-800">
                        ₹{(req.advancePaid || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="border-l border-sand-300 pl-3">
                      <span className="text-[9px] uppercase text-stone-400 block">Balance Due</span>
                      <span className="font-semibold text-amber-800">
                        ₹{(req.balanceDue || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  <select
                    value={req.statusStep || 2}
                    onChange={(e) => {
                      const step = Number(e.target.value);
                      const stage = BESPOKE_STAGES.find((s) => s.step === step) || BESPOKE_STAGES[1];
                      onUpdateRequestStatus(req.id, stage.label, stage.step);
                    }}
                    className="bg-white border border-sand-300 px-2.5 py-1.5 text-xs text-noir-950 focus:outline-none focus:border-gold-500"
                  >
                    {BESPOKE_STAGES.map((st) => (
                      <option key={st.step} value={st.step}>
                        {st.step}. {st.label}
                      </option>
                    ))}
                  </select>

                  {normalizeWhatsAppNumber(req.userPhone) ? (
                    <a
                      href={buildWhatsAppUrl(
                        req.userPhone,
                        `Hello ${req.userName || "Customer"}, update regarding your ${brandName} Bespoke Request #${req.id}: ${req.status}.${
                          contactName ? `\n\nRegards, ${contactName}` : ""
                        }`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 bg-[#25D366]/15 hover:bg-[#25D366]/25 text-[#128C7E] text-[11px] font-medium flex items-center gap-1"
                    >
                      <span>WhatsApp</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="px-2.5 py-1.5 bg-sand-100 text-stone-400 text-[11px]">
                      No Phone
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(req.items || []).map((it, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 bg-sand-50 border border-sand-200 p-1.5 pr-3 text-xs"
                  >
                    {it.image && (
                      <img src={it.image} alt={it.name} className="w-8 h-9 object-cover bg-sand-200" />
                    )}
                    <div>
                      <p className="font-medium text-noir-950 text-[11px]">{it.name}</p>
                      <p className="text-[10px] text-stone-500">
                        {it.metal} • {it.size} • Qty {it.quantity}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------
// 4. USERS & CUSTOMERS DATABASE PANEL
// ------------------------------------------------------------------
export function UsersDatabasePanel({ users, onUpdateUser, showToast }) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const filtered = (users || []).filter((u) => {
    if (roleFilter !== "all" && u.role !== roleFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.phone?.toLowerCase().includes(q) ||
      u.tier?.toLowerCase().includes(q)
    );
  });

  const handleExport = () => {
    downloadCsv(
      `aura-users-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { label: "User ID", key: "id" },
        { label: "Name", key: "name" },
        { label: "Email", key: "email" },
        { label: "Phone", key: "phone" },
        { label: "Role", key: "role" },
        { label: "Tier", key: "tier" },
        { label: "Aura Points", key: "auraPoints" },
        { label: "Orders Count", key: "ordersCount" },
        { label: "Lifetime Spend (INR)", key: "totalSpent" },
        { label: "Joined", key: "createdAt" },
      ],
      filtered
    );
    showToast(`Exported ${filtered.length} user record(s) to CSV.`);
  };

  return (
    <div className="p-4 sm:p-7 space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 border border-sand-200">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search user name, email, phone, tier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-sand-50 border border-sand-200 pl-9 pr-3 py-1.5 text-xs text-noir-950 focus:outline-none focus:border-gold-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="bg-white border border-sand-200 px-3 py-1.5 text-xs text-noir-900 font-light"
          >
            <option value="all">All Users ({users?.length || 0})</option>
            <option value="customer">Customers Only</option>
            <option value="admin">Admins Only</option>
          </select>
          <button
            type="button"
            onClick={handleExport}
            className="px-3 py-1.5 bg-noir-950 hover:bg-gold-600 text-sand-50 text-xs uppercase tracking-wider font-light flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-gold-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-sand-200 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[720px]">
          <thead>
            <tr className="bg-sand-100/80 border-b border-sand-200 text-[10px] uppercase tracking-wider text-stone-500">
              <th className="py-3 px-4 font-medium">Patron / Account</th>
              <th className="py-3 px-4 font-medium">Role</th>
              <th className="py-3 px-4 font-medium">Membership Tier</th>
              <th className="py-3 px-4 font-medium">Aura Points</th>
              <th className="py-3 px-4 font-medium">Orders / Spend</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100 text-xs">
            {filtered.map((u) => (
              <tr key={u.id} className="hover:bg-sand-50/50 transition-colors">
                <td className="py-3.5 px-4">
                  <p className="font-medium text-noir-950">{u.name}</p>
                  <p className="text-[11px] text-stone-500 font-light">
                    {u.email} • {u.phone || "No phone"}
                  </p>
                </td>
                <td className="py-3.5 px-4">
                  {u.isSuperAdmin ? (
                    <span className="text-[10px] bg-gold-400/20 text-gold-900 border border-gold-400/40 px-2 py-0.5 rounded font-medium">
                      Super Admin
                    </span>
                  ) : u.role === "admin" ? (
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-medium">
                      Staff Admin
                    </span>
                  ) : (
                    <span className="text-[10px] bg-sand-200 text-stone-700 px-2 py-0.5 rounded">
                      Customer
                    </span>
                  )}
                </td>
                <td className="py-3.5 px-4">
                  {u.role === "admin" ? (
                    <span className="text-[11px] text-stone-600">{u.tier}</span>
                  ) : (
                    <select
                      value={u.tier}
                      onChange={(e) => onUpdateUser(u.id, { tier: e.target.value })}
                      className="bg-sand-50 border border-sand-200 px-2 py-1 text-[11px] text-noir-900 focus:outline-none focus:border-gold-500"
                    >
                      {PATRON_TIERS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  )}
                </td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-gold-700">
                      {u.auraPoints} pts
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateUser(u.id, { auraPoints: u.auraPoints + 100 })}
                      className="text-[10px] px-1.5 py-0.5 bg-sand-100 hover:bg-gold-500 hover:text-white border border-sand-300 transition-colors"
                      title="Gift +100 Aura Reward Points"
                    >
                      +100
                    </button>
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <p className="font-medium text-noir-950">
                    {u.ordersCount} order{u.ordersCount === 1 ? "" : "s"}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    ₹{(u.totalSpent || 0).toLocaleString("en-IN")} spent
                  </p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------
// 5. NEWSLETTER SUBSCRIPTIONS PANEL
// ------------------------------------------------------------------
export function SubscribersPanel({ subscribers, onDeleteSubscriber, showToast }) {
  const [search, setSearch] = useState("");

  const filtered = (subscribers || []).filter((s) =>
    !search.trim() ? true : s.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleCopyAll = async () => {
    const list = filtered.map((s) => s.email).join(", ");
    if (!list) return;
    try {
      await navigator.clipboard.writeText(list);
      showToast(`Copied ${filtered.length} email(s) to clipboard.`);
    } catch {
      showToast("Clipboard permission unavailable.", "error");
    }
  };

  const handleExport = () => {
    downloadCsv(
      `aura-subscribers-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { label: "Email Address", key: "email" },
        { label: "Subscribed At", key: "subscribedAt" },
      ],
      filtered
    );
    showToast(`Exported ${filtered.length} subscriber(s).`);
  };

  return (
    <div className="p-4 sm:p-7 space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 border border-sand-200">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search subscriber email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-sand-50 border border-sand-200 pl-9 pr-3 py-1.5 text-xs text-noir-950 focus:outline-none focus:border-gold-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleCopyAll}
            className="px-3 py-1.5 bg-sand-100 hover:bg-sand-200 border border-sand-300 text-noir-900 text-xs uppercase tracking-wider font-light flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy All Emails</span>
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="px-3 py-1.5 bg-noir-950 hover:bg-gold-600 text-sand-50 text-xs uppercase tracking-wider font-light flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-gold-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center bg-white border border-sand-200 text-xs text-stone-500">
          No newsletter subscribers found yet.
        </div>
      ) : (
        <div className="bg-white border border-sand-200 divide-y divide-sand-100">
          {filtered.map((sub) => (
            <div
              key={sub.email}
              className="p-3.5 sm:px-5 flex items-center justify-between gap-3 hover:bg-sand-50/50"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-full bg-gold-400/15 text-gold-700 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-noir-950 truncate">{sub.email}</p>
                  <p className="text-[10px] text-stone-400 font-light">
                    Subscribed: {new Date(sub.subscribedAt).toLocaleString()}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onDeleteSubscriber(sub.email)}
                className="p-1.5 text-stone-400 hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors"
                title="Remove subscriber"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------
// 6. PRODUCT REVIEWS MODERATION PANEL (Admin Only)
// ------------------------------------------------------------------
export function ReviewsManagementPanel({ reviews, onDeleteReview }) {
  const [search, setSearch] = useState("");

  const filtered = (reviews || []).filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.productName?.toLowerCase().includes(q) ||
      r.authorName?.toLowerCase().includes(q) ||
      r.userEmail?.toLowerCase().includes(q) ||
      r.title?.toLowerCase().includes(q) ||
      r.comment?.toLowerCase().includes(q) ||
      r.orderId?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-4 sm:p-7 space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-3.5 border border-sand-200">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search reviews by piece name, customer, order ID, or text..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-sand-50 border border-sand-200 pl-9 pr-3 py-1.5 text-xs text-noir-950 focus:outline-none focus:border-gold-500"
          />
        </div>
        <span className="text-xs text-stone-500 font-light">
          Showing <strong>{filtered.length}</strong> of <strong>{(reviews || []).length}</strong> review(s)
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center bg-white border border-sand-200 text-xs text-stone-500">
          No customer product reviews recorded yet. Patrons can submit reviews from their Order details.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rev) => (
            <div
              key={rev.id}
              className="bg-white border border-sand-200 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating ? "fill-amber-500 text-amber-500" : "text-stone-300"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-medium text-noir-950">{rev.productName}</span>
                  <span className="text-[10px] font-mono bg-sand-100 border border-sand-200 px-1.5 py-0.2 text-stone-600">
                    {rev.orderId}
                  </span>
                </div>

                {rev.title && (
                  <p className="font-serif text-sm text-noir-950 font-medium">{rev.title}</p>
                )}
                {rev.comment && (
                  <p className="text-xs text-stone-600 font-light leading-relaxed">{rev.comment}</p>
                )}

                <p className="text-[10px] text-stone-400 font-light">
                  By <strong className="text-stone-600">{rev.authorName}</strong>{" "}
                  {rev.userEmail ? `(${rev.userEmail})` : ""} • {rev.createdAt}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onDeleteReview(rev.id)}
                className="self-start px-3 py-1.5 bg-rose-50 hover:bg-rose-700 hover:text-white text-rose-700 border border-rose-200 text-xs uppercase tracking-wider flex items-center gap-1.5 transition-colors shrink-0"
                title="Remove this review permanently"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------
// 7. STORE BRANDING & LOGO SETTINGS PANEL (Admin Only)
// ------------------------------------------------------------------
export function BrandSettingsPanel({ storeSettings, onSaveSettings, showToast }) {
  const [brandName, setBrandName] = useState(
    storeSettings?.brandName || DEFAULT_STORE_SETTINGS.brandName
  );
  const [brandSubtitle, setBrandSubtitle] = useState(
    storeSettings?.brandSubtitle ?? DEFAULT_STORE_SETTINGS.brandSubtitle
  );
  const [logoUrl, setLogoUrl] = useState(
    storeSettings?.logoUrl ?? DEFAULT_STORE_SETTINGS.logoUrl
  );
  const [whatsappNumber, setWhatsappNumber] = useState(
    storeSettings?.whatsappNumber || ""
  );
  const [contactName, setContactName] = useState(
    storeSettings?.contactName || ""
  );
  const [urlInput, setUrlInput] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const logoFileRef = useRef(null);

  useEffect(() => {
    if (storeSettings) {
      setBrandName(storeSettings.brandName || DEFAULT_STORE_SETTINGS.brandName);
      setBrandSubtitle(storeSettings.brandSubtitle ?? DEFAULT_STORE_SETTINGS.brandSubtitle);
      setLogoUrl(storeSettings.logoUrl ?? DEFAULT_STORE_SETTINGS.logoUrl);
      setWhatsappNumber(storeSettings.whatsappNumber || "");
      setContactName(storeSettings.contactName || "");
    }
  }, [storeSettings]);

  const handleUploadLogoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateImageFile(file);
    if (!validation.valid) {
      showToast(validation.error, "error");
      return;
    }

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const dataUrl = ev.target?.result;
        if (dataUrl && typeof dataUrl === "string") {
          const uploadRes = await apiPost("/api/uploads", { dataUrl });
          if (uploadRes?.success && uploadRes.url) {
            setLogoUrl(uploadRes.url);
            showToast(`Logo "${file.name}" uploaded. Click Save Brand Settings to apply.`);
          } else {
            showToast(uploadRes?.error || "Failed to upload logo.", "error");
          }
        }
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
    if (logoFileRef.current) logoFileRef.current.value = "";
  };

  const handleApplyUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    if (!isValidImageUrl(clean)) {
      showToast("Invalid logo image URL. Use an https:// image link.", "error");
      return;
    }
    setLogoUrl(clean);
    setUrlInput("");
    showToast("Logo URL staged. Click Save Brand Settings to publish.");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanedName = sanitizeBrandText(brandName, 120);
    if (!cleanedName || !cleanedName.trim()) {
      showToast("Please enter a brand name.", "error");
      return;
    }
    const rawWa = whatsappNumber.trim();
    const normalizedWa = normalizeWhatsAppNumber(rawWa);
    if (rawWa && (normalizedWa.length < 10 || normalizedWa.length > 15)) {
      showToast("Please enter a valid WhatsApp number (10-digit mobile or country code + digits).", "error");
      return;
    }
    const cleanedSubtitle = sanitizeBrandText(brandSubtitle, 120);
    const cleanedContact = sanitizeText(contactName, 80);
    setIsSaving(true);
    try {
      await onSaveSettings({
        brandName: cleanedName,
        brandSubtitle: cleanedSubtitle,
        logoUrl: logoUrl.trim(),
        whatsappNumber: normalizedWa,
        contactName: cleanedContact,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefault = async () => {
    setIsSaving(true);
    try {
      setBrandName(DEFAULT_STORE_SETTINGS.brandName);
      setBrandSubtitle(DEFAULT_STORE_SETTINGS.brandSubtitle);
      setLogoUrl(DEFAULT_STORE_SETTINGS.logoUrl);
      await onSaveSettings({
        brandName: DEFAULT_STORE_SETTINGS.brandName,
        brandSubtitle: DEFAULT_STORE_SETTINGS.brandSubtitle,
        logoUrl: DEFAULT_STORE_SETTINGS.logoUrl,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-7 space-y-6 max-w-4xl">
      {/* Live Navbar & Footer Preview */}
      <div className="bg-white border border-sand-200 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-gold-600" />
          <span className="text-xs uppercase tracking-wider font-medium text-noir-950">
            Live Storefront Header Preview
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Light Header Preview */}
          <div className="p-4 bg-sand-50 border border-sand-200 flex items-center justify-center min-h-[88px]">
            <BrandWordmark
              brandName={brandName || DEFAULT_STORE_SETTINGS.brandName}
              brandSubtitle={brandSubtitle}
              logoUrl={logoUrl}
              variant="previewLight"
            />
          </div>

          {/* Dark Footer Preview */}
          <div className="p-4 bg-noir-950 border border-noir-900 flex items-center justify-center min-h-[88px]">
            <BrandWordmark
              brandName={brandName || DEFAULT_STORE_SETTINGS.brandName}
              brandSubtitle={brandSubtitle}
              logoUrl={logoUrl}
              variant="previewDark"
            />
          </div>
        </div>
      </div>

      {/* Form Controls */}
      <form onSubmit={handleSave} className="bg-white border border-sand-200 p-4 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          <div>
            <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium mb-1.5">
              Brand Name (Multi-line &amp; Capital/small Supported) <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              maxLength={120}
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder={"GIRL\nwith PEARL"}
              className="w-full bg-sand-50 border border-sand-200 px-3.5 py-2 font-serif text-base tracking-[0.12em] leading-[1.2] text-noir-950 whitespace-pre focus:outline-none focus:border-gold-500 resize-y"
            />
            <p className="text-[11px] text-stone-500 font-light mt-1">
              Enter dabakar multi-line likhein, spaces se words align karein, aur Capital / small letters dono freely use karein.
            </p>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium mb-1.5">
              Brand Subtitle / Tagline (Optional)
            </label>
            <input
              type="text"
              maxLength={120}
              value={brandSubtitle}
              onChange={(e) => setBrandSubtitle(e.target.value)}
              placeholder="e.g. Fine Jewellery or EST. 2026 (leave blank for none)"
              className="w-full bg-sand-50 border border-sand-200 px-3.5 py-2 text-sm text-noir-950 font-light focus:outline-none focus:border-gold-500"
            />
            <p className="text-[11px] text-stone-500 font-light mt-1">
              Exact Capital aur small letters jaise type karenge waise hi show honge.
            </p>
          </div>
        </div>

        {/* Logo Image Upload & URL */}
        <div className="pt-4 border-t border-sand-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs uppercase tracking-wider text-noir-900 font-medium flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-gold-600" />
                <span>Store Brand Logo Image</span>
              </h4>
              <p className="text-[11px] text-stone-500 font-light mt-0.5">
                Upload a PNG/JPG/WebP logo from your phone or computer, or paste an image URL.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={logoFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleUploadLogoFile}
                className="hidden"
                id="brand-logo-upload-input"
              />
              <label
                htmlFor="brand-logo-upload-input"
                className="cursor-pointer bg-noir-950 text-sand-50 hover:bg-gold-600 px-3 py-2 text-xs uppercase tracking-wider font-light flex items-center gap-1.5 transition-colors shrink-0"
              >
                <Upload className="w-3.5 h-3.5 text-gold-400" />
                <span>{isUploading ? "Uploading..." : "Upload Logo"}</span>
              </label>

              {logoUrl && (
                <button
                  type="button"
                  onClick={() => setLogoUrl("")}
                  className="px-3 py-2 bg-rose-50 hover:bg-rose-700 hover:text-white text-rose-700 border border-rose-200 text-xs uppercase tracking-wider flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Logo</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Or paste logo image URL (https://...)"
              className="flex-1 bg-sand-50 border border-sand-200 px-3 py-1.5 text-xs text-noir-950 font-light focus:outline-none focus:border-gold-500"
            />
            <button
              type="button"
              onClick={handleApplyUrl}
              className="bg-sand-200 hover:bg-noir-950 hover:text-sand-50 text-noir-900 px-3 py-1.5 text-xs uppercase tracking-wider transition-colors"
            >
              Use URL
            </button>
          </div>
        </div>

        {/* WhatsApp Order Number & Admin Contact Name */}
        <div className="pt-4 border-t border-sand-200 space-y-4">
          <div>
            <h4 className="text-xs uppercase tracking-wider text-noir-900 font-medium flex items-center gap-1.5">
              <MessageCircle className="w-4 h-4 text-[#25D366]" />
              <span>WhatsApp Orders &amp; Store Contact Details</span>
            </h4>
            <p className="text-[11px] text-stone-500 font-light mt-0.5">
              Customer jab WhatsApp par order, ring size ya support message bhejega toh isi number aur naam par aayega.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-gold-600" />
                <span>Store WhatsApp Number</span>
              </label>
              <input
                type="tel"
                maxLength={20}
                value={whatsappNumber}
                onChange={(e) => setWhatsappNumber(e.target.value)}
                placeholder="e.g. 98XXXXXXXX ya 9198XXXXXXXX"
                className="w-full bg-sand-50 border border-sand-200 px-3.5 py-2 text-sm text-noir-950 font-light focus:outline-none focus:border-gold-500"
              />
              <p className="text-[11px] text-stone-500 font-light mt-1">
                10-digit Indian number par 91 apne aap lag jayega. Khali rakhne par WhatsApp sirf forward picker kholega.
              </p>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-gold-600" />
                <span>Admin / Contact Person Name</span>
              </label>
              <input
                type="text"
                maxLength={80}
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="e.g. Rahul Sharma ya Store Support"
                className="w-full bg-sand-50 border border-sand-200 px-3.5 py-2 text-sm text-noir-950 font-light focus:outline-none focus:border-gold-500"
              />
              <p className="text-[11px] text-stone-500 font-light mt-1">
                Jo naam yahan likhenge wohi WhatsApp messages me print hoga. Logged-in customer ka real name alag se dikhega.
              </p>
            </div>
          </div>

          {!normalizeWhatsAppNumber(whatsappNumber) && (
            <div className="bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900">
              Abhi Store WhatsApp Number set nahi hai. Apna business WhatsApp number save karein taaki customers ke orders seedhe aapke number par aayein.
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-sand-200 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={isSaving}
            onClick={handleResetDefault}
            className="text-xs text-stone-500 hover:text-noir-950 underline flex items-center gap-1 font-light"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset to Default (GIRL / with PEARL)</span>
          </button>

          <button
            type="submit"
            disabled={isSaving || isUploading}
            className="bg-noir-950 hover:bg-gold-600 text-sand-50 px-5 py-2.5 text-xs uppercase tracking-widest font-light flex items-center gap-2 transition-colors shadow-sm disabled:opacity-50"
          >
            <Check className="w-4 h-4 text-gold-400" />
            <span>{isSaving ? "Saving..." : "Save Brand & Logo"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
