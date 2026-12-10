// components/admin/order-invoice/InvoiceView.tsx
//
// Customer invoice document body — composes header, verification,
// address, itemized table and financial breakdown sections.

"use client";

import type { InvoiceData } from "@/components/admin/order-invoice/useInvoiceData";
import { InvoiceHeader } from "@/components/admin/order-invoice/InvoiceHeader";
import { PaymentVerificationBox } from "@/components/admin/order-invoice/PaymentVerificationBox";
import { InvoiceEditForm } from "@/components/admin/order-invoice/InvoiceEditForm";
import { AddressCards } from "@/components/admin/order-invoice/AddressCards";
import { InvoiceItemsTable } from "@/components/admin/order-invoice/InvoiceItemsTable";
import { InvoiceFinanceBreakdown } from "@/components/admin/order-invoice/InvoiceFinanceBreakdown";

export const InvoiceView = ({ data, isForPrint = false }: { data: InvoiceData; isForPrint?: boolean }) => {
  const { storeSettings } = data;

  return (
    <div className="space-y-4 font-sans text-left p-2 sm:p-4 bg-white text-slate-900 w-full">
      <InvoiceHeader data={data} isForPrint={isForPrint} />

      <PaymentVerificationBox data={data} />

      <div className="space-y-4 text-xs">
        {data.isEditingInvoice ? <InvoiceEditForm data={data} /> : <AddressCards data={data} />}

        <InvoiceItemsTable data={data} />
        <InvoiceFinanceBreakdown data={data} />

        <div className="pt-4 border-t border-slate-200 text-center space-y-1">
          <p className="font-serif text-xs font-bold text-slate-800">
            Thank you for shopping with us!
          </p>
          <p className="text-[8.5px] text-slate-400 font-light">
            For any queries, contact our concierge at {storeSettings?.supportEmail || "support@maison.com"}.
          </p>
        </div>
      </div>
    </div>
  );
};
