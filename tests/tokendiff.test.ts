import { describe, expect, it } from 'vitest';
import {
  analyzeUnifiedDiff,
  buildDemoDiff,
  filterHighSignalDiff,
  resolveModelInputPrice,
} from '../src/analyzer.js';
import { renderHtmlReport, renderMarkdownReport } from '../src/reporter.js';

describe('tokendiff', () => {
  it('separates lockfile and dist noise from high-signal code changes and filters cleanly', () => {
    const demo = buildDemoDiff();
    const report = analyzeUnifiedDiff(demo, { budget: 1000 });

    expect(report.totalFiles).toBe(3);
    expect(report.noisePct).toBeGreaterThan(80);
    expect(report.signalTokens).toBeLessThan(report.noiseTokens);
    expect(report.budgetExceeded).toBe(false);

    const filtered = filterHighSignalDiff(report);
    expect(filtered).toContain('src/auth.ts');
    expect(filtered).not.toContain('package-lock.json');
    expect(filtered).not.toContain('dist/bundle.min.js');

    expect(renderMarkdownReport(report)).toContain('tokendiff PR Context Report');
    expect(renderHtmlReport(report)).toContain('<!doctype html>');
  });

  it('flags budgetExceeded when high-signal tokens exceed budget', () => {
    const report = analyzeUnifiedDiff(buildDemoDiff(), { budget: 10 });
    expect(report.budgetExceeded).toBe(true);
  });

  it('resolves model input pricing accurately and rejects unknown models', () => {
    expect(resolveModelInputPrice('claude-opus-4-5').usdPer1M).toBe(15.0);
    expect(resolveModelInputPrice('gpt-5').usdPer1M).toBe(1.25);
    expect(() => resolveModelInputPrice('nonexistent-model')).toThrow(/Unknown model/);
  });
});
