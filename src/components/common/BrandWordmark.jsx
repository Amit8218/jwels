import React from "react";
import { DEFAULT_STORE_SETTINGS } from "../../utils/security";

/**
 * Shared brand logo + wordmark renderer used across Navbar, Mobile Drawer, Footer,
 * and Admin Branding Live Previews. Preserves exact casing (capital & small letters),
 * multi-line breaks, and leading spaces entered in Store Branding settings.
 */
export default function BrandWordmark({
  brandName = DEFAULT_STORE_SETTINGS.brandName,
  brandSubtitle = DEFAULT_STORE_SETTINGS.brandSubtitle,
  logoUrl = DEFAULT_STORE_SETTINGS.logoUrl,
  variant = "header",
}) {
  const rawName = (brandName || DEFAULT_STORE_SETTINGS.brandName).replace(/\r\n?/g, "\n");
  const lines = rawName.split("\n");
  const lineCount = lines.length;
  const maxLineLen = Math.max(...lines.map((l) => l.trim().length), 0);
  const inlineAlt = rawName.replace(/\s+/g, " ").trim() || "Brand Logo";

  const isDark = variant === "footer" || variant === "previewDark";
  const isCompact = variant === "drawer" || variant === "previewLight" || variant === "previewDark";

  let nameClasses = "";
  if (variant === "header") {
    if (lineCount >= 3) {
      nameClasses = "text-[15px] sm:text-xl lg:text-2xl tracking-[0.09em] sm:tracking-[0.12em] leading-[1.12]";
    } else if (lineCount === 2) {
      nameClasses = "text-base sm:text-2xl lg:text-[26px] tracking-[0.09em] sm:tracking-[0.14em] leading-[1.15]";
    } else if (maxLineLen > 9) {
      nameClasses = "text-base sm:text-2xl lg:text-3xl tracking-[0.08em] sm:tracking-[0.14em] leading-tight";
    } else {
      nameClasses = "text-xl sm:text-3xl lg:text-4xl tracking-[0.16em] sm:tracking-[0.22em] leading-none";
    }
  } else if (variant === "footer") {
    if (lineCount >= 3) {
      nameClasses = "text-sm sm:text-lg tracking-[0.08em] leading-[1.15]";
    } else if (lineCount === 2 || maxLineLen > 9) {
      nameClasses = "text-base sm:text-xl tracking-[0.1em] leading-tight";
    } else {
      nameClasses = "text-xl sm:text-2xl tracking-[0.16em] leading-none";
    }
  } else {
    // drawer & admin previews
    if (lineCount >= 3) {
      nameClasses = "text-xs sm:text-sm tracking-[0.08em] leading-[1.15]";
    } else if (lineCount === 2 || maxLineLen > 9) {
      nameClasses = "text-sm sm:text-base tracking-[0.1em] leading-tight";
    } else {
      nameClasses = "text-lg sm:text-2xl tracking-[0.16em] leading-none";
    }
  }

  let logoClasses = "";
  if (variant === "header") {
    logoClasses =
      "h-20 sm:h-24 lg:h-28 w-auto max-w-[200px] rounded-2xl object-contain contrast-[1.06] shadow-md ring-1 ring-noir-950/20 shrink-0";
  } else if (variant === "footer") {
    logoClasses =
      "h-20 sm:h-24 w-auto max-w-[200px] rounded-2xl object-contain contrast-[1.06] shrink-0 ring-1 ring-white/25 shadow-md";
  } else if (isDark) {
    logoClasses =
      "h-16 sm:h-20 w-auto max-w-[160px] rounded-2xl object-contain contrast-[1.06] ring-1 ring-white/25 shadow-md shrink-0";
  } else {
    logoClasses =
      "h-16 sm:h-20 w-auto max-w-[160px] rounded-2xl object-contain contrast-[1.06] shadow-md ring-1 ring-noir-950/20 shrink-0";
  }

  const textColor = isDark
    ? "text-sand-50"
    : variant === "header"
    ? "text-noir-950 group-hover:text-gold-600 transition-colors"
    : "text-noir-950";

  const subtitleColor = isDark
    ? "text-gold-400"
    : variant === "header"
    ? "text-stone-500 group-hover:text-gold-600 transition-colors"
    : "text-stone-500";

  const subtitleSpacing =
    isCompact || lineCount >= 2 || maxLineLen > 9
      ? "text-[8px] sm:text-[9px] tracking-[0.2em] sm:tracking-[0.26em]"
      : "text-[8px] sm:text-[10px] tracking-[0.3em] sm:tracking-[0.38em]";

  return (
    <div className={`inline-flex items-center ${logoUrl ? "gap-2.5 sm:gap-3.5" : "justify-center"}`}>
      {logoUrl && <img src={logoUrl} alt={inlineAlt} className={logoClasses} />}
      <div className={logoUrl ? "text-left min-w-0" : "text-center"}>
        <span
          className={`font-serif font-normal whitespace-pre-wrap text-left inline-block ${textColor} ${nameClasses}`}
        >
          {rawName}
        </span>
        {brandSubtitle && (
          <span
            className={`block whitespace-pre-wrap font-sans mt-1 ${subtitleColor} ${subtitleSpacing}`}
          >
            {brandSubtitle}
          </span>
        )}
      </div>
    </div>
  );
}
