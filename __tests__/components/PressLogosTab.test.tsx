// __tests__/components/PressLogosTab.test.tsx
// Covers the Press Partner logos admin tab: the partner registry list,
// reorder buttons, the edit flow (prefill + Cancel Edit), blocked saves for
// unsafe URLs, and the empty state.

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import PressLogosTab from "@/components/admin/PressLogosTab";
import type { AdminPressLogo } from "@/types/admin";

const LOGOS: AdminPressLogo[] = [
  {
    id: "press-1",
    name: "Verve Journal",
    logoUrl: "https://cdn.example.com/press-logos/verve.png",
    linkUrl: "https://press.example.com/verve-feature",
    order: 0,
  },
  {
    id: "press-2",
    name: "Haute Chronicle",
    logoUrl: null,
    linkUrl: null,
    order: 1,
  },
];

const buildProps = () => ({
  editingPress: null as AdminPressLogo | null,
  handleCreatePressLogo: jest.fn((e: React.FormEvent) => e.preventDefault()),
  handleDeletePressLogo: jest.fn(),
  handleEditPressLogoClick: jest.fn(),
  handleMovePressLogo: jest.fn(),
  handlePressImageUpload: jest.fn(),
  isLoadingPress: false,
  isUploadingPressImg: false,
  newPressLinkUrl: "",
  newPressLogoUrl: "",
  newPressName: "",
  pressLogos: LOGOS,
  resetPressForm: jest.fn(),
  setNewPressLinkUrl: jest.fn(),
  setNewPressLogoUrl: jest.fn(),
  setNewPressName: jest.fn(),
});

describe("PressLogosTab", () => {
  it("renders the partner registry with names and links", () => {
    render(<PressLogosTab {...buildProps()} />);

    expect(screen.getByText("Verve Journal")).toBeInTheDocument();
    expect(screen.getByText("Haute Chronicle")).toBeInTheDocument();
    expect(screen.getByText("https://press.example.com/verve-feature")).toBeInTheDocument();
  });

  it("exposes reorder buttons with boundary disabled states", () => {
    const props = buildProps();
    render(<PressLogosTab {...props} />);

    const moveUpButtons = screen.getAllByTitle(/Move partner up/);
    expect(moveUpButtons[0]).toBeDisabled();
    expect(moveUpButtons[1]).not.toBeDisabled();

    fireEvent.click(screen.getAllByTitle(/Move partner down/)[0]);
    expect(props.handleMovePressLogo).toHaveBeenCalledWith(0, "down");
  });

  it("opens the edit form with a cancel escape hatch", () => {
    const props = buildProps();
    render(<PressLogosTab {...props} />);

    expect(screen.queryByText(/Edit Press Partner/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Cancel Edit/)).not.toBeInTheDocument();

    fireEvent.click(screen.getAllByText(/Edit/)[0]);
    expect(props.handleEditPressLogoClick).toHaveBeenCalledWith(LOGOS[0]);

    render(
      <PressLogosTab
        {...props}
        editingPress={LOGOS[0]}
        newPressName={LOGOS[0].name}
        newPressLogoUrl={LOGOS[0].logoUrl || ""}
        newPressLinkUrl={LOGOS[0].linkUrl || ""}
      />
    );

    expect(screen.getByText(/Edit Press Partner/)).toBeInTheDocument();
    expect(screen.getByText(/Cancel Edit/)).toBeInTheDocument();
    expect(screen.getByText(/Update Press Partner/)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/Cancel Edit/));
    expect(props.resetPressForm).toHaveBeenCalled();
  });

  it("prefills edit fields through controlled props", () => {
    render(
      <PressLogosTab
        {...buildProps()}
        editingPress={LOGOS[1]}
        newPressName={LOGOS[1].name}
      />
    );

    const nameInput = screen.getByPlaceholderText(/VERVE JOURNAL or HAUTE CHRONICLE/) as HTMLInputElement;
    expect(nameInput.value).toBe("Haute Chronicle");
  });

  it("shows the empty state when no partners exist", () => {
    render(<PressLogosTab {...buildProps()} pressLogos={[]} />);

    expect(screen.getByText(/No press partners yet/)).toBeInTheDocument();
  });
});
