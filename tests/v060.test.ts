import { describe, expect, it } from "vitest";
import { analyzeUnifiedDiff, buildDemoDiff, summarizeContextFit } from "../src/index.js";

describe("tokendiff v0.6.0 context-window fit summary", () => {
  it("calculates raw vs filtered context window percentages across major models", () => {
    const report = analyzeUnifiedDiff(buildDemoDiff());
    const fit = summarizeContextFit(report);
    expect(fit.length).toBeGreaterThanOrEqual(4);
    const sonnet = fit.find((f) => f.model === "claude-sonnet-4-5");
    expect(sonnet).toBeDefined();
    expect(sonnet!.filteredPct).toBeLessThanOrEqual(sonnet!.rawPct);
  });
});
