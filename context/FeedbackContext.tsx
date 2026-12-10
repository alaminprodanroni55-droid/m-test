// context/FeedbackContext.tsx
// Provides global toast notification and confirmation dialog functionality
// using React Portal. Toasts auto-dismiss after 4 seconds and suppor
// success, error, and info variants.

"use client";

import type { ReactNode, FC } from "react";
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, CheckCircle, AlertTriangle, Info } from "lucide-react";

type ToastType = "success" | "error" | "info";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ConfirmOptions {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

interface FeedbackContextType {
  showToast: (message: string, type?: ToastType) => void;
  showConfirm: (options: ConfirmOptions) => void;
}

const FeedbackContext = createContext<FeedbackContextType | undefined>(undefined);

export const FeedbackProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirm, setConfirm] = useState<(ConfirmOptions & { isOpen: boolean }) | null>(null);
  const [mounted, setMounted] = useState(false);

  // Tracks client-side mount to enable portal rendering without hydration mismatches.
  useEffect(() => {
    setMounted(true);
  }, []);

  // Displays a toast notification. Automatically dismisses after 4 seconds.
  const showToast = useCallback((message: string, type: ToastType = "info") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4000);
  }, []);

  // Opens a confirmation modal with custom title, message, and callbacks.
  const showConfirm = useCallback(({ title, message, onConfirm, onCancel }: ConfirmOptions) => {
    setConfirm({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirm(null);
      },
      onCancel: () => {
        if (onCancel) onCancel();
        setConfirm(null);
      },
    });
  }, []);

  const feedbackValue = useMemo(() => ({ showToast, showConfirm }), [showToast, showConfirm]);

  return (
    <FeedbackContext.Provider value={feedbackValue}>
      {children}

      {/* Toast notification container rendered directly to document.body via portal. */}
      {mounted && typeof document !== "undefined" && createPortal(
        <div
          style={{ zIndex: 999999 }}
          className="fixed top-5 left-4 right-4 sm:top-6 sm:left-auto sm:right-6 sm:w-full sm:max-w-sm pointer-events-none select-none flex flex-col gap-2.5 font-sans"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto bg-slate-900 text-white dark:bg-slate-800 border border-slate-700/80 rounded-2xl p-4 shadow-2xl flex items-start gap-3 w-full max-w-full sm:max-w-sm mx-auto transition-all duration-300 animate-fadein"
              style={{ borderLeft: "4px solid #C5A880" }}
            >
              {toast.type === "success" && <CheckCircle size={18} className="text-emerald-400 mt-0.5 shrink-0" />}
              {toast.type === "error" && <AlertTriangle size={18} className="text-rose-400 mt-0.5 shrink-0" />}
              {toast.type === "info" && <Info size={18} className="text-[#C5A880] mt-0.5 shrink-0" />}

              <div className="flex-1 text-left min-w-0">
                <p className="text-xs text-slate-100 font-sans font-semibold leading-relaxed break-words">
                  {toast.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
                className="text-slate-400 hover:text-white transition-colors p-1 cursor-pointer shrink-0"
                aria-label="Close notification"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>,
        document.body
      )}

      {/* Confirmation dialog modal rendered via portal with guaranteed top-level z-index */}
      {mounted && confirm?.isOpen && typeof document !== "undefined" && createPortal(
        <div 
          style={{ zIndex: 999999 }} 
          className="fixed inset-0 flex items-center justify-center p-4 select-none font-sans"
        >
          <div
            onClick={confirm.onCancel}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm animate-fadein"
          />
          <div
            className="relative bg-[var(--card-bg)] border border-[var(--border)] rounded-3xl p-6 w-full max-w-sm shadow-2xl z-10 animate-fadein text-left"
            role="dialog"
            aria-modal="true"
          >
            <h4 className="font-serif text-base text-[var(--text)] font-semibold tracking-wide">
              {confirm.title}
            </h4>
            <p className="text-xs text-[var(--muted)] mt-2.5 leading-relaxed font-light">
              {confirm.message}
            </p>

            <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-[var(--border)]/40">
              <button
                type="button"
                onClick={confirm.onCancel}
                className="px-4 py-2 border border-[var(--border)] text-[var(--text)]/80 hover:text-[var(--text)] text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirm.onConfirm}
                className="px-5 py-2 bg-[var(--gold)] text-black text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer hover:bg-white"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </FeedbackContext.Provider>
  );
};

export const useFeedback = () => {
  const context = useContext(FeedbackContext);
  if (!context) {
    throw new Error("useFeedback must be used within a FeedbackProvider");
  }
  return context;
};
