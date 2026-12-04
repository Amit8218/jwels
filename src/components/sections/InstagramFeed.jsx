import React from "react";
import { ShoppingBag, ArrowUpRight } from "lucide-react";
import { InstagramIcon } from "../common/Icons";
import { INSTAGRAM_POSTS } from "../../data/products";
import { useCart } from "../../context/CartContext";
import { useProducts } from "../../context/ProductContext";
import { formatInlineBrandText } from "../../utils/security";

export default function InstagramFeed() {
  const { setQuickViewProduct } = useCart();
  const { products, storeSettings } = useProducts();
  const brandName = formatInlineBrandText(storeSettings?.brandName, "AURA");
  const socialSlug = brandName.toLowerCase().replace(/[^a-z0-9]+/g, "") || "aura";
  const socialHandle = `@${socialSlug}`;

  const handlePostClick = (productId) => {
    const product = products.find((p) => p.id === productId);
    if (product) {
      setQuickViewProduct(product);
    }
  };

  return (
    <section className="py-16 sm:py-20 bg-sand-50 border-t border-sand-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-12 gap-4">
          <div>
            <span className="text-[10px] uppercase tracking-widest text-gold-600 font-medium block mb-1">
              Social Editorial
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-noir-950 font-light">
              As Seen On Instagram
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 font-light mt-1">
              Tag {socialHandle} to be featured on our community gallery.
            </p>
          </div>

          <a
            href="https://instagram.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-noir-900 hover:text-gold-600 font-light transition-colors self-start sm:self-auto border-b border-noir-900 hover:border-gold-600 pb-0.5"
          >
            <InstagramIcon className="w-3.5 h-3.5" />
            <span>Follow {socialHandle}</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
        </div>

        {/* 4-Column Instagram Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {INSTAGRAM_POSTS.map((post) => (
            <div
              key={post.id}
              onClick={() => handlePostClick(post.productId)}
              className="group relative aspect-square bg-sand-200 overflow-hidden cursor-pointer shadow-sm"
            >
              <img
                src={post.image}
                alt={post.caption}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
              />

              {/* Hover / Tap Overlay */}
              <div className="absolute inset-0 bg-noir-950/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-4 text-sand-50">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-serif italic text-gold-300">
                    {post.handle}
                  </span>
                  <InstagramIcon className="w-3.5 h-3.5" />
                </div>

                <div>
                  <p className="text-[11px] font-light line-clamp-2 text-sand-200 mb-2">
                    "{post.caption}"
                  </p>
                  <div className="bg-sand-50 text-noir-950 px-2.5 py-1.5 text-[10px] uppercase tracking-wider font-medium flex items-center justify-between">
                    <span className="truncate">{post.productName}</span>
                    <span className="font-serif">₹{post.price}</span>
                  </div>
                </div>
              </div>

              {/* Instagram Icon Badge */}
              <div className="absolute top-2.5 right-2.5 bg-noir-950/40 backdrop-blur-sm text-white p-1 rounded-full group-hover:opacity-0 transition-opacity">
                <ShoppingBag className="w-3 h-3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
