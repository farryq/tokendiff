import fs from 'node:fs';
import path from 'node:path';
import type { TokenDiffReport } from './analyzer.js';

export interface TokendiffConfig {
  model?: string;
  budget?: number;
  budgetUsd?: number;
  ignorePatterns?: string[];
}

export function loadConfig(baseDir: string, explicitPath?: string): TokendiffConfig {
  const candidate = explicitPath
    ? path.resolve(explicitPath)
    : path.join(path.resolve(baseDir), '.tokendiffrc.json');
  if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) return {};
  return JSON.parse(fs.readFileSync(candidate, 'utf8')) as TokendiffConfig;
}

export function renderSarifReport(report: TokenDiffReport): string {
  const flagged = report.files.filter((f) => f.isNoise || f.tokens >= 4000);
  return JSON.stringify(
    {
      $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
      version: '2.1.0',
      runs: [
        {
          tool: {
            driver: {
              name: 'tokendiff',
              version: '0.4.0',
              informationUri: 'https://github.com/farryq/tokendiff',
            },
          },
          results: flagged.map((f) => ({
            ruleId: f.isNoise ? `TKD001-NOISE-${f.category.toUpperCase()}` : 'TKD002-OVERSIZED-FILE',
            level: f.tokens >= 8000 ? 'warning' : 'note',
            message: {
              text: `File "${f.file}" adds ${f.tokens.toLocaleString()} tokens (${f.pctOfDiff.toFixed(1)}% of PR diff, category=${f.category}).`,
            },
            locations: [{ physicalLocation: { artifactLocation: { uri: f.file }, region: { startLine: 1 } } }],
          })),
        },
      ],
    },
    null,
    2
  );
}
