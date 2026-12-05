import React, { useState } from "react";
import { X, Ruler, HelpCircle, MessageCircle, Sparkles } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { useProducts } from "../../context/ProductContext";
import { useAuth } from "../../context/AuthContext";
import { resolveStoreBrand, buildWhatsAppUrl } from "../../utils/security";

const RING_SIZES = [
  { us: "US 5", indian: "Size 9-10", diameter: 15.7, circumference: 49.3 },
  { us: "US 6", indian: "Size 11-12", diameter: 16.5, circumference: 51.9 },
  { us: "US 7", indian: "Size 13-14", diameter: 17.3, circumference: 54.4 },
  { us: "US 8", indian: "Size 15-16", diameter: 18.1, circumference: 57.0 },
  { us: "US 9", indian: "Size 17-18", diameter: 18.9, circumference: 59.5 },
  { us: "US 10", indian: "Size 19-20", diameter: 19.8, circumference: 62.1 },
];

export default function RingSizeGuideModal() {
  const { isRingGuideOpen, setIsRingGuideOpen } = useCart();
  const { storeSettings } = useProducts();
  const { currentUser } = useAuth();
  const { brandName, fullBrand, recipientName } = resolveStoreBrand(storeSettings);
  const [activeTab, setActiveTab] = useState("chart"); // 'chart' | 'calculator'
  const [measuredMm, setMeasuredMm] = useState(16.5);

  if (!isRingGuideOpen) return null;

  // Closest size calculator
  const closestSize = RING_SIZES.reduce((prev, curr) =>
    Math.abs(curr.diameter - measuredMm) < Math.abs(prev.diameter - measuredMm) ? curr : prev
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-6">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-noir-950/75 backdrop-blur-sm transition-opacity"
        onClick={() => setIsRingGuideOpen(false)}
      />

      {/* Modal */}
      <div className="relative bg-sand-50 w-full max-w-2xl shadow-2xl z-10 border border-sand-200 overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-sand-200">
          <div>
            <span className="text-[10px] uppercase tracking-widest text-gold-600 font-medium block">
              {brandName} Fit Guide
            </span>
            <h3 className="font-serif text-xl text-noir-950 font-normal">
              Ring Sizing & Fit Assurance
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setIsRingGuideOpen(false)}
            className="p-1.5 text-noir-800 hover:text-gold-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-sand-200 bg-sand-100/50">
          <button
            onClick={() => setActiveTab("chart")}
            className={`flex-1 py-3 text-xs uppercase tracking-widest font-light transition-all ${
              activeTab === "chart"
                ? "border-b-2 border-noir-950 font-medium text-noir-950 bg-sand-50"
                : "text-stone-600 hover:text-noir-900"
            }`}
          >
            Sizing Chart
          </button>
          <button
            onClick={() => setActiveTab("calculator")}
            className={`flex-1 py-3 text-xs uppercase tracking-widest font-light transition-all ${
              activeTab === "calculator"
                ? "border-b-2 border-noir-950 font-medium text-noir-950 bg-sand-50"
                : "text-stone-600 hover:text-noir-900"
            }`}
          >
            Diameter Matcher
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[70vh] overflow-y-auto space-y-6">
          {activeTab === "chart" ? (
            <div>
              <p className="text-xs text-stone-600 font-light leading-relaxed mb-4">
                All {fullBrand} rings adhere to international standard measurements. If you are in-between sizes, we recommend sizing up for wide band rings, or choosing your true size for delicate stacking bands.
              </p>

              {/* Table */}
              <div className="overflow-x-auto border border-sand-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-sand-100/80 text-[10px] uppercase tracking-widest text-noir-900 border-b border-sand-200">
                    <tr>
                      <th className="py-2.5 px-3">US Size</th>
                      <th className="py-2.5 px-3">India / UK</th>
                      <th className="py-2.5 px-3">Inner Diameter (mm)</th>
                      <th className="py-2.5 px-3">Circumference (mm)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand-200/60 font-light text-stone-700">
                    {RING_SIZES.map((sz) => (
                      <tr key={sz.us} className="hover:bg-sand-100/40">
                        <td className="py-2.5 px-3 font-medium text-noir-900">{sz.us}</td>
                        <td className="py-2.5 px-3">{sz.indian}</td>
                        <td className="py-2.5 px-3">{sz.diameter} mm</td>
                        <td className="py-2.5 px-3">{sz.circumference} mm</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Measuring Advice */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 text-xs text-stone-600 font-light">
                <div className="p-4 bg-sand-100/60 border border-sand-200/80">
                  <strong className="text-noir-900 block font-medium mb-1">
                    Option 1: Existing Ring
                  </strong>
                  Place your best-fitting ring over a ruler and measure the inside edge from end to end in millimeters.
                </div>
                <div className="p-4 bg-sand-100/60 border border-sand-200/80">
                  <strong className="text-noir-900 block font-medium mb-1">
                    Option 2: Paper Strip
                  </strong>
                  Wrap a snug strip of paper around your knuckle, mark the overlap with a fine pen, and measure flat against a ruler.
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <p className="text-xs text-stone-600 font-light">
                Use the slider below to match the millimeter diameter of an existing ring:
              </p>

              {/* Interactive Slider */}
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-light text-stone-500">Inside Diameter:</span>
                  <span className="font-serif text-lg font-medium text-noir-950">
                    {measuredMm.toFixed(1)} mm
                  </span>
                </div>
                <input
                  type="range"
                  min="15.0"
                  max="21.0"
                  step="0.1"
                  value={measuredMm}
                  onChange={(e) => setMeasuredMm(parseFloat(e.target.value))}
                  className="w-full accent-noir-950 cursor-pointer"
                />
              </div>

              {/* Dynamic Ring Visualization Circle */}
              <div className="flex flex-col items-center justify-center py-6 bg-sand-100/50 border border-sand-200">
                <div
                  className="rounded-full border-2 border-gold-500 transition-all duration-150 flex items-center justify-center bg-sand-50"
                  style={{
                    width: `${measuredMm * 4.8}px`,
                    height: `${measuredMm * 4.8}px`,
                  }}
                >
                  <span className="text-[10px] text-stone-400 font-sans">
                    {measuredMm.toFixed(1)}mm
                  </span>
                </div>
                <p className="text-[10px] text-stone-500 mt-3 font-light">
                  (Scaled visual representation)
                </p>
              </div>

              {/* Recommended Size Box */}
              <div className="p-4 bg-gold-100/60 border border-gold-300 text-center">
                <span className="text-[10px] uppercase tracking-widest text-gold-700 font-medium block">
                  Recommended Fit
                </span>
                <p className="font-serif text-2xl text-noir-950 mt-1">
                  {closestSize.us} <span className="text-sm font-sans font-light">({closestSize.indian})</span>
                </p>
                <p className="text-[11px] text-stone-600 font-light mt-1">
                  Circumference: ~{closestSize.circumference}mm
                </p>
              </div>
            </div>
          )}

          {/* Need help? WhatsApp */}
          <div className="pt-4 border-t border-sand-200 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-stone-600 font-light">
              <HelpCircle className="w-4 h-4 text-gold-600 shrink-0" />
              <span>Still uncertain? We offer free doorstep size exchanges.</span>
            </div>
            <a
              href={buildWhatsAppUrl(
                storeSettings,
                `Hello ${recipientName}, I'd like help confirming my ring size` +
                  (currentUser?.name ? `\nCustomer: ${currentUser.name}` : "")
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs uppercase tracking-wider text-noir-900 hover:text-gold-600 flex items-center gap-1 font-medium whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
              <span>Ask Our Concierge</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

