import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Upload,
  Plus,
  Trash2,
  Image as ImageIcon,
  Check,
  Sparkles,
  AlertCircle,
  Eye,
  Minus,
  Layers,
  Star,
  CheckCircle2,
  Tag,
  Lock
} from "lucide-react";
import { useProducts } from "../../context/ProductContext";
import { useCart } from "../../context/CartContext";
import {
  validateImageFile,
  isValidImageUrl,
  sanitizeText,
  sanitizePrice,
  sanitizeStock
} from "../../utils/security";
import { apiPost } from "../../utils/api";

const CATEGORY_OPTIONS = [
  { id: "necklaces", label: "Necklaces & Pendants" },
  { id: "rings", label: "Rings & Bands" },
  { id: "earrings", label: "Earrings & Huggies" },
  { id: "bracelets", label: "Bracelets & Cuffs" },
  { id: "unisex", label: "Unisex & Men's Minimal" },
];

const BADGE_OPTIONS = [
  "None",
  "Bestseller",
  "Trending",
  "Limited Edition",
  "New Arrival",
  "Restocked",
  "Handcrafted",
  "Atelier Exclusive",
];

const PRESET_METALS = [
  "18K Gold Vermeil",
  "925 Sterling Silver",
  "Rose Gold Vermeil",
  "Solid 14K Gold",
  "Matte Obsidian Black",
];

const SAMPLE_PHOTO_PRESETS = [
  {
    name: "Solitaire Pendant",
    url: "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?q=80&w=900&auto=format&fit=crop",
  },
  {
    name: "Diamond Band",
    url: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?q=80&w=900&auto=format&fit=crop",
  },
  {
    name: "Bold Dome Hoops",
    url: "https://images.unsplash.com/photo-1630019852942-f89202989a59?q=80&w=900&auto=format&fit=crop",
  },
  {
    name: "Venetian Chain",
    url: "https://images.unsplash.com/photo-1599643477877-530eb83abc8e?q=80&w=900&auto=format&fit=crop",
  },
  {
    name: "Cuff Bangle",
    url: "https://images.unsplash.com/photo-1618522755367-bcbb050438b6?q=80&w=900&auto=format&fit=crop",
  },
];

export default function ProductEditModal() {
  const {
    editingProduct,
    setEditingProduct,
    isCreatingNew,
    setIsCreatingNew,
    addProduct,
    updateProduct,
    deleteProduct,
    isAdminLoggedIn,
  } = useProducts();

  const { showToast } = useCart();
  const fileInputRef = useRef(null);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    category: "necklaces",
    price: 2990,
    originalPrice: 3890,
    badge: "New Arrival",
    stockQuantity: 10,
    availabilityMode: "auto", // 'auto' | 'force_in_stock' | 'force_sold_out'
    images: [],
    metals: ["18K Gold Vermeil", "925 Sterling Silver"],
    sizes: ["US 6", "US 7", "US 8"],
    description: "",
    details: [
      "Solid 925 Recycled Sterling Silver Core",
      "Thick 2.5 Micron 18K Gold Vermeil Plating",
      "Hypoallergenic & Nickel-Free",
    ],
  });

  const [newImageUrl, setNewImageUrl] = useState("");
  const [newDetailText, setNewDetailText] = useState("");
  const [newCustomMetal, setNewCustomMetal] = useState("");
  const [newCustomSize, setNewCustomSize] = useState("");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const isEditing = Boolean(editingProduct && !isCreatingNew);

  useEffect(() => {
    if (editingProduct && !isCreatingNew) {
      setFormData({
        name: editingProduct.name || "",
        category: editingProduct.category || "necklaces",
        price: editingProduct.price || 0,
        originalPrice: editingProduct.originalPrice || editingProduct.price || 0,
        badge: editingProduct.badge || "None",
        stockQuantity: editingProduct.stockQuantity !== undefined ? Number(editingProduct.stockQuantity) : 10,
        availabilityMode: editingProduct.availabilityMode || "auto",
        images: Array.isArray(editingProduct.images) ? [...editingProduct.images] : [],
        metals: Array.isArray(editingProduct.metals) ? [...editingProduct.metals] : ["18K Gold Vermeil"],
        sizes: Array.isArray(editingProduct.sizes) ? [...editingProduct.sizes] : ["One Size"],
        description: editingProduct.description || "",
        details: Array.isArray(editingProduct.details) ? [...editingProduct.details] : [],
      });
      setShowDeleteConfirm(false);
    } else if (isCreatingNew) {
      // Clean state for fresh creation
      setFormData({
        name: "",
        category: "necklaces",
        price: 2990,
        originalPrice: 3890,
        badge: "New Arrival",
        stockQuantity: 12,
        availabilityMode: "auto",
        images: [SAMPLE_PHOTO_PRESETS[0].url],
        metals: ["18K Gold Vermeil", "925 Sterling Silver"],
        sizes: ["16-18 Inch Adjustable"],
        description: "Handcrafted with architectural precision for the modern minimalist atelier.",
        details: [
          "Core: 925 Recycled Sterling Silver",
          "Plating: 2.5 Micron 18k Thick Gold Vermeil",
          "Hypoallergenic, Nickel-free & Tarnish Resistant",
        ],
      });
      setShowDeleteConfirm(false);
    }
  }, [editingProduct, isCreatingNew]);

  // STRICT ACCESS CONTROL: If not authenticated as Admin, completely block
  if (!isAdminLoggedIn) return null;

  if (!editingProduct && !isCreatingNew) return null;

  // Handle Close
  const handleClose = () => {
    setEditingProduct(null);
    setIsCreatingNew(false);
    setShowDeleteConfirm(false);
  };

  // Image Upload handler (Validated, Verified & Uploaded to Server Storage)
  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    files.forEach((file) => {
      const validation = validateImageFile(file);
      if (!validation.valid) {
        showToast(validation.error, "error");
        return;
      }

      const reader = new FileReader();
      reader.onload = async (event) => {
        const base64Url = event.target?.result;
        if (base64Url && typeof base64Url === "string") {
          const uploadRes = await apiPost("/api/uploads", { dataUrl: base64Url });
          if (uploadRes?.success && uploadRes.url) {
            setFormData((prev) => ({
              ...prev,
              images: [...prev.images, uploadRes.url],
            }));
            showToast(`Photo "${file.name}" uploaded to server!`);
          } else {
            showToast(uploadRes?.error || "Failed to upload photo to server.", "error");
          }
        }
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Add Image URL (Validated)
  const handleAddImageUrl = (e) => {
    e.preventDefault();
    const cleanUrl = newImageUrl.trim();
    if (!cleanUrl) return;

    // Security URL Validation
    if (!isValidImageUrl(cleanUrl)) {
      showToast("Invalid or unsafe image URL. Must be a valid http(s) link.", "error");
      return;
    }

    setFormData((prev) => ({
      ...prev,
      images: [...prev.images, cleanUrl],
    }));
    setNewImageUrl("");
    showToast("Product photo added via URL.");
  };

  // Remove photo
  const handleRemoveImage = (indexToRemove) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  // Set as Primary Image (move to index 0)
  const handleSetPrimaryImage = (index) => {
    if (index === 0) return;
    setFormData((prev) => {
      const copy = [...prev.images];
      const selected = copy.splice(index, 1)[0];
      copy.unshift(selected);
      return { ...prev, images: copy };
    });
    showToast("Set as primary cover photo.");
  };

  // Add preset photo
  const handleAddPresetPhoto = (url) => {
    setFormData((prev) => ({
      ...prev,
      images: [...prev.images, url],
    }));
    showToast("Preset atelier photo added.");
  };

  // Toggle Metal
  const handleToggleMetal = (metal) => {
    setFormData((prev) => {
      const exists = prev.metals.includes(metal);
      if (exists) {
        if (prev.metals.length <= 1) {
          showToast("At least one metal finish is required.", "error");
          return prev;
        }
        return { ...prev, metals: prev.metals.filter((m) => m !== metal) };
      } else {
        return { ...prev, metals: [...prev.metals, metal] };
      }
    });
  };

  // Add Custom Metal
  const handleAddCustomMetal = () => {
    const clean = sanitizeText(newCustomMetal, 80);
    if (!clean) return;
    if (!formData.metals.includes(clean)) {
      setFormData((prev) => ({
        ...prev,
        metals: [...prev.metals, clean],
      }));
    }
    setNewCustomMetal("");
  };

  // Add Size
  const handleAddSize = () => {
    const clean = sanitizeText(newCustomSize, 60);
    if (!clean) return;
    if (!formData.sizes.includes(clean)) {
      setFormData((prev) => ({
        ...prev,
        sizes: [...prev.sizes, clean],
      }));
    }
    setNewCustomSize("");
  };

  // Remove Size
  const handleRemoveSize = (sizeToRemove) => {
    if (formData.sizes.length <= 1) {
      showToast("At least one size option is required.", "error");
      return;
    }
    setFormData((prev) => ({
      ...prev,
      sizes: prev.sizes.filter((s) => s !== sizeToRemove),
    }));
  };

  // Add Specification Detail
  const handleAddDetail = () => {
    const clean = sanitizeText(newDetailText, 300);
    if (!clean) return;
    setFormData((prev) => ({
      ...prev,
      details: [...prev.details, clean],
    }));
    setNewDetailText("");
  };

  // Remove Specification Detail
  const handleRemoveDetail = (index) => {
    setFormData((prev) => ({
      ...prev,
      details: prev.details.filter((_, idx) => idx !== index),
    }));
  };

  // Submit Save
  const handleSave = async (e) => {
    e.preventDefault();

    if (!isAdminLoggedIn) {
      showToast("Unauthorized: Admin privileges required.", "error");
      return;
    }

    if (!formData.name.trim()) {
      showToast("Please enter a product name.", "error");
      return;
    }

    if (formData.images.length === 0) {
      showToast("Please add at least one product photo.", "error");
      return;
    }

    const payload = {
      ...formData,
      name: sanitizeText(formData.name),
      price: sanitizePrice(formData.price),
      originalPrice: sanitizePrice(formData.originalPrice || formData.price),
      stockQuantity: sanitizeStock(formData.stockQuantity),
      badge: formData.badge === "None" ? "" : sanitizeText(formData.badge),
      description: sanitizeText(formData.description),
      details: Array.isArray(formData.details) ? formData.details.map(sanitizeText) : [],
    };

    if (isEditing) {
      const res = await updateProduct(editingProduct.id, payload);
      if (res && res.success) {
        showToast(`Updated "${payload.name}" successfully!`);
        handleClose();
      } else {
        showToast(res?.error || "Failed to update piece.", "error");
      }
    } else {
      const res = await addProduct(payload);
      if (res && res.success) {
        showToast(`Added new piece "${payload.name}" to Atelier!`);
        handleClose();
      } else {
        showToast(res?.error || "Failed to add piece.", "error");
      }
    }
  };

  // Handle Delete
  const handleDelete = async () => {
    if (!editingProduct) return;
    const name = editingProduct.name;
    const res = await deleteProduct(editingProduct.id);
    if (res?.success) {
      showToast(`Deleted "${name}" from collection.`);
      handleClose();
    } else {
      showToast(res?.error || "Failed to delete piece.", "error");
    }
  };

  // Computed availability for preview
  const isSoldOut =
    formData.availabilityMode === "force_sold_out"
      ? true
      : formData.availabilityMode === "force_in_stock"
      ? false
      : Number(formData.stockQuantity) <= 0;

  const discountPercent =
    formData.originalPrice > formData.price
      ? Math.round(((formData.originalPrice - formData.price) / formData.originalPrice) * 100)
      : 0;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-2 sm:p-4 md:p-6 bg-noir-950/75 backdrop-blur-sm">
      <div className="relative bg-sand-50 w-full max-w-4xl shadow-2xl border border-sand-200 overflow-hidden my-auto max-h-[92vh] flex flex-col animate-scale-up">
        {/* Header */}
        <div className="px-5 py-4 bg-sand-100 border-b border-sand-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-noir-950 text-gold-400 flex items-center justify-center font-serif text-sm font-semibold">
              ✦
            </div>
            <div>
              <h3 className="font-serif text-lg sm:text-xl text-noir-950 font-normal">
                {isEditing ? `Edit Piece: ${formData.name || "Jewellery"}` : "Add New Jewellery Piece"}
              </h3>
              <p className="text-[11px] text-stone-500 font-light">
                {isEditing
                  ? "Update photos, prices, inventory count, and sold-out rules"
                  : "Create and publish a new luxury piece directly to your live store"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-sand-200/70 hover:bg-noir-950 hover:text-sand-50 flex items-center justify-center text-noir-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6">
          <form id="product-editor-form" onSubmit={handleSave} className="space-y-6">
            {/* Top Grid: Basic Info & Live Preview side-by-side on larger screens */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Form Fields Column */}
              <div className="lg:col-span-7 space-y-5">
                {/* Product Name */}
                <div>
                  <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium mb-1.5">
                    Jewellery Piece Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. The Celestia Solitaire Pendant"
                    className="w-full bg-white border border-sand-200 px-3.5 py-2.5 text-sm text-noir-950 font-light focus:outline-none focus:border-gold-500 shadow-sm"
                  />
                </div>

                {/* Category & Badge */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium mb-1.5">
                      Category <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full bg-white border border-sand-200 px-3 py-2.5 text-xs text-noir-950 font-light focus:outline-none focus:border-gold-500"
                    >
                      {CATEGORY_OPTIONS.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium mb-1.5">
                      Highlight Badge
                    </label>
                    <select
                      value={formData.badge}
                      onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                      className="w-full bg-white border border-sand-200 px-3 py-2.5 text-xs text-noir-950 font-light focus:outline-none focus:border-gold-500"
                    >
                      {BADGE_OPTIONS.map((badge) => (
                        <option key={badge} value={badge}>
                          {badge}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Pricing & Discounts */}
                <div className="p-4 bg-sand-100/60 border border-sand-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider text-noir-900 font-medium">
                      Pricing & Valuation
                    </span>
                    {discountPercent > 0 && (
                      <span className="text-[10px] font-sans font-medium text-emerald-700 bg-emerald-100 px-2 py-0.5">
                        {discountPercent}% OFF Customer Benefit
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] text-stone-600 mb-1">
                        Selling Price (₹) <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-stone-400 text-xs">₹</span>
                        <input
                          type="number"
                          min="0"
                          required
                          value={formData.price}
                          onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                          className="w-full bg-white border border-sand-200 pl-7 pr-3 py-2 text-sm text-noir-950 font-medium focus:outline-none focus:border-gold-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] text-stone-600 mb-1">
                        Original MRP (₹)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-stone-400 text-xs">₹</span>
                        <input
                          type="number"
                          min="0"
                          value={formData.originalPrice}
                          onChange={(e) =>
                            setFormData({ ...formData, originalPrice: Number(e.target.value) })
                          }
                          className="w-full bg-white border border-sand-200 pl-7 pr-3 py-2 text-sm text-stone-600 font-light focus:outline-none focus:border-gold-500"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Stock Quantity & Forced Availability (Key Requirement) */}
                <div className="p-4 bg-sand-100/70 border border-gold-300/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-gold-600" />
                      <span className="text-xs uppercase tracking-wider text-noir-900 font-medium">
                        Inventory & Availability Rules
                      </span>
                    </div>
                    <span
                      className={`text-[10px] uppercase tracking-wider px-2.5 py-0.5 font-medium border ${
                        isSoldOut
                          ? "bg-rose-100 text-rose-800 border-rose-300"
                          : "bg-emerald-100 text-emerald-800 border-emerald-300"
                      }`}
                    >
                      Live State: {isSoldOut ? "Sold Out" : "In Stock"}
                    </span>
                  </div>

                  {/* Stock counter */}
                  <div>
                    <label className="block text-[11px] text-stone-600 mb-1.5">
                      Stock Quantity (Units on hand)
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            stockQuantity: Math.max(0, Number(prev.stockQuantity) - 1),
                          }))
                        }
                        className="w-9 h-9 bg-white border border-sand-300 hover:bg-noir-950 hover:text-sand-50 flex items-center justify-center transition-colors text-noir-900 font-bold"
                        title="Decrease by 1"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>

                      <input
                        type="number"
                        min="0"
                        value={formData.stockQuantity}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            stockQuantity: Math.max(0, parseInt(e.target.value, 10) || 0),
                          })
                        }
                        className="w-24 text-center bg-white border border-sand-300 py-1.5 text-base font-semibold text-noir-950 focus:outline-none focus:border-gold-500"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            stockQuantity: Number(prev.stockQuantity) + 1,
                          }))
                        }
                        className="w-9 h-9 bg-white border border-sand-300 hover:bg-noir-950 hover:text-sand-50 flex items-center justify-center transition-colors text-noir-900 font-bold"
                        title="Increase by 1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex gap-1.5 ml-2">
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({ ...prev, stockQuantity: Number(prev.stockQuantity) + 5 }))
                          }
                          className="px-2 py-1 bg-white border border-sand-200 text-[10px] text-stone-600 hover:bg-sand-200"
                        >
                          +5
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({ ...prev, stockQuantity: Number(prev.stockQuantity) + 10 }))
                          }
                          className="px-2 py-1 bg-white border border-sand-200 text-[10px] text-stone-600 hover:bg-sand-200"
                        >
                          +10
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, stockQuantity: 0 }))}
                          className="px-2 py-1 bg-rose-50 border border-rose-200 text-[10px] text-rose-700 hover:bg-rose-100"
                        >
                          Set to 0
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Force Override Selector (Specific requirement: "Sold out sign ya availability ko change kr pae, Inventory se alag bhi, Agar forcefully krna ho to") */}
                  <div className="pt-2 border-t border-sand-200/90">
                    <label className="block text-[11px] text-noir-900 font-medium mb-1.5">
                      Force Availability Override (Independent of Stock Count):
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                      <label
                        className={`p-2.5 border cursor-pointer flex flex-col justify-between transition-colors ${
                          formData.availabilityMode === "auto"
                            ? "bg-noir-950 text-sand-50 border-noir-950 shadow-sm"
                            : "bg-white text-stone-700 border-sand-200 hover:border-gold-400"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-medium">
                          <input
                            type="radio"
                            name="availabilityMode"
                            value="auto"
                            checked={formData.availabilityMode === "auto"}
                            onChange={() => setFormData({ ...formData, availabilityMode: "auto" })}
                            className="sr-only"
                          />
                          <span>Automatic</span>
                        </div>
                        <span className="text-[10px] opacity-75 mt-1 block">
                          Stock &gt; 0 = In Stock
                          <br />
                          Stock 0 = Sold Out
                        </span>
                      </label>

                      <label
                        className={`p-2.5 border cursor-pointer flex flex-col justify-between transition-colors ${
                          formData.availabilityMode === "force_in_stock"
                            ? "bg-emerald-900 text-sand-50 border-emerald-900 shadow-sm"
                            : "bg-white text-stone-700 border-sand-200 hover:border-emerald-400"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-medium">
                          <input
                            type="radio"
                            name="availabilityMode"
                            value="force_in_stock"
                            checked={formData.availabilityMode === "force_in_stock"}
                            onChange={() => setFormData({ ...formData, availabilityMode: "force_in_stock" })}
                            className="sr-only"
                          />
                          <span>Force In Stock</span>
                        </div>
                        <span className="text-[10px] opacity-75 mt-1 block">
                          Always Available
                          <br />
                          (Ignore 0 inventory)
                        </span>
                      </label>

                      <label
                        className={`p-2.5 border cursor-pointer flex flex-col justify-between transition-colors ${
                          formData.availabilityMode === "force_sold_out"
                            ? "bg-rose-950 text-sand-50 border-rose-950 shadow-sm"
                            : "bg-white text-stone-700 border-sand-200 hover:border-rose-400"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-medium">
                          <input
                            type="radio"
                            name="availabilityMode"
                            value="force_sold_out"
                            checked={formData.availabilityMode === "force_sold_out"}
                            onChange={() => setFormData({ ...formData, availabilityMode: "force_sold_out" })}
                            className="sr-only"
                          />
                          <span>Force Sold Out</span>
                        </div>
                        <span className="text-[10px] opacity-75 mt-1 block">
                          Always Sold Out
                          <br />
                          (Blur & Bespoke CTA)
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Card Preview */}
              <div className="lg:col-span-5 bg-sand-100/60 p-4 border border-sand-200 flex flex-col">
                <span className="text-[10px] uppercase tracking-widest text-stone-500 font-medium block mb-2">
                  Live Customer Preview
                </span>

                <div className="bg-sand-50 border border-sand-200 p-3 shadow-md flex-1 flex flex-col justify-between">
                  <div className="relative aspect-[4/5] bg-sand-200 overflow-hidden mb-3">
                    {formData.images[0] ? (
                      <img
                        src={formData.images[0]}
                        alt="Preview"
                        className={`w-full h-full object-cover transition-all ${
                          isSoldOut ? "filter blur-[2.5px] opacity-75 grayscale-[25%]" : ""
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stone-400 text-xs">
                        No photo selected
                      </div>
                    )}

                    {/* Sold out overlay */}
                    {isSoldOut && (
                      <div className="absolute inset-0 bg-noir-950/30 backdrop-blur-[1px] flex flex-col items-center justify-center p-2 text-center">
                        <span className="bg-noir-950/90 text-sand-50 text-[10px] uppercase tracking-[0.25em] px-3 py-1 font-light border border-white/20">
                          Sold Out
                        </span>
                        <span className="text-[8px] text-gold-300 mt-1 font-light tracking-wider bg-black/60 px-2 py-0.5">
                          Made-to-Order on Request
                        </span>
                      </div>
                    )}

                    {/* Badge */}
                    {!isSoldOut && formData.badge && formData.badge !== "None" && (
                      <div className="absolute top-2 left-2 z-10">
                        <span className="bg-noir-950/85 text-sand-50 text-[8px] uppercase tracking-widest px-2 py-0.5 font-light">
                          {formData.badge}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-stone-400 block mb-0.5">
                      {formData.category} • {formData.metals[0] || "18K Gold"}
                    </span>
                    <h4 className="font-serif text-sm text-noir-950 font-medium truncate">
                      {formData.name || "Untitled Piece"}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-semibold text-noir-950">₹{formData.price}</span>
                      {formData.originalPrice > formData.price && (
                        <span className="text-[10px] text-stone-400 line-through">
                          ₹{formData.originalPrice}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-sand-200 flex items-center justify-between text-[10px] text-stone-500">
                    <span>
                      Inventory: <strong>{formData.stockQuantity} units</strong>
                    </span>
                    <span className={isSoldOut ? "text-rose-600 font-medium" : "text-emerald-700 font-medium"}>
                      {isSoldOut ? "● Out of Stock" : "● Available"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Photos Management Section (Key requirement: "Photos change kr pae") */}
            <div className="p-4 sm:p-5 bg-white border border-sand-200 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs uppercase tracking-wider text-noir-900 font-medium flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-gold-600" />
                    <span>Product Photo Gallery ({formData.images.length} Photos)</span>
                  </h4>
                  <p className="text-[11px] text-stone-500 font-light mt-0.5">
                    Upload photos directly from your phone/computer, or paste high-res image URLs.
                  </p>
                </div>

                <div className="flex gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                    id="photo-upload-input"
                  />
                  <label
                    htmlFor="photo-upload-input"
                    className="cursor-pointer bg-noir-950 text-sand-50 hover:bg-gold-600 px-3 py-1.5 text-xs uppercase tracking-wider font-light flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Device Photo</span>
                  </label>
                </div>
              </div>

              {/* URL Input Form */}
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="Paste direct image URL (https://...)"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  className="flex-1 bg-sand-50 border border-sand-200 px-3 py-1.5 text-xs text-noir-900 font-light focus:outline-none focus:border-gold-500"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="bg-sand-200 text-noir-900 hover:bg-noir-950 hover:text-sand-50 px-3 py-1.5 text-xs uppercase tracking-wider transition-colors"
                >
                  Add URL
                </button>
              </div>

              {/* Photo Thumbnails */}
              {formData.images.length === 0 ? (
                <div className="p-8 border-2 border-dashed border-sand-200 text-center text-xs text-stone-400">
                  No images added yet. Click "Upload Device Photo" or select a preset below.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                  {formData.images.map((img, idx) => (
                    <div
                      key={idx}
                      className={`group relative aspect-[4/5] bg-sand-100 border overflow-hidden ${
                        idx === 0 ? "border-gold-500 ring-2 ring-gold-400/40" : "border-sand-200"
                      }`}
                    >
                      <img src={img} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />

                      {/* Cover label on first image */}
                      {idx === 0 && (
                        <span className="absolute top-1.5 left-1.5 bg-gold-600 text-sand-50 text-[8px] uppercase tracking-wider px-1.5 py-0.5 font-medium shadow-sm">
                          Cover Photo
                        </span>
                      )}

                      {/* Overlay action buttons */}
                      <div className="absolute inset-0 bg-noir-950/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-1.5">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(idx)}
                            className="p-1 bg-rose-600 text-white hover:bg-rose-700 transition-colors"
                            title="Delete Photo"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>

                        {idx !== 0 && (
                          <button
                            type="button"
                            onClick={() => handleSetPrimaryImage(idx)}
                            className="bg-sand-50/90 text-noir-900 hover:bg-gold-500 hover:text-white text-[9px] uppercase tracking-wider py-1 font-medium transition-colors text-center w-full"
                          >
                            Set Cover
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Preset Photos (Convenience for testing) */}
              <div className="pt-2 border-t border-sand-100">
                <span className="text-[10px] uppercase tracking-wider text-stone-400 block mb-1.5">
                  Or pick from curated studio presets:
                </span>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_PHOTO_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleAddPresetPhoto(preset.url)}
                      className="px-2.5 py-1 bg-sand-100 hover:bg-sand-200 text-stone-700 text-[11px] font-light flex items-center gap-1.5 transition-colors border border-sand-200"
                    >
                      <Plus className="w-3 h-3 text-gold-600" />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Metals & Sizing Options */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Metals */}
              <div className="p-4 bg-white border border-sand-200 space-y-2.5">
                <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium">
                  Precious Metal Finishes
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_METALS.map((metal) => {
                    const isSelected = formData.metals.includes(metal);
                    return (
                      <button
                        key={metal}
                        type="button"
                        onClick={() => handleToggleMetal(metal)}
                        className={`px-2.5 py-1 text-[11px] transition-colors border ${
                          isSelected
                            ? "bg-noir-950 text-sand-50 border-noir-950 font-medium"
                            : "bg-sand-50 text-stone-600 border-sand-200 hover:bg-sand-100"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 inline mr-1" />}
                        {metal}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-2">
                  <input
                    type="text"
                    placeholder="Add custom metal finish..."
                    value={newCustomMetal}
                    onChange={(e) => setNewCustomMetal(e.target.value)}
                    className="flex-1 bg-sand-50 border border-sand-200 px-2.5 py-1 text-xs text-noir-900 font-light"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomMetal}
                    className="bg-sand-200 hover:bg-noir-950 hover:text-sand-50 px-2.5 py-1 text-xs uppercase"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Sizes */}
              <div className="p-4 bg-white border border-sand-200 space-y-2.5">
                <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium">
                  Available Sizes / Dimensions
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {formData.sizes.map((size) => (
                    <span
                      key={size}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] bg-sand-100 border border-sand-200 text-noir-900"
                    >
                      <span>{size}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSize(size)}
                        className="text-stone-400 hover:text-rose-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex gap-2 pt-2">
                  <input
                    type="text"
                    placeholder="e.g. US 9, 16 Inch, Small..."
                    value={newCustomSize}
                    onChange={(e) => setNewCustomSize(e.target.value)}
                    className="flex-1 bg-sand-50 border border-sand-200 px-2.5 py-1 text-xs text-noir-900 font-light"
                  />
                  <button
                    type="button"
                    onClick={handleAddSize}
                    className="bg-sand-200 hover:bg-noir-950 hover:text-sand-50 px-2.5 py-1 text-xs uppercase"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            {/* Description & Craftsmanship Details */}
            <div className="p-4 bg-white border border-sand-200 space-y-3">
              <div>
                <label className="block text-xs uppercase tracking-wider text-noir-900 font-medium mb-1.5">
                  Editorial Brand Description
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the aesthetic, inspiration, and drape of this piece..."
                  className="w-full bg-sand-50 border border-sand-200 p-3 text-xs text-noir-950 font-light focus:outline-none focus:border-gold-500"
                />
              </div>

              {/* Craft Specifications */}
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-stone-600 font-medium mb-1.5">
                  Craft Specifications (Bullet Points)
                </label>
                <div className="space-y-1.5 mb-2">
                  {formData.details.map((detail, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 p-2 bg-sand-50 border border-sand-200 text-xs text-stone-700"
                    >
                      <span className="flex-1 truncate">• {detail}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveDetail(idx)}
                        className="text-stone-400 hover:text-rose-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. Core: Solid 925 Recycled Sterling Silver..."
                    value={newDetailText}
                    onChange={(e) => setNewDetailText(e.target.value)}
                    className="flex-1 bg-sand-50 border border-sand-200 px-3 py-1.5 text-xs text-noir-900 font-light"
                  />
                  <button
                    type="button"
                    onClick={handleAddDetail}
                    className="bg-sand-200 hover:bg-noir-950 hover:text-sand-50 px-3 py-1.5 text-xs uppercase"
                  >
                    Add Bullet
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 bg-sand-100 border-t border-sand-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            {isEditing && (
              <>
                {!showDeleteConfirm ? (
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(true)}
                    className="text-rose-700 hover:text-rose-900 text-xs uppercase tracking-wider flex items-center gap-1.5 font-medium transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Piece</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-rose-700 font-medium">Confirm deletion?</span>
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="bg-rose-700 hover:bg-rose-800 text-white text-xs px-2.5 py-1 uppercase"
                    >
                      Yes, Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(false)}
                      className="bg-sand-200 text-stone-700 text-xs px-2.5 py-1 uppercase"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 text-xs uppercase tracking-wider text-stone-700 hover:text-noir-950 font-light transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="product-editor-form"
              className="bg-noir-950 text-sand-50 hover:bg-gold-600 px-6 py-2.5 text-xs uppercase tracking-widest font-light transition-colors shadow-md flex items-center gap-2"
            >
              <Check className="w-4 h-4 text-gold-400" />
              <span>{isEditing ? "Save & Publish Changes" : "Create & Publish Piece"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
