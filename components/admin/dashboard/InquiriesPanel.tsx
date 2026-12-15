// components/admin/dashboard/InquiriesPanel.tsx
//
// Customer inquiries surface. Owns its data hook so the dashboard parent
// stays slim; the hook stays mounted (state preserved across tab
// switches) while inactive tabs render nothing.

"use client";

import type { PatronWallet } from "@/types/admin";
import { useAdminInquiries } from "@/hooks/admin/useAdminInquiries";

import { InquiriesTab, InquiryDetailModal } from "@/components/admin/dashboard/tabRegistry";

export const InquiriesPanel = ({ active, patrons }: { active: boolean; patrons: PatronWallet[] }) => {
  const {
    inquiries,
    isLoadingInquiries,
    selectedInquiry,
    setSelectedInquiry,
    handleDeleteInquiry,
    markInquiryStatus,
  } = useAdminInquiries({ active });

  return (
    <>
      {active && (
        <InquiriesTab
          handleDeleteInquiry={handleDeleteInquiry}
          inquiries={inquiries}
          isLoadingInquiries={isLoadingInquiries}
          patrons={patrons}
          setSelectedInquiry={setSelectedInquiry}
          markInquiryStatus={markInquiryStatus}
        />
      )}

      {selectedInquiry && (
        <InquiryDetailModal
          selectedInquiry={selectedInquiry}
          setSelectedInquiry={setSelectedInquiry}
          markInquiryStatus={markInquiryStatus}
        />
      )}
    </>
  );
};
