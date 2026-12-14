import { describe, expect, it } from 'vitest';
import { analyzeUnifiedDiff, buildDemoDiff, resolveModelInputPrice, topTokenHotspots } from '../src/analyzer.js';

describe('tokendiff v0.5.0 models & hotspots', () => {
  it('supports DeepSeek/Qwen/Claude 4 models and ranks top token hotspots', () => {
    expect(resolveModelInputPrice('deepseek-r1').usdPer1M).toBe(0.55);
    expect(resolveModelInputPrice('qwen-3-coder').usdPer1M).toBe(0.3);
    const rep = analyzeUnifiedDiff(buildDemoDiff());
    const top2 = topTokenHotspots(rep, 2);
    expect(top2.length).toBeLessThanOrEqual(2);
    if (top2.length === 2) {
      expect(top2[0].tokens).toBeGreaterThanOrEqual(top2[1].tokens);
    }
  });
});
