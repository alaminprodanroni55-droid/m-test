// __tests__/unit/usePatronAvatar.test.tsx
// Verifies the shared patron-avatar hook: simultaneous mounts (header +
// bottom bar) collapse into a single /api/patron request, the resolved
// image is delivered to every subscriber, and a session-key change
// triggers a fresh fetch.

import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { usePatronAvatar } from "@/hooks/usePatronAvatar";

describe("usePatronAvatar", () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
  });

  it("collapses simultaneous mounts into one /api/patron request", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ image: "/avatar.png" }),
    });

    const first = renderHook(() => usePatronAvatar(null));
    const second = renderHook(() => usePatronAvatar(null));

    await waitFor(() => expect(first.result.current).toBe("/avatar.png"));
    expect(second.result.current).toBe("/avatar.png");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("falls back to null when the patron API fails", async () => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });

    const { result } = renderHook(() => usePatronAvatar(null));

    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await waitFor(() => expect(result.current).toBeNull());
  });

  it("refetches when the session key changes", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ image: "/avatar.png" }),
    });

    const { result, rerender } = renderHook(
      ({ key }: { key: string | null }) => usePatronAvatar(key),
      { initialProps: { key: null as string | null } }
    );

    await waitFor(() => expect(result.current).toBe("/avatar.png"));

    rerender({ key: "user@example.com" });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});
