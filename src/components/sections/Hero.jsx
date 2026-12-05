import React from "react";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-sand-50 border-b border-sand-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-4 text-center">
        <h1 className="font-serif text-lg sm:text-2xl lg:text-3xl text-noir-950 font-light tracking-tight">
          Quiet Luxury.{" "}
          <span className="italic font-normal gold-gradient-text">
            Modern Heirlooms.
          </span>
        </h1>
      </div>
    </section>
  );
}

