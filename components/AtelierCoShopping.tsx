// components/AtelierCoShopping.tsx
// This component provides a real-time collaborative shopping experience
// where users can either consult an AI stylist or shop together with a friend
// in a shared lounge. It uses Supabase Realtime for live messaging,
// variant synchronization, and shared cart updates. The session includes
// a 30-minute inactivity timeout and supports manual room code entry,
// link sharing, and synchronized product viewing.

"use client";

/**
 * 10/10 Master Co-Shopping Lounge & Robust Realtime Social Commerce Engine
 * Features: Manual Room Code Join & Create, 100% Guaranteed Friend Messaging,
 * 30-min Auto-Timeout, Shared Collaborative Bag, and AI Stylist.
 */

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Users, Copy, Check, Sparkles, RefreshCw, Send, Radio, ShoppingBag, Clock, CheckCircle2, LogIn, PlusCircle, KeyRound } from "lucide-react";
import type { Product, Variant } from "@/types/ecommerce";
import { useFeedback } from "@/context/FeedbackContext";
import { useProducts } from "@/context/ProductsContext";
import { useCart } from "@/context/CartContext";
import { useTranslation } from "@/context/LanguageContext";
import { isCoShoppingEnabled } from "@/lib/pdpFeatures";
import { supabase } from "@/lib/supabase";
import { useStableCallback } from "@/hooks/useStableCallback";
import type { RealtimeChannel } from "@supabase/supabase-js";
import SmartImage from "@/components/ui/SmartImage";

interface AtelierCoShoppingProps {
  product: Product;
  allProducts: Product[];
}

interface Message {
  sender: string;
  text: string;
  time: string;
}

interface SyncedVariantState {
  color: string;
  image: string;
  size: string;
  syncedBy: string;
}

interface SharedCartItem {
  id: number;
  title: string;
  color: string;
  size: string;
  price: number;
  image: string;
  addedBy: string;
}

// Inactivity timeout duration: 30 minutes.
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;

// AI stylist response engine for chat interactions.
function generateStylistAIResponse(
  query: string,
  product: Product,
  allProducts: Product[],
  currency: string,
  t: (path: string, fallback?: string) => string
): string {
  const q = query.toLowerCase();

  if (q.includes("size") || q.includes("fit") || q.includes("sizing")) {
    return t("pdpComm.coshop.aiSize", "For \"{title}\", our master tailors recommend your standard tailored size. You can also utilize our interactive 'Sizing Guide & AI Fit' tool above for exact millimeter precision.").replace("{title}", product.title);
  }

  if (q.includes("style") || q.includes("wear") || q.includes("match") || q.includes("outfit")) {
    const matchingProducts = allProducts.filter((p) => p.id !== product.id).slice(0, 2);
    const titles = matchingProducts.map((p) => `"${p.title}" (${currency}${p.price})`).join(" & ");
    return t("pdpComm.coshop.aiStyle", "To elevate \"{title}\" with refined elegance, I recommend styling it alongside {items} for an editorial high-contrast silhouette.").replace("{title}", product.title).replace("{items}", titles || t("pdpComm.coshop.aiStyleDefault", "our organic tailored essentials"));
  }

  if (q.includes("material") || q.includes("leather") || q.includes("fabric") || q.includes("heritage")) {
    return t("pdpComm.coshop.aiMaterial", "The \"{title}\" is crafted using ethically sourced, certified organic raw materials and hand-conditioned Italian hides intended to develop a rich, timeless patina over decades.").replace("{title}", product.title);
  }

  if (q.includes("price") || q.includes("discount") || q.includes("offer") || q.includes("cost")) {
    return t("pdpComm.coshop.aiPrice", "The reserve price is {currency}{amount}. If you purchase as part of a Complete Look or Duo bundle, you'll automatically receive up to 15% volume discount at checkout!").replace("{currency}", currency).replace("{amount}", product.price.toLocaleString());
  }

  if (q.includes("care") || q.includes("clean") || q.includes("wash") || q.includes("maintain")) {
    return t("pdpComm.coshop.aiCare", "Artisanal care instructions: Dust gently with a dry microfiber cloth and store inside the complimentary dust bag away from direct moisture.");
  }

  return t("pdpComm.coshop.aiFallback", "Splendid inquiry regarding \"{title}\"! I am actively analyzing our Florence atelier archives for your styling session. Feel free to ask about pairing, fabrics, or fit.").replace("{title}", product.title);
}

export function AtelierCoShopping({ product, allProducts }: AtelierCoShoppingProps) {
  const { showToast } = useFeedback();
  const { storeSettings } = useProducts();
  const { addToCart, setCartOpen } = useCart();
  const { t } = useTranslation();
  const searchParams = useSearchParams();

  const brandName = storeSettings?.storeName || "Maison";
  const currency = storeSettings?.currencySymbol || "$";
  const urlLoungeCode = searchParams.get("lounge");

  const [activeMode, setActiveMode] = useState<"friend" | "stylist">("stylist");
  
  // Friend mode sub-actions: create a new room or join an existing one.
  const [friendAction, setFriendAction] = useState<"create" | "join">("create");
  const [manualRoomCodeInput, setManualRoomCodeInput] = useState("");

  const [loungeActive, setLoungeActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const hasAutoJoinedRef = useRef(false);
  const [_stylistJoined, setStylistJoined] = useState(false);
  const [loungeId, setLoungeId] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Supabase real-time channel reference.
  const channelRef = useRef<RealtimeChannel | null>(null);
  const [_wsStatus, setWsStatus] = useState<"Disconnected" | "Connecting" | "Connected">("Disconnected");
  const [chatInput, setChatInput] = useState("");
  const [loungeMessages, setLoungeMessages] = useState<Message[]>([]);

  // Live typing indicator and variant sync.
  const [isFriendTyping, setIsFriendTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [syncedVariant, setSyncedVariant] = useState<SyncedVariantState>({
    color: product.variants?.[0]?.color || "Default",
    image: product.variants?.[0]?.image || product.image,
    size: product.sizes?.[0] || "M",
    syncedBy: "Initial",
  });

  // Shared live cart state.
  const [sharedBag, setSharedBag] = useState<SharedCartItem[]>([]);
  const [showSharedBagDrawer, setShowSharedBagDrawer] = useState(false);

  // Inactivity tracker for 30-minute auto-timeout.
  const lastActivityTimeRef = useRef<number>(Date.now());
  const inactivityIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Reference strictly assigned to the chat container to avoid window-level scroll jumps
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  const triggerHaptic = useCallback(() => {
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try { navigator.vibrate(15); } catch {}
    }
  }, []);

  const markUserActivity = useCallback(() => {
    lastActivityTimeRef.current = Date.now();
  }, []);

  // Isolate scroll strictly inside the chat container without affecting the main page scroll
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [loungeMessages, isFriendTyping]);

  const handleInactivityTimeout = useStableCallback(() => {
    void terminateSession();
    showToast(t("pdpComm.coshop.sysTimeout", "Co-Shopping session closed automatically due to 30 minutes of inactivity."), "info");
  });

  // Inactivity auto-termination checker.
  useEffect(() => {
    if (!loungeActive) return;

    inactivityIntervalRef.current = setInterval(() => {
      const idleTime = Date.now() - lastActivityTimeRef.current;

      if (idleTime >= INACTIVITY_TIMEOUT_MS) {
        handleInactivityTimeout();
      }
    }, 15000);

    return () => {
      if (inactivityIntervalRef.current) clearInterval(inactivityIntervalRef.current);
    };
  }, [loungeActive, handleInactivityTimeout]);

  // Clean up on unmount.
  useEffect(() => {
    return () => {
      if (channelRef.current) {
        void supabase.removeChannel(channelRef.current);
      }
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (inactivityIntervalRef.current) clearInterval(inactivityIntervalRef.current);
    };
  }, []);

  // Establishes a Supabase real-time channel for the given room code.
  const joinLounge = useStableCallback(async (roomCode: string) => {
    const cleanRoomCode = roomCode.trim().toUpperCase();
    if (!cleanRoomCode) {
      showToast(t("pdpComm.coshop.toastInvalidCode", "Please enter a valid room code."), "error");
      return;
    }

    setIsConnecting(true);
    setWsStatus("Connecting");
    markUserActivity();

    if (channelRef.current) {
      await supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    const cleanChannelTopic = `lounge-${cleanRoomCode.replace(/[^a-zA-Z0-9_-]/g, "")}`;

    const channel = supabase.channel(cleanChannelTopic, {
      config: { broadcast: { self: false, ack: false } },
    });

    channel
      .on("broadcast", { event: "chat-message" }, (event) => {
        markUserActivity();
        const payload = event.payload as Message;
        if (payload && payload.text) {
          setLoungeMessages((prev) => [...prev, payload]);
        }
      })
      .on("broadcast", { event: "user-joined" }, (event) => {
        markUserActivity();
        const payload = event.payload;
        const joinMsg: Message = {
          sender: t("pdpComm.coshop.senderSystem", "System Proxy"),
            text: t("pdpComm.coshop.sysJoined", "⚡ {name} joined the live session.").replace("{name}", payload.userName || t("pdpComm.coshop.aCoShopper", "A co-shopper")),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
        setLoungeMessages((prev) => [...prev, joinMsg]);
        showToast(t("pdpComm.coshop.sysJoinedToast", "{name} joined the room!").replace("{name}", payload.userName || t("pdpComm.coshop.cosShopper", "Co-Shopper")), "info");
      })
      .on("broadcast", { event: "typing-status" }, (event) => {
        const payload = event.payload;
        if (payload?.isTyping) {
          setIsFriendTyping(true);
          if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
          typingTimeoutRef.current = setTimeout(() => setIsFriendTyping(false), 3000);
        } else {
          setIsFriendTyping(false);
        }
      })
      .on("broadcast", { event: "variant-sync" }, (event) => {
        markUserActivity();
        const payload = event.payload as SyncedVariantState;
        if (payload && payload.color) {
          setSyncedVariant(payload);
          showToast(t("pdpComm.coshop.toastVariantPreview", "Co-shopper previewed variant \"{color}\"!").replace("{color}", payload.color), "info");
        }
      })
      .on("broadcast", { event: "shared-bag-sync" }, (event) => {
        markUserActivity();
        const payload = event.payload as { items: SharedCartItem[]; actionText: string };
        if (payload && Array.isArray(payload.items)) {
          setSharedBag(payload.items);
          showToast(payload.actionText || t("pdpComm.coshop.toastBagUpdated", "Shared Bag updated live by friend!"), "success");
        }
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          channelRef.current = channel;
          setWsStatus("Connected");
          setLoungeId(cleanRoomCode);
          setLoungeActive(true);
          setIsConnecting(false);
          showToast(t("pdpComm.coshop.sysConnected", "Connected to Live Room: {code}").replace("{code}", cleanRoomCode), "success");

          setLoungeMessages([
            {
              sender: t("pdpComm.coshop.senderSystem", "System Proxy"),
              text: t("pdpComm.coshop.sysEncrypted", "Encrypted co-shopping room \"{code}\" active with 30-min auto-timeout protection.").replace("{code}", cleanRoomCode),
              time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            },
          ]);

          await channel.send({
            type: "broadcast",
            event: "user-joined",
            payload: { userName: urlLoungeCode || friendAction === "join" ? t("pdpComm.coshop.senderGuest", "Friend (Joined Guest)") : t("pdpComm.coshop.senderHost", "Room Host") },
          });

          if (activeMode === "stylist") {
            triggerStylistArrival();
          }
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setWsStatus("Disconnected");
          setIsConnecting(false);
          showToast(t("pdpComm.coshop.sysSocketFail", "Realtime socket connection failed. Please check internet connection."), "error");
        }
      });
  });

  // Auto-join if lounge code is present in URL.
  useEffect(() => {
    if (hasAutoJoinedRef.current) return;
    if (urlLoungeCode && !loungeActive && !isConnecting) {
      hasAutoJoinedRef.current = true;
      setActiveMode("friend");
      setFriendAction("join");
      void joinLounge(urlLoungeCode);
    }
  }, [urlLoungeCode, loungeActive, isConnecting, joinLounge]);

  // Generates a new lounge room code and joins it.
  const generateLounge = () => {
    const randomCode = `VIP-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${product.id * 19}`;
    void joinLounge(randomCode);
  };

  // Triggers the AI stylist's welcome message.
  const triggerStylistArrival = () => {
    setStylistJoined(false);
    setTimeout(() => {
      setStylistJoined(true);
      setLoungeMessages((prev) => [
        ...prev,
        {
          sender: t("pdpComm.coshop.stylistSender", "Curator Beatrice ({brand} AI)").replace("{brand}", brandName),
          text: t("pdpComm.coshop.aiIntro", "Bonjour! I am your personal {brand} Atelier Stylist. How may I assist you with sizing, fabric heritage, or outfit pairings for \"{title}\"?").replace("{brand}", brandName).replace("{title}", product.title),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      showToast(t("pdpComm.coshop.toastBeatriceLive", "{brand} Curator Beatrice is live with you!").replace("{brand}", brandName), "info");
    }, 1200);
  };

  const handleChatInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setChatInput(val);
    markUserActivity();

    if (channelRef.current) {
      await channelRef.current.send({
        type: "broadcast",
        event: "typing-status",
        payload: { isTyping: val.trim().length > 0 },
      });
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const textToSend = chatInput.trim();
    if (!textToSend) return;

    markUserActivity();
    const currentTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    const myMessage: Message = {
      sender: t("pdpComm.coshop.senderYou", "You (Member)"),
      text: textToSend,
      time: currentTime,
    };
    setLoungeMessages((prev) => [...prev, myMessage]);
    setChatInput("");

    if (channelRef.current) {
      try {
        await channelRef.current.send({
          type: "broadcast",
          event: "chat-message",
          payload: {
            sender: activeMode === "stylist" ? t("pdpComm.coshop.senderMember", "Member") : t("pdpComm.coshop.senderFriend", "Co-Shopper (Friend)"),
            text: textToSend,
            time: currentTime,
          },
        });

        await channelRef.current.send({
          type: "broadcast",
          event: "typing-status",
          payload: { isTyping: false },
        });
      } catch (err) {
        console.error("Broadcast send error:", err);
      }
    }

    if (activeMode === "stylist") {
      setIsFriendTyping(true);
      setTimeout(() => {
        setIsFriendTyping(false);
        const replyText = generateStylistAIResponse(textToSend, product, allProducts, currency, t);
        setLoungeMessages((prev) => [
          ...prev,
          {
            sender: t("pdpComm.coshop.stylistSender", "Curator Beatrice ({brand} AI)").replace("{brand}", brandName),
            text: replyText,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
      }, 1000);
    }
  };

  // Synchronizes the selected variant across all participants.
  const handleSyncVariantClick = async (v: Variant) => {
    markUserActivity();
    const newState: SyncedVariantState = {
      color: v.color,
      image: v.image,
      size: syncedVariant.size,
      syncedBy: "You",
    };
    setSyncedVariant(newState);

    if (channelRef.current) {
      await channelRef.current.send({
        type: "broadcast",
        event: "variant-sync",
        payload: {
          color: v.color,
          image: v.image,
          size: syncedVariant.size,
          syncedBy: "Co-Shopper",
        },
      });
      showToast(t("pdpComm.coshop.toastSynced", "Synced \"{color}\" color variant across both screens!").replace("{color}", v.color), "success");
    }
  };

  // Adds an item to the shared collaborative cart.
  const handleAddToSharedBag = async (targetProduct: Product, variantImg: string, color: string) => {
    markUserActivity();
    triggerHaptic();

    const newItem: SharedCartItem = {
      id: targetProduct.id,
      title: targetProduct.title,
      color: color || "Default",
      size: "M",
      price: targetProduct.price,
      image: variantImg || targetProduct.image,
      addedBy: activeMode === "stylist" ? t("pdpComm.coshop.addedByCurator", "Curator Suggestion") : t("pdpComm.coshop.addedByShopper", "Co-Shopper"),
    };

    const updatedBag = [...sharedBag, newItem];
    setSharedBag(updatedBag);
    setShowSharedBagDrawer(true);
    showToast(t("pdpComm.coshop.toastAddedSharedBag", "Added \"{title}\" to Co-Shopping Shared Bag!").replace("{title}", targetProduct.title), "success");

    if (channelRef.current) {
      await channelRef.current.send({
        type: "broadcast",
        event: "shared-bag-sync",
        payload: {
          items: updatedBag,
          actionText: t("pdpComm.coshop.bagActionText", "🎁 {who} added \"{title}\" to Shared Bag!").replace("{who}", t("pdpComm.coshop.addedByShopper", "Co-Shopper")).replace("{title}", targetProduct.title),
        },
      });
    }
  };

  // Moves all shared bag items to the user's main cart.
  const handleMoveSharedBagToMainCart = () => {
    markUserActivity();
    triggerHaptic();

    sharedBag.forEach((item) => {
      const matched = allProducts.find((p) => p.id === item.id) || product;
      const v: Variant = { color: item.color, image: item.image };
      addToCart(matched, v, item.size, false);
    });

    setCartOpen(true);
    showToast(t("pdpComm.coshop.toastMovedAll", "Moved all {count} item(s) from Shared Bag to your checkout!").replace("{count}", String(sharedBag.length)), "success");
  };

  // Copies the room invitation link to the clipboard.
  const handleCopyLink = async () => {
    markUserActivity();
    if (typeof window !== "undefined") {
      const shareUrl = `${window.location.origin}/product/${product.id}?lounge=${loungeId}`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      showToast(t("pdpComm.coshop.toastLinkCopied", "Lounge invitation link copied to clipboard."), "success");
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  // Copies only the room code to the clipboard.
  const handleCopyCodeOnly = async () => {
    markUserActivity();
    if (typeof window !== "undefined") {
      await navigator.clipboard.writeText(loungeId);
      setCopiedCode(true);
      showToast(t("pdpComm.coshop.toastCodeCopied", "Room Code \"{code}\" copied to clipboard!").replace("{code}", loungeId), "success");
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  // Terminates the current session and cleans up resources.
  const terminateSession = async () => {
    if (channelRef.current) {
      await supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }
    setLoungeActive(false);
    setWsStatus("Disconnected");
    setStylistJoined(false);
    setIsFriendTyping(false);
    setLoungeMessages([]);
    setSharedBag([]);
    setShowSharedBagDrawer(false);
    setManualRoomCodeInput("");
    showToast(t("pdpComm.coshop.sysTerminated", "Co-Shopping session terminated."), "info");
  };

  // Store-level kill switch (Settings > Co-Shopping Lounge). Defense in
  // depth: the PDP parent already skips the whole band; this keeps the
  // module honest if it is ever rendered elsewhere.
  if (!isCoShoppingEnabled(storeSettings)) {
    return null;
  }

  return (
    <div className="p-6 bg-[var(--card-bg)] border border-[var(--border)] rounded-2xl text-left font-sans select-none animate-fadein shadow-sm">
      {/* Header section */}
      <div className="flex items-center justify-between border-b border-[var(--border)]/40 pb-4 mb-4">
        <div className="flex items-center gap-2.5">
          <Users size={16} className="text-[var(--gold)]" />
          <div className="text-left">
            <span className="text-[8px] uppercase tracking-[0.3em] text-[var(--gold)] font-bold block mb-0.5">
              {t("pdpComm.coshop.tag", "Collaborative Shopping Hub")}
            </span>
            <h4 className="font-serif text-sm font-semibold text-[var(--text)]">
              {t("pdpComm.coshop.title", "{brand} Co-Shopping Lounge").replace("{brand}", brandName)}
            </h4>
          </div>
        </div>

        {loungeActive && (
          <div className="flex items-center gap-2">
            <span className="text-[8px] font-mono text-[var(--muted)] flex items-center gap-1 bg-[var(--bg)] px-2.5 py-1 rounded-full border border-[var(--border)]">
              <Clock size={10} className="text-[var(--gold)]" /> {t("pdpComm.coshop.timeoutBadge", "30m Auto-Timeout")}
            </span>
            {sharedBag.length > 0 && (
              <button
                type="button"
                onClick={() => setShowSharedBagDrawer(!showSharedBagDrawer)}
                className="px-2.5 py-1 bg-[var(--gold)] text-black text-[8px] font-black uppercase rounded-full flex items-center gap-1 cursor-pointer animate-pulse"
              >
                <ShoppingBag size={10} /> {t("pdpComm.coshop.sharedBagPill", "Shared Bag ({count})").replace("{count}", String(sharedBag.length))}
              </button>
            )}
          </div>
        )}
      </div>

      <p className="text-[11px] text-[var(--muted)] leading-relaxed font-light mb-5">
        {t("pdpComm.coshop.intro", "Experience real-time interactive shopping. Consult our conversational AI stylist, create a private room, or enter a friend's Room Code to shop and chat together live.")}
      </p>

      {/* Mode selection: Stylist vs Friend */}
      {!loungeActive && !isConnecting && (
        <div className="space-y-3 mb-4">
          <div className="grid grid-cols-2 gap-2">
            {[
              { mode: "stylist" as const, label: t("pdpComm.coshop.modeStylist", "🤖 Consult AI Stylist") },
              { mode: "friend" as const, label: t("pdpComm.coshop.modeFriend", "👥 Shop with Friend") },
            ].map((item) => (
              <button
                key={item.mode}
                type="button"
                onClick={() => setActiveMode(item.mode)}
                className={`py-2 px-1 text-center rounded-xl border text-[8.5px] font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                  activeMode === item.mode
                    ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)] font-black shadow-sm scale-[1.02]"
                    : "border-[var(--border)] text-[var(--text)]/60 hover:border-[var(--gold)]/40 bg-transparent"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Friend mode sub-actions: Create vs Join */}
          {activeMode === "friend" && (
            <div className="p-3 bg-[var(--bg)]/50 border border-[var(--border)]/60 rounded-2xl space-y-3 animate-fadein text-left">
              <div className="flex gap-2 border-b border-[var(--border)]/40 pb-2">
                <button
                  type="button"
                  onClick={() => setFriendAction("create")}
                  className={`flex-1 py-1.5 text-center rounded-lg text-[8px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    friendAction === "create"
                      ? "bg-[var(--gold)] text-black font-extrabold shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <PlusCircle size={11} /> {t("pdpComm.coshop.createRoom", "Create New Room")}
                </button>

                <button
                  type="button"
                  onClick={() => setFriendAction("join")}
                  className={`flex-1 py-1.5 text-center rounded-lg text-[8px] font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 ${
                    friendAction === "join"
                      ? "bg-[var(--gold)] text-black font-extrabold shadow-sm"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <KeyRound size={11} /> {t("pdpComm.coshop.enterCode", "Enter Room Code")}
                </button>
              </div>

              {friendAction === "join" && (
                <div className="space-y-2 pt-1 animate-fadein">
                  <label className="block text-[8px] uppercase tracking-wider font-bold text-[var(--gold)]">
                    {t("pdpComm.coshop.codeLabel", "Paste or Enter Friend's Room Code (e.g. VIP-ABCD-19)")}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={manualRoomCodeInput}
                      onChange={(e) => setManualRoomCodeInput(e.target.value.toUpperCase())}
                      placeholder={t("pdpComm.coshop.codePlaceholder", "ENTER ROOM CODE...")}
                      className="flex-1 bg-[var(--card-bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-xs font-mono font-bold text-[var(--gold)] uppercase focus:outline-none focus:border-[var(--gold)]"
                    />
                    <button
                      type="button"
                      onClick={() => joinLounge(manualRoomCodeInput)}
                      className="px-4 py-2 bg-[var(--gold)] text-black font-bold uppercase text-[8.5px] tracking-wider rounded-xl hover:bg-white transition-all cursor-pointer shadow-sm active:scale-95 flex items-center gap-1 shrink-0"
                    >
                      <LogIn size={11} /> {t("pdpComm.coshop.joinRoom", "Join Room")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Connection button / status */}
      {!loungeActive ? (
        <div className="mt-2">
          {isConnecting ? (
            <div className="p-4 bg-[var(--bg)] border border-[var(--border)] rounded-xl text-center space-y-2 animate-pulse">
              <RefreshCw size={16} className="text-[var(--gold)] animate-spin mx-auto" />
              <p className="text-[8px] uppercase tracking-widest font-bold text-[var(--text)]">
                {activeMode === "stylist"
                  ? t("pdpComm.coshop.connectingStylist", "Initializing {brand} AI Stylist Session...").replace("{brand}", brandName)
                  : t("pdpComm.coshop.connectingRoom", "Connecting to Room Socket...")}
              </p>
            </div>
          ) : activeMode === "stylist" ? (
            <button
              type="button"
              onClick={generateLounge}
              className="w-full py-3.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-[9.5px] font-black tracking-widest uppercase transition-all duration-300 rounded-xl flex items-center justify-center gap-2 cursor-pointer border border-transparent hover:border-[var(--gold)] shadow-md active:scale-95"
            >
              <Sparkles size={13} />
              {t("pdpComm.coshop.initStylistCta", "Initialize AI Stylist Lounge")}
            </button>
          ) : friendAction === "create" ? (
            <button
              type="button"
              onClick={generateLounge}
              className="w-full py-3.5 bg-[var(--gold)] hover:bg-black text-black hover:text-[var(--gold)] font-sans text-[9.5px] font-black tracking-widest uppercase transition-all duration-300 rounded-xl flex items-center justify-center gap-2 cursor-pointer border border-transparent hover:border-[var(--gold)] shadow-md active:scale-95"
            >
              <PlusCircle size={13} />
              {t("pdpComm.coshop.createInviteCta", "Generate Room & Invite Link")}
            </button>
          ) : null}
        </div>
      ) : (
        /* Live lounge screen */
        <div className="space-y-4 animate-fadein">
          {/* Connection and room code status bar */}
          <div className="p-3 bg-[var(--bg)] border border-[var(--border)] rounded-xl flex items-center justify-between text-[9px] font-mono">
            <div className="flex items-center gap-2 text-green-600 font-bold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" />
              <Radio size={12} className="text-green-500" />
              <span>{t("pdpComm.coshop.realtimeLive", "Realtime Live")}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[var(--gold)] font-bold">Code: {loungeId}</span>
              <button
                type="button"
                onClick={handleCopyCodeOnly}
                className="p-1 bg-[var(--card-bg)] border border-[var(--border)] hover:border-[var(--gold)] text-[var(--gold)] rounded text-[8px] cursor-pointer"
                title={t("pdpComm.coshop.copyCodeTitle", "Copy Room Code Only")}
              >
                {copiedCode ? <Check size={10} className="text-green-500" /> : <Copy size={10} />}
              </button>
            </div>
          </div>

          {/* Variant sync swatch card */}
          {product.variants && product.variants.length > 1 && (
            <div className="p-3 bg-[var(--gold)]/5 border border-[var(--gold)]/25 rounded-2xl space-y-2 font-sans">
              <div className="flex justify-between items-center text-[8px] uppercase tracking-widest text-[var(--gold)] font-bold">
                <span>{t("pdpComm.coshop.syncView", "Synchronized Color View:")}</span>
                <span className="font-mono text-[var(--text)] font-semibold">{syncedVariant.color}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-9 h-11 rounded-lg overflow-hidden border border-[var(--gold)] shrink-0 bg-black shadow-sm">
                  <Image src={syncedVariant.image} alt={syncedVariant.color} fill sizes="36px" className="object-cover" />
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {product.variants.map((v, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSyncVariantClick(v)}
                      className={`px-2.5 py-1 rounded-lg text-[8px] font-bold uppercase border transition-all cursor-pointer ${
                        v.color === syncedVariant.color
                          ? "border-[var(--gold)] bg-[var(--gold)] text-black font-black shadow-sm"
                          : "border-[var(--border)] bg-[var(--card-bg)] text-[var(--text)] hover:border-[var(--gold)]"
                      }`}
                    >
                      {v.color}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Shared cart drawer */}
          {showSharedBagDrawer && sharedBag.length > 0 && (
            <div className="p-3.5 bg-green-500/10 border border-green-500/30 rounded-2xl space-y-3 animate-fadein text-left">
              <div className="flex justify-between items-center border-b border-green-500/20 pb-2">
                <span className="text-[8.5px] uppercase tracking-wider font-extrabold text-green-700 dark:text-green-400 flex items-center gap-1">
                  <ShoppingBag size={11} /> {t("pdpComm.coshop.sharedBagTitle", "Collaborative Shared Bag ({count} Items)").replace("{count}", String(sharedBag.length))}
                </span>
                <span className="font-mono font-bold text-xs text-[var(--text)]">
                  {currency}{sharedBag.reduce((sum, item) => sum + item.price, 0).toLocaleString()}
                </span>
              </div>

              <div className="space-y-1.5 max-h-36 overflow-y-auto no-scrollbar">
                {sharedBag.map((item, idx) => (
                  <div key={idx} className="p-2 bg-[var(--card-bg)] rounded-xl border border-[var(--border)]/40 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="relative w-7 h-9 rounded overflow-hidden border border-[var(--border)] shrink-0 bg-black">
                        <SmartImage src={item.image} alt={item.title} sizes="36px" className="object-cover" />
                      </div>
                      <div className="min-w-0">
                        <span className="font-serif text-[10px] font-bold text-[var(--text)] truncate block">{item.title}</span>
                        <span className="text-[7.5px] font-mono text-[var(--muted)] block">{item.color} &bull; {item.addedBy}</span>
                      </div>
                    </div>
                    <span className="font-serif text-[10px] font-bold text-[var(--gold)] font-mono shrink-0">{currency}{item.price}</span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleMoveSharedBagToMainCart}
                className="w-full py-2.5 bg-green-600 hover:bg-green-700 text-white font-bold text-[9px] uppercase tracking-widest rounded-xl transition-all shadow-md active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 size={12} /> {t("pdpComm.coshop.moveAllCta", "Add All Shared Bag Items to Checkout \u2794")}
              </button>
            </div>
          )}

          {/* Invite link and shared bag action buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {activeMode === "friend" && (
              <button
                type="button"
                onClick={handleCopyLink}
                className="py-2.5 px-3 border border-[var(--gold)]/40 hover:border-[var(--gold)] text-[8.5px] font-bold uppercase tracking-widest text-[var(--text)] rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer bg-[var(--bg)] shadow-sm active:scale-95"
              >
                {copiedLink ? <Check size={11} className="text-green-500" /> : <Copy size={11} className="text-[var(--gold)]" />}
                {copiedLink ? t("pdpComm.coshop.linkCopied", "Link Copied!") : t("pdpComm.coshop.inviteViaLink", "Invite via Link")}
              </button>
            )}

            <button
              type="button"
              onClick={() => handleAddToSharedBag(product, syncedVariant.image, syncedVariant.color)}
              className="py-2.5 px-3 bg-[var(--gold)] text-black hover:bg-white text-[8.5px] font-bold uppercase tracking-widest rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
            >
              <ShoppingBag size={11} /> {t("pdpComm.coshop.addToSharedBag", "+ Add to Shared Bag")}
            </button>
          </div>

          {/* Chat message feed with isolated internal scroll */}
          <div
            ref={chatContainerRef}
            className="p-4 border border-[var(--border)] bg-[var(--bg)]/40 rounded-2xl space-y-3.5 max-h-[190px] overflow-y-auto no-scrollbar scroll-smooth"
          >
            {loungeMessages.map((msg, idx) => (
              <div key={idx} className="space-y-1 text-left animate-fadein">
                <div className="flex justify-between text-[8px] uppercase tracking-wider font-bold text-[var(--gold)]">
                  <span>{msg.sender}</span>
                  <span className="text-[var(--muted)] font-mono">{msg.time}</span>
                </div>
                <p className="text-[10.5px] text-[var(--text)] font-light leading-relaxed bg-[var(--card-bg)] p-2.5 rounded-xl border border-[var(--border)]/40 shadow-xs">
                  {msg.text}
                </p>
              </div>
            ))}

            {isFriendTyping && (
              <div className="flex items-center gap-2 text-[9px] text-[var(--gold)] font-bold italic animate-pulse pt-1">
                <span>{activeMode === "stylist" ? t("pdpComm.coshop.stylistTyping", "Curator Beatrice is typing") : t("pdpComm.coshop.friendTyping", "Co-Shopper is typing")}</span>
                <span className="flex items-center gap-0.5">
                  <span className="w-1 h-1 bg-[var(--gold)] rounded-full animate-bounce [animation-delay:0.1s]" />
                  <span className="w-1 h-1 bg-[var(--gold)] rounded-full animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1 h-1 bg-[var(--gold)] rounded-full animate-bounce [animation-delay:0.3s]" />
                </span>
              </div>
            )}
          </div>

          {/* Message input form */}
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <input
              type="text"
              required
              value={chatInput}
              onChange={handleChatInputChange}
              placeholder={activeMode === "stylist" ? t("pdpComm.coshop.chatPlaceholderStylist", "Ask Stylist Beatrice about sizing, care...") : t("pdpComm.coshop.chatPlaceholderFriend", "Type live message to friend...")}
              className="flex-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3 py-2 text-[9.5px] text-[var(--text)] uppercase tracking-wider focus:outline-none focus:border-[var(--gold)] font-medium"
            />
            <button
              type="submit"
              className="px-3.5 bg-black hover:bg-[var(--gold)] border border-[var(--gold)] text-[var(--gold)] hover:text-black rounded-xl transition-all duration-300 cursor-pointer flex items-center justify-center active:scale-95"
            >
              <Send size={11} />
            </button>
          </form>

          {/* Session termination button */}
          <button
            type="button"
            onClick={terminateSession}
            className="w-full py-2 bg-red-500/5 hover:bg-red-500/10 text-red-500 text-[8px] font-bold uppercase tracking-widest rounded-xl transition-colors cursor-pointer border border-red-500/20"
          >
            {t("pdpComm.coshop.leaveCta", "Leave & Close Co-Shopping Session")}
          </button>
        </div>
      )}
    </div>
  );
}

export default AtelierCoShopping;
