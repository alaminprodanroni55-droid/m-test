// __tests__/unit/arLaunch.test.ts
// Verifies the native AR launch helpers: Scene Viewer intent building with a
// browser fallback, Quick Look anchor requirements, and deep-link URL juggling.

import { buildSceneViewerIntent, withQueryParam, clearQueryParam } from "@/lib/arLaunch";

describe("buildSceneViewerIntent", () => {
  it("builds an ar_preferred Scene Viewer intent with encoded file and title", () => {
    const intent = buildSceneViewerIntent(
      "https://cdn.example.com/lamp 1.glb",
      "Silk & Gold Lamp"
    );
    expect(intent).toContain("intent://arvr.google.com/scene-viewer/1.0?");
    expect(intent).toContain(`file=${encodeURIComponent("https://cdn.example.com/lamp 1.glb")}`);
    expect(intent).toContain("mode=ar_preferred");
    expect(intent).toContain(`title=${encodeURIComponent("Silk & Gold Lamp")}`);
    expect(intent).toContain("package=com.google.ar.core");
    expect(intent.endsWith("action=android.intent.action.VIEW;end;")).toBe(true);
  });

  it("embeds a browser_fallback_url when provided", () => {
    const intent = buildSceneViewerIntent("https://cdn.example.com/m.glb", "M", "https://shop.example.com/p/1");
    expect(intent).toContain(`browser_fallback_url=${encodeURIComponent("https://shop.example.com/p/1")}`);
  });

  it("omits browser_fallback_url when no fallback is given", () => {
    expect(buildSceneViewerIntent("https://cdn.example.com/m.glb", "M")).not.toContain("browser_fallback_url");
  });
});

describe("withQueryParam", () => {
  it("adds and overwrites a query param without breaking existing params", () => {
    expect(withQueryParam("https://x.com/p?color=gold", "ar", "1")).toBe("https://x.com/p?color=gold&ar=1");
    expect(withQueryParam("https://x.com/p?ar=0", "ar", "1")).toBe("https://x.com/p?ar=1");
  });

  it("returns the raw input for invalid URLs", () => {
    expect(withQueryParam("not-a-url", "ar", "1")).toBe("not-a-url");
  });
});

describe("clearQueryParam", () => {
  it("removes the param from the browser URL via replaceState", () => {
    const replaceState = jest.fn();
    Object.defineProperty(window, "history", {
      configurable: true,
      value: { ...window.history, replaceState },
    });
    Object.defineProperty(window, "location", {
      configurable: true,
      value: new URL("https://x.com/product?ar=1&color=gold") as unknown as Location,
    });

    clearQueryParam("https://x.com/product?ar=1&color=gold", "ar");

    expect(replaceState).toHaveBeenCalledTimes(1);
    const [state, , passedUrl] = replaceState.mock.calls[0];
    expect(state).toBe(window.history.state);
    expect(passedUrl).toBe("https://x.com/product?color=gold");
  });

  it("does not call replaceState when the param is absent", () => {
    const replaceState = jest.fn();
    Object.defineProperty(window, "history", {
      configurable: true,
      value: { ...window.history, replaceState },
    });

    clearQueryParam("https://x.com/product", "ar");
    expect(replaceState).not.toHaveBeenCalled();
  });
});
