import React from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { useCart } from "../../context/CartContext";

export default function Toast() {
  const { toast } = useCart();

  if (!toast) return null;

  return (
    <div className="fixed bottom-20 sm:bottom-8 right-4 left-4 sm:left-auto sm:right-8 z-50 flex items-center justify-center pointer-events-none animate-slide-up">
      <div className="bg-noir-900/95 backdrop-blur-md text-sand-50 px-5 py-3.5 rounded-full shadow-2xl flex items-center gap-3 border border-gold-400/30 max-w-md w-full sm:w-auto pointer-events-auto">
        {toast.type === "error" ? (
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-gold-400 shrink-0" />
        )}
        <span className="text-xs sm:text-sm font-light tracking-wide truncate">
          {toast.message}
        </span>
      </div>
    </div>
  );
}

