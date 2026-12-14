// components/admin/dashboard/LayoutBuilderPanel.tsx
//
// Homepage layout builder surface. The import actions are shared with
// the overview tab, so the hook lives in the dashboard parent and the
// full hook bundle is passed down as a typed `api` object.

"use client";

import type { useAdminLayoutBuilder } from "@/hooks/admin/useAdminLayoutBuilder";

import { LayoutBuilderTab } from "@/components/admin/dashboard/tabRegistry";

export const LayoutBuilderPanel = ({ api }: { api: ReturnType<typeof useAdminLayoutBuilder> }) => (
  <LayoutBuilderTab
    homeSections={api.homeSections}
    isLayoutDirty={api.isLayoutDirty}
    isSavingLayout={api.isSavingLayout}
    moveSection={api.moveSection}
    saveHomepageLayout={api.saveHomepageLayout}
    toggleSectionVisibility={api.toggleSectionVisibility}
    setHomeSections={api.setHomeSections}
  />
);
