// app/admin/AdminThemeToggle.tsx
// This component provides a dark/light theme toggle button for the admin interface.
// It uses Next.js Theme Provider and implements a smooth circular ripple transition
// when switching themes, leveraging the View Transition API where supported.
// For browsers that do not support the API or have reduced motion enabled,
// it falls back to a standard theme toggle without animation.

"use client";

import React, { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";

export default function AdminThemeToggle() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Wait until the component is mounted to avoid hydration mismatches,
  // since the theme is only known on the client side.
  useEffect(() => {
    setMounted(true);
  }, []);

  // Handles the theme toggle with a circular ripple effect using the View Transition API.
  // The ripple originates from the click position and expands outward.
  const toggleDarkMode = async (e: React.MouseEvent<HTMLButtonElement>): Promise<void> => {
    const nextTheme = resolvedTheme === "dark" ? "light" : "dark";

    // Check if the View Transition API is available and the user has not requested reduced motion.
    if (
      typeof document !== "undefined" &&
      "startViewTransition" in document &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const x = e.clientX;
      const y = e.clientY;
      // Calculate the maximum radius needed to cover the entire viewport from the click point.
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      // Start the view transition, which will apply the theme change.
      const transition = (document as unknown as { startViewTransition: (cb: () => void) => { ready: Promise<void> } }).startViewTransition(() => {
        setTheme(nextTheme);
      });

      // Once the transition is ready, animate the pseudo-element with a clip-path circle.
      await transition.ready.then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 500,
            easing: "cubic-bezier(0.16, 1, 0.3, 1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      });
    } else {
      // Fallback for browsers without View Transition API or with reduced motion.
      setTheme(nextTheme);
    }
  };

  // Render a placeholder while the component is not mounted to prevent a flash of incorrect theme.
  if (!mounted) {
    return <div className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--card-bg)] animate-pulse" />;
  }

  return (
    <button
      type="button"
      onClick={toggleDarkMode}
      aria-label="Toggle dark mode"
      className="w-8 h-8 border border-[var(--border)] rounded-lg hover:border-[var(--gold)] text-[var(--text)] hover:text-[var(--gold)] flex items-center justify-center transition-all bg-[var(--card-bg)] cursor-pointer active:scale-95 group overflow-hidden"
    >
      {resolvedTheme === "dark" ? (
        <Sun size={15} className="text-[var(--gold)] transition-transform duration-500 group-hover:rotate-90" />
      ) : (
        <Moon size={15} className="transition-transform duration-500 group-hover:-rotate-45" />
      )}
    </button>
  );
}
