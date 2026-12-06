import { describe, expect, it } from 'vitest';
import { analyzeUnifiedDiff, buildDemoDiff } from '../src/analyzer.js';
import { compareModelCosts, renderPrCommentMarkdown } from '../src/compare.js';

describe('tokendiff v0.3.0 compare-models & PR comment', () => {
  it('computes multi-model review cost comparison and collapsible PR comment', () => {
    const rep = analyzeUnifiedDiff(buildDemoDiff());
    const rows = compareModelCosts(rep);
    expect(rows.length).toBeGreaterThanOrEqual(5);
    expect(rows.every((r) => r.rawCostUsd >= r.filteredCostUsd)).toBe(true);

    const comment = renderPrCommentMarkdown(rep);
    expect(comment).toContain('<!-- tokendiff-pr-summary -->');
    expect(comment).toContain('<details>');
  });
});
