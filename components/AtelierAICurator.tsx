// components/AtelierAICurator.tsx
// Client component that provides an interactive AI-powered styling curator and customer assistant.
// Offers context-aware answers regarding product pricing, stock availability, styling pairings,
// care guidelines, and shipping terms. Features interactive in-chat recommendation cards
// with quick add-to-bag capabilities and session storage persistence for conversations.
// Fully white-labeled to dynamically resolve the store brand name across custom domains.

"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { Sparkles, Send, X, ShoppingBag, Check, RotateCcw } from "lucide-react";
import type { Product, Variant } from "@/types/ecommerce";
import { useProducts } from "@/context/ProductsContext";
import { useCart } from "@/context/CartContext";
import { useFeedback } from "@/context/FeedbackContext";
import { useTranslation } from "@/context/LanguageContext";
import SmartImage from "@/components/ui/SmartImage";

interface AtelierAICuratorProps {
  product: Product;
  allProducts: Product[];
  showStickyBar?: boolean;
  activeVariant?: Variant | null;
}

interface RecommendedProductItem {
  id: number;
  title: string;
  price: number;
  image: string;
  category: string;
}

interface Message {
  id: string;
  sender: "user" | "curator";
  text: string;
  timestamp: string;
  recommendations?: RecommendedProductItem[];
}

// Generates an automated, context-aware styling response based on customer inquiry.
// Supports dynamic brand name resolution, pricing, stock levels, outfit pairings, and care.
const generateCuratorResponse = (
  query: string,
  product: Product,
  allProducts: Product[],
  currency: string,
  brandName: string = "Atelier",
  t: (path: string, fallback?: string) => string,
  activeVariant?: Variant | null,
  freeShippingThreshold: number = 150,
  promoCode: string = "WELCOME10"
): { text: string; recommendations?: RecommendedProductItem[] } => {
  const q = query.toLowerCase();

  // Pricing and installment plans
  if (q.includes("price") || q.includes("cost") || q.includes("how much") || q.includes("installment") || q.includes("দাম") || q.includes("মূল্য") || q.includes("কিস্তি") || q.includes("السعر") || q.includes("الأقساط")) {
    const displayPrice = activeVariant?.price || product.price;
    const displayOldPrice = activeVariant?.oldPrice || product.oldPrice;
    const hasDiscount = displayOldPrice && displayOldPrice > displayPrice;
    return {
      text: t("ai.resp.price", 'The current reserve price for "{title}" is {price}.')
        .replace("{title}", product.title)
        .replace("{price}", `${currency}${displayPrice.toLocaleString()}`) +
        (hasDiscount
          ? ` ${t("ai.resp.discounted", "(Discounted from {price})").replace("{price}", `${currency}${displayOldPrice?.toLocaleString()}`)}`
          : "") +
        ` ${t("ai.resp.splitPayments", "You can also opt for split payments at checkout.")}`,
      recommendations: [
        {
          id: product.id,
          title: product.title,
          price: displayPrice,
          image: product.image,
          category: product.category,
        }
      ]
    };
  }

  // Stock availability
  if (q.includes("stock") || q.includes("available") || q.includes("left") || q.includes("in stock") || q.includes("স্টক") || q.includes("متوفر") || q.includes("متاح")) {
    const rawStock = activeVariant?.stock ?? product.variants?.[0]?.stock;
    const stock = typeof rawStock === "number"
      ? rawStock
      : (typeof rawStock === "string" && rawStock !== "" && !Number.isNaN(Number(rawStock)) ? Number(rawStock) : null);

    if (stock === null) {
      // Stock data is missing or malformed — answer honestly instead of
      // inventing a piece count.
      return {
        text: t("ai.resp.inStockGeneric", '"{title}" is currently available. Our concierge will confirm exact availability for your preferred configuration.')
          .replace("{title}", product.title),
        recommendations: [
          {
            id: product.id,
            title: product.title,
            price: activeVariant?.price || product.price,
            image: product.image,
            category: product.category,
          }
        ]
      };
    }

    return {
      text: stock > 0
        ? t("ai.resp.inStock", 'Good news! "{title}" is currently in stock with {stock} pieces available in this configuration.')
            .replace("{title}", product.title)
            .replace("{stock}", String(stock))
        : t("ai.resp.outOfStock", 'The "{title}" is currently fully reserved. You can click \'Notify Me When Available\' to join our priority waitlist.')
            .replace("{title}", product.title),
      recommendations: stock > 0 ? [
        {
          id: product.id,
          title: product.title,
          price: product.price,
          image: product.image,
          category: product.category,
        }
      ] : undefined
    };
  }

  // Coupons and discounts
  if (q.includes("coupon") || q.includes("discount") || q.includes("offer") || q.includes("promo") || q.includes("কুপন") || q.includes("ডিসকাউন্ট") || q.includes("অফার") || q.includes("ছাড়") || q.includes("كوبون") || q.includes("خصم")) {
    return {
      text: t("ai.resp.coupon", "You can claim 10% off your initial order by subscribing to our VIP Circle newsletter at the bottom of the page, or use code {code} at checkout summary!")
        .replace("{code}", promoCode)
    };
  }

  // Styling advice and outfit pairings
  if (q.includes("style") || q.includes("wear") || q.includes("match") || q.includes("outfit") || q.includes("look") || q.includes("স্টাইল") || q.includes("ম্যাচ") || q.includes("পোশাক") || q.includes("أنسق") || q.includes("ستايل")) {
    let matchingCategories: string[] = [];
    if (product.category === "Sneakers") matchingCategories = ["Fashion", "Apparel", "Travel Bags", "Timepieces"];
    else if (product.category === "Acoustics") matchingCategories = ["Fashion", "Apparel", "Timepieces"];
    else matchingCategories = ["Sneakers", "Acoustics", "Timepieces"];

    const suggestedProducts = allProducts.filter(
      p => p.id !== product.id && matchingCategories.includes(p.category)
    ).slice(0, 2);

    if (suggestedProducts.length > 0) {
      return {
        text: t("ai.resp.styled", 'To style "{title}" with refined elegance, our curators recommend pairing it with these complementary creations:')
          .replace("{title}", product.title),
        recommendations: suggestedProducts.map(p => ({
          id: p.id,
          title: p.title,
          price: p.price,
          image: p.image,
          category: p.category,
        }))
      };
    }

    return {
      text: t("ai.resp.styledFallback", 'Our curators advise pairing "{title}" with minimalist architectural outerwear and tailored essentials for a clean, high-contrast silhouette.')
        .replace("{title}", product.title)
    };
  }

  // Material and craftsmanship details
  if (q.includes("material") || q.includes("heritage") || q.includes("quality") || q.includes("fabric") || q.includes("leather") || q.includes("cashmere") || q.includes("উপকরণ") || q.includes("ক্যাশমিয়ার") || q.includes("কোয়ালিটি") || q.includes("লেদার") || q.includes("خامة") || q.includes("جودة")) {
    if (product.category === "Sneakers") {
      return { text: t("ai.resp.materialSneakers", 'The "{title}" is engineered with lightweight mesh frameworks, hand-finished overlays, and a vulcanized rubber sole for daily comfort.').replace("{title}", product.title) };
    }
    if (product.category === "Acoustics") {
      return { text: t("ai.resp.materialAcoustics", 'Constructed with lightweight metals and hand-stitched leather earcups, "{title}" offers acoustic noise-isolation and ergonomic luxury.').replace("{title}", product.title) };
    }
    return { text: t("ai.resp.materialDefault", 'The "{title}" utilizes responsibly sourced raw cashmere blends or full-grain saddle leather, hand-conditioned by master artisans.').replace("{title}", product.title) };
  }

  // Care guidelines
  if (q.includes("care") || q.includes("clean") || q.includes("wash") || q.includes("maintain") || q.includes("যত্ন") || q.includes("পরিষ্কার") || q.includes("عناية") || q.includes("تنظيف")) {
    if (product.care) {
      return { text: t("ai.resp.care", 'Artisanal care guide for "{title}": {care}').replace("{title}", product.title).replace("{care}", product.care) };
    }
    return { text: t("ai.resp.careDefault", "Dust gently with a dry microfiber cloth. When not in use, store inside its complimentary protective dust bag away from direct moisture.") };
  }

  // Shipping and delivery
  if (q.includes("shipping") || q.includes("delivery") || q.includes("send") || q.includes("dispatch") || q.includes("ডেলিভারি") || q.includes("শিপিং") || q.includes("توصيل") || q.includes("شحن")) {
    return { text: t("ai.resp.shipping", "{brand} provides complimentary worldwide insured express shipping on all orders exceeding {amount}. Dispatched within 24 to 48 business hours.").replace("{brand}", brandName).replace("{amount}", `${currency}${freeShippingThreshold.toLocaleString()}`) };
  }

  // Sizing and fitment
  if (q.includes("size") || q.includes("fit") || q.includes("measurement") || q.includes("sizing") || q.includes("সাইজ") || q.includes("مقاس")) {
    return { text: t("ai.resp.sizing", "You can click 'Sizing Guide' next to the size buttons to try our interactive 'AI Fit Finder' for an automated sizing calibration based on your height and weight.") };
  }

  // Greetings
  if (q.includes("hello") || q.includes("hi") || q.includes("hey") || q.includes("greetings") || q.includes("নমস্কার") || q.includes("হ্যালো") || q.includes("আসসালাম") || q.includes("مرحبا") || q.includes("أهلا")) {
    return { text: t("ai.resp.greeting", 'Welcome to our private directory. I am your personal Atelier Curator. How may I assist you with "{title}" today?').replace("{title}", product.title) };
  }

  // Fallback response
  return {
    text: t("ai.resp.fallback", 'Thank you for inquiring about "{title}". Feel free to ask about stock, styling, care guidelines or pricing!')
      .replace("{title}", product.title)
  };
};

export function AtelierAICurator({ product, allProducts, showStickyBar, activeVariant }: AtelierAICuratorProps) {
  const { storeSettings } = useProducts();
  const { addToCart } = useCart();
  const { showToast } = useFeedback();
  const { t } = useTranslation();

  const currency = storeSettings?.currencySymbol || "$";
  const brandName = storeSettings?.storeName || "Atelier";
  const activePromoCode = storeSettings?.newsletterCouponCode || "WELCOME10";

  // Free-shipping threshold from the admin-configured cart progress tiers,
  // mirroring the cart ProgressBar so the Curator never quotes a stale amount.
  const freeShippingThreshold = useMemo(() => {
    const config = storeSettings?.cartProgressBarConfig;
    if (config) {
      try {
        const parsed = typeof config === "string" ? JSON.parse(config) : config;
        const tier1 = Number(parsed?.tier1);
        if (Number.isFinite(tier1) && tier1 > 0) return tier1;
      } catch (_e) {
        // Malformed config falls through to the default threshold.
      }
    }
    return 150;
  }, [storeSettings?.cartProgressBarConfig]);

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [hasNewAlert, setHasNewAlert] = useState(true);
  const [addedRecId, setAddedRecId] = useState<number | null>(null);

  const aiChatScrollRef = useRef<HTMLDivElement | null>(null);
  const storageKey = `atelier_ai_curator_chat_${product.id}`;

  // Load conversation history from sessionStorage or initialize with brand-neutral welcome message
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedHistory = sessionStorage.getItem(storageKey);
      if (savedHistory) {
        try {
          const parsed = JSON.parse(savedHistory);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed);
            return;
          }
        } catch (e) {
          console.warn("[AtelierAICurator] Failed to parse session chat history:", e);
        }
      }
    }

    setMessages([
      {
        id: "msg-welcome",
        sender: "curator",
        text: t("ai.welcome", 'Greetings. I am your Atelier Curator. How may I assist you with the styling, price ({amount}), or care of "{title}" today?')
          .replace("{amount}", `${currency}${activeVariant?.price || product.price}`)
          .replace("{title}", product.title),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  }, [product.id, currency, storageKey, product.price, product.title, activeVariant, t]);

  // Persist conversation messages to sessionStorage on update
  useEffect(() => {
    if (typeof window !== "undefined" && messages.length > 0) {
      sessionStorage.setItem(storageKey, JSON.stringify(messages));
    }
  }, [messages, storageKey]);

  // Scroll strictly inside the message box container without shifting the main page
  useEffect(() => {
    if (aiChatScrollRef.current) {
      aiChatScrollRef.current.scrollTo({
        top: aiChatScrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, isTyping]);

  const handleSendMessage = (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMessage: Message = {
      id: `msg-user-${Date.now()}`,
      sender: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue("");
    setIsTyping(true);

    // Natural conversation delay simulation
    setTimeout(() => {
      const response = generateCuratorResponse(textToSend, product, allProducts, currency, brandName, t, activeVariant, freeShippingThreshold, activePromoCode);
      const curatorMessage: Message = {
        id: `msg-curator-${Date.now()}`,
        sender: "curator",
        text: response.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        recommendations: response.recommendations,
      };
      setIsTyping(false);
      setMessages(prev => [...prev, curatorMessage]);
    }, 1100);
  };

  // Add recommended piece directly to shopping cart
  const handleAddRecommendedToBag = (recItem: Product) => {
    const variant = recItem.variants?.[0] || { color: "Default", image: recItem.image };
    addToCart(recItem, variant, "M", true);
    setAddedRecId(recItem.id);
    showToast(t('ai.addedToBag', 'Added "{title}" to your shopping bag!').replace("{title}", recItem.title), "success");
    setTimeout(() => setAddedRecId(null), 2000);
  };

  const handleClearChatHistory = () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(storageKey);
      setMessages([
        {
          id: "msg-welcome",
          sender: "curator",
          text: t('ai.resetGreeting', 'Chat reset. How may I assist you with "{title}"?').replace("{title}", product.title),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      showToast(t("ai.chatResetToast", "Chat history reset."), "info");
    }
  };

  const quickPrompts = [
    { label: t("ai.qp1Label", "Price & Installments"), value: t("ai.qp1Value", "What is the price and installment plan?") },
    { label: t("ai.qp2Label", "Is it in stock?"), value: t("ai.qp2Value", "Is this product currently in stock?") },
    { label: t("ai.qp3Label", "How to style this?"), value: t("ai.qp3Value", "How do I style this piece?") },
    { label: t("ai.qp4Label", "Care Guidelines"), value: t("ai.qp4Value", "What are the care instructions?") },
  ];

  return (
    <>
      {/* Floating launcher button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          setHasNewAlert(false);
        }}
        className={`fixed right-4 sm:right-6 z-50 p-3 bg-black text-[var(--gold)] border border-[var(--gold)]/40 hover:border-[var(--gold)] rounded-full shadow-2xl flex items-center justify-center cursor-pointer transition-all duration-300 hover:scale-110 active:scale-95 group ${
          showStickyBar ? "bottom-[200px] sm:bottom-24" : "bottom-50 sm:bottom-24"
        } ${isOpen ? "rotate-90" : ""}`}
        aria-label={t("ai.openAria", "Open Atelier AI Assistant")}
      >
        {isOpen ? <X size={18} /> : <Sparkles size={18} className="animate-pulse" />}
        {hasNewAlert && !isOpen && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-[var(--gold)] rounded-full border-2 border-black animate-ping" />
        )}
      </button>

      {/* Floating conversation drawer */}
      {isOpen && (
        <div
          className={`fixed left-4 right-4 sm:left-auto sm:right-6 sm:w-[360px] h-[480px] max-h-[60vh] sm:max-h-none bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.15)] flex flex-col justify-between overflow-hidden z-50 animate-fadein font-sans transition-all duration-300 ${
            showStickyBar ? "bottom-[260px] sm:bottom-36" : "bottom-64 sm:bottom-36"
          }`}
        >
          {/* Header */}
          <div className="bg-black text-[var(--gold)] px-4 py-3.5 border-b border-[var(--border)]/15 flex items-center justify-between select-none">
            <div className="flex items-center gap-2.5">
              <div className="w-2.5 h-2.5 bg-green-500 rounded-full animate-pulse" />
              <div className="text-left">
                <span className="text-[8px] uppercase tracking-[0.3em] text-[var(--gold)]/70 font-bold block">{t("ai.badge", "Atelier Stylist")}</span>
                <span className="font-serif text-xs font-semibold text-white tracking-wider uppercase">{t("ai.title", "{brand} AI Curator").replace("{brand}", brandName)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearChatHistory}
                className="text-[10px] text-stone-400 hover:text-[var(--gold)] p-1 transition-colors cursor-pointer"
                title={t("ai.resetTitle", "Reset Chat History")}
              >
                <RotateCcw size={13} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-[var(--gold)]/60 hover:text-white p-0.5 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Conversation stream with container-only isolated scrolling */}
          <div
            ref={aiChatScrollRef}
            className="flex-1 p-4 overflow-y-auto no-scrollbar space-y-3.5 bg-[var(--bg)]/10 scroll-smooth"
          >
            {messages.map((msg) => {
              const isCurator = msg.sender === "curator";
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col max-w-[88%] ${
                    isCurator ? "text-left mr-auto" : "text-right ml-auto"
                  }`}
                >
                  <div className={`p-3 rounded-xl border text-xs leading-relaxed font-light ${
                    isCurator
                      ? "bg-[var(--card-bg)] border-[var(--border)] text-[var(--text)] rounded-tl-none"
                      : "bg-black text-[var(--gold)] border-[var(--gold)]/30 rounded-tr-none"
                  }`}>
                    {msg.text}

                    {/* Integrated product recommendations */}
                    {msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="mt-2.5 space-y-2 font-sans pt-1 border-t border-[var(--border)]/40">
                        {msg.recommendations.map((rec) => {
                          const recProd = allProducts.find((p) => p.id === rec.id) || product;
                          const isAdded = addedRecId === rec.id;

                          return (
                            <div
                              key={rec.id}
                              className="p-2 bg-[var(--bg)]/60 border border-[var(--gold)]/30 rounded-xl flex items-center justify-between gap-2.5 shadow-sm text-left"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="relative w-8 h-10 rounded-lg overflow-hidden border border-[var(--border)] bg-black shrink-0">
                                  <SmartImage src={rec.image} alt={rec.title} sizes="40px" className="object-cover" />
                                </div>
                                <div className="min-w-0 space-y-0.5">
                                  <span className="text-[7.5px] uppercase tracking-wider text-[var(--gold)] font-bold block truncate">
                                    {rec.category}
                                  </span>
                                  <h6 className="text-[10px] font-bold text-[var(--text)] truncate max-w-[100px] sm:max-w-[120px]">
                                    {rec.title}
                                  </h6>
                                  <span className="text-[9.5px] font-bold font-mono text-[var(--text)] block">
                                    {currency}{rec.price.toLocaleString()}
                                  </span>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleAddRecommendedToBag(recProd)}
                                className="px-2.5 py-1.5 bg-[var(--gold)] hover:bg-white text-black font-bold text-[8px] uppercase tracking-wider rounded-lg transition-all shrink-0 cursor-pointer shadow-sm active:scale-95 flex items-center gap-1"
                              >
                                {isAdded ? <Check size={10} className="text-green-700" /> : <ShoppingBag size={10} />}
                                {isAdded ? t("ai.added", "Added") : t("ai.add", "+ Add")}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <span className="text-[7px] text-[var(--muted)] mt-1 px-1 font-mono uppercase tracking-widest">
                    {msg.timestamp}
                  </span>
                </div>
              );
            })}
...
...
            {/* Live typing indicator */}
            {isTyping && (
              <div className="flex flex-col max-w-[85%] text-left mr-auto animate-pulse">
                <div className="p-3 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl rounded-tl-none flex items-center gap-1.5 h-9 w-16 justify-center">
                  <span className="w-1.5 h-1.5 bg-[var(--gold)] rounded-full animate-bounce [animation-delay:0.1s]" />
                  <span className="w-1.5 h-1.5 bg-[var(--gold)] rounded-full animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 bg-[var(--gold)] rounded-full animate-bounce [animation-delay:0.3s]" />
                </div>
              </div>
            )}
          </div>

          {/* Preset quick questions */}
          <div className="p-2.5 border-t border-[var(--border)] bg-[var(--card-bg)] flex gap-1.5 overflow-x-auto no-scrollbar">
            {quickPrompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendMessage(p.value)}
                className="px-2.5 py-1 border border-[var(--border)] hover:border-[var(--gold)] text-[var(--text)]/80 hover:text-[var(--gold)] text-[8px] uppercase tracking-wider font-bold rounded-lg whitespace-nowrap transition-colors bg-[var(--bg)]/10 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Chat input box */}
          <form
            onSubmit={(e) => { e.preventDefault(); handleSendMessage(inputValue); }}
            className="p-3 border-t border-[var(--border)] bg-[var(--card-bg)] flex gap-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={t("ai.placeholder", "ASK ABOUT PRICE, STYLING, CARE...")}
              className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded px-3 py-2 text-[9px] text-[var(--text)] focus:outline-none focus:border-[var(--gold)] placeholder-stone-500 uppercase tracking-widest font-light"
            />
            <button
              type="submit"
              className="p-2 bg-black hover:bg-[var(--gold)] text-[var(--gold)] hover:text-black border border-[var(--gold)]/40 hover:border-transparent rounded transition-all duration-300 cursor-pointer flex items-center justify-center"
            >
              <Send size={11} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
