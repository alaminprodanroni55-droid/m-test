// components/cart/CartItemsList.tsx
//
// Scrollable list of cart item rows.

"use client";

import type { FC } from "react";
import type { CartItem } from "@/types/ecommerce";
import { CartItemRow } from "@/components/cart/CartItemRow";


// ─── Cart Items List ──────────────────────────────────────────────────
// Renders all cart items, delegating each to CartItemRow.
interface CartItemsListProps {
  items: CartItem[];
  updateQuantity: (cartItemId: string, delta: number) => void;
  removeItem: (cartItemId: string) => void;
}

export const CartItemsList: FC<CartItemsListProps> = ({
  items,
  updateQuantity,
  removeItem,
}) => (
  <>
    {items.map((item) => (
      <CartItemRow
        key={item.cartItemId}
        item={item}
        updateQuantity={updateQuantity}
        removeItem={removeItem}
      />
    ))}
  </>
);
