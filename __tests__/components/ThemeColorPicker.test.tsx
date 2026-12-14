// __tests__/components/ThemeColorPicker.test.tsx
// Verifies the admin color picker text field keeps a local draft so every
// keystroke registers, commits only valid colors, and flags invalid drafts
// with a red border instead of freezing the input.

import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ColorPicker } from "@/app/admin/theme-options/ThemeOptionsClient";

describe("ColorPicker text input", () => {
  const setup = (value = "#C5A880") => {
    const onChange = jest.fn();
    render(<ColorPicker label="Primary Color" value={value} onChange={onChange} />);
    const textInput = screen.getByRole("textbox") as HTMLInputElement;
    const colorInput = document.querySelector('input[type="color"]') as HTMLInputElement;
    return { onChange, textInput, colorInput };
  };

  it("keeps an invalid partial keystroke visible in the draft without committing", () => {
    const { onChange, textInput } = setup();

    fireEvent.change(textInput, { target: { value: "#A" } });

    expect(textInput.value).toBe("#A");
    expect(onChange).not.toHaveBeenCalled();
    expect(textInput.className).toContain("border-red-500");
  });

  it("commits once the draft becomes a valid color", () => {
    const { onChange, textInput } = setup();

    fireEvent.change(textInput, { target: { value: "#A" } });
    fireEvent.change(textInput, { target: { value: "#AAB" } });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("#AAB");
    expect(textInput.className).not.toContain("border-red-500");
  });

  it("allows clearing the field without freezing the input", () => {
    const { onChange, textInput } = setup();

    fireEvent.change(textInput, { target: { value: "" } });

    expect(textInput.value).toBe("");
    expect(onChange).not.toHaveBeenCalled();
    expect(textInput.className).toContain("border-red-500");
  });

  it("rejects non-color words but keeps them editable", () => {
    const { onChange, textInput } = setup();

    fireEvent.change(textInput, { target: { value: "red" } });

    expect(textInput.value).toBe("red");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("re-syncs the draft when the committed value changes externally", () => {
    const onChange = jest.fn();
    const { rerender } = render(
      <ColorPicker label="Primary Color" value="#C5A880" onChange={onChange} />
    );

    fireEvent.change(screen.getByRole("textbox"), { target: { value: "#A" } });
    rerender(<ColorPicker label="Primary Color" value="#FFFFFF" onChange={onChange} />);

    expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("#FFFFFF");
  });

  it("commits selections from the native color input", () => {
    const { onChange, colorInput } = setup();

    fireEvent.change(colorInput, { target: { value: "#123456" } });

    expect(onChange).toHaveBeenCalledWith("#123456");
  });

  it("normalizes non-6-digit values for the native color input", () => {
    const { colorInput } = setup("#ABC");

    expect(colorInput.value.toLowerCase()).toBe("#aabbcc");
  });
});
