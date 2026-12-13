// __tests__/unit/sourcingConfig.test.ts
// Unit tests for the shared sourcing-config parser in lib/sourcing.ts:
// legacy array configs, the current { enabled, stages } object, stringified
// variants, malformed JSON, and the derived coordinate label.

import {
  formatCoordinates,
  isValidLatitude,
  isValidLongitude,
  parseSourcingConfig,
  withStageIds,
} from "@/lib/sourcing";

const stage = {
  phase: "Phase 1: Raw Fiber Harvesting",
  location: "Inner Mongolia, Gobi",
  coordinates: "43.80° N, 111.80° E",
  artisan: "Nomadic Herders Guild",
  carbonOffset: "Cruelty-Free Fibers",
  details: "Ethically gathered fibers.",
  lat: 43.8,
  lng: 111.8,
};

describe("parseSourcingConfig", () => {
  it("treats absent config as disabled", () => {
    expect(parseSourcingConfig(undefined)).toEqual({ enabled: false, stages: [] });
    expect(parseSourcingConfig(null)).toEqual({ enabled: false, stages: [] });
  });

  it("parses the current { enabled, stages } object", () => {
    const parsed = parseSourcingConfig({ enabled: true, stages: [stage] });
    expect(parsed.enabled).toBe(true);
    expect(parsed.stages).toHaveLength(1);
  });

  it("honours enabled: false with stages still present", () => {
    const parsed = parseSourcingConfig({ enabled: false, stages: [stage] });
    expect(parsed.enabled).toBe(false);
    expect(parsed.stages).toHaveLength(1);
  });

  it("treats a legacy non-empty array as enabled", () => {
    const parsed = parseSourcingConfig([stage]);
    expect(parsed.enabled).toBe(true);
    expect(parsed.stages).toEqual([stage]);
  });

  it("treats a legacy empty array as disabled", () => {
    expect(parseSourcingConfig([]).enabled).toBe(false);
  });

  it("parses stringified JSON configs", () => {
    const parsed = parseSourcingConfig(JSON.stringify({ enabled: true, stages: [stage] }));
    expect(parsed.enabled).toBe(true);
    expect(parsed.stages[0].location).toBe("Inner Mongolia, Gobi");
  });

  it("falls back to disabled on malformed JSON", () => {
    expect(parseSourcingConfig("{not json")).toEqual({ enabled: false, stages: [] });
  });
});

describe("coordinate helpers", () => {
  it("formats positive values as N/E and negative as S/W", () => {
    expect(formatCoordinates(43.8, 111.8)).toBe("43.80° N, 111.80° E");
    expect(formatCoordinates(-33.87, -70.71)).toBe("33.87° S, 70.71° W");
  });

  it("validates GPS ranges", () => {
    expect(isValidLatitude(43.8)).toBe(true);
    expect(isValidLatitude(-90)).toBe(true);
    expect(isValidLatitude(90.1)).toBe(false);
    expect(isValidLatitude("43.8" as unknown)).toBe(false);
    expect(isValidLongitude(111.8)).toBe(true);
    expect(isValidLongitude(-180)).toBe(true);
    expect(isValidLongitude(180.5)).toBe(false);
  });
});

describe("withStageIds", () => {
  it("assigns ids to stages missing one and preserves existing ids", () => {
    const result = withStageIds([{ ...stage }, { ...stage, id: "stg-fixed" }]);
    expect(result[0].id).toBeTruthy();
    expect(result[1].id).toBe("stg-fixed");
  });
});
