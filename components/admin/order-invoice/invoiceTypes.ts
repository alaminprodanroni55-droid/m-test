// components/admin/order-invoice/invoiceTypes.ts
//
// Field-normalized order line shape used by the invoice document views.

export interface OrderItemRow {
  id?: number;
  title: string;
  variant: string;
  size: string;
  quantity: number;
  isFreeGift: boolean;
  price: number;
  image: string;
}
