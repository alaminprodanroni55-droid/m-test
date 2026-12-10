// components/admin/dashboard/SizeChartsPanel.tsx
//
// Size chart management surface. The sizeCharts list is shared with the
// product form modal, so the hook lives in the dashboard parent and the
// full hook bundle is passed down as a typed `api` object.

"use client";

import { useFeedback } from "@/context/FeedbackContext";
import type { useAdminSizeCharts } from "@/hooks/admin/useAdminSizeCharts";

import { SizeChartsTab } from "@/components/admin/dashboard/tabRegistry";

export const SizeChartsPanel = ({ api }: { api: ReturnType<typeof useAdminSizeCharts> }) => {
  const { showToast } = useFeedback();

  return (
    <SizeChartsTab
      chartNameInput={api.chartNameInput}
      setChartNameInput={api.setChartNameInput}
      chartGuideImageInput={api.chartGuideImageInput}
      setChartGuideImageInput={api.setChartGuideImageInput}
      chartInstructionsInput={api.chartInstructionsInput}
      setChartInstructionsInput={api.setChartInstructionsInput}
      chartHeadersInput={api.chartHeadersInput}
      setChartHeadersInput={api.setChartHeadersInput}
      chartRowsInput={api.chartRowsInput}
      setChartRowsInput={api.setChartRowsInput}
      editingChart={api.editingChart}
      handleAddChartRow={api.handleAddChartRow}
      handleChartGuideImageUpload={api.handleChartGuideImageUpload}
      handleCreateSizeChart={api.handleCreateSizeChart}
      handleEditChartClick={api.handleEditChartClick}
      isUploadingChartImg={api.isUploadingChartImg}
      resetChartForm={api.resetChartForm}
      showToast={showToast}
      sizeCharts={api.sizeCharts}
      deleteSizeChart={api.deleteSizeChart}
    />
  );
};
