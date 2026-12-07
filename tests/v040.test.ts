import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyzeUnifiedDiff, buildDemoDiff } from '../src/analyzer.js';
import { loadConfig, renderSarifReport } from '../src/config_sarif.js';

describe('tokendiff v0.4.0 SARIF & config', () => {
  it('emits valid SARIF 2.1.0 for bloated files and loads .tokendiffrc.json', () => {
    const rep = analyzeUnifiedDiff(buildDemoDiff());
    const sarif = JSON.parse(renderSarifReport(rep));
    expect(sarif.version).toBe('2.1.0');
    expect(sarif.runs[0].tool.driver.name).toBe('tokendiff');
    expect(sarif.runs[0].results.length).toBeGreaterThanOrEqual(1);

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tokendiff-v4-'));
    fs.writeFileSync(path.join(tmp, '.tokendiffrc.json'), JSON.stringify({ budgetUsd: 0.25 }), 'utf8');
    expect(loadConfig(tmp).budgetUsd).toBe(0.25);
    fs.rmSync(tmp, { recursive: true, force: true });
  });
});
