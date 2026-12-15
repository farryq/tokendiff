import { MODEL_INPUT_USD_PER_1M, type TokenDiffReport } from './analyzer.js';

export interface ContextWindowFit {
  model: string;
  windowTokens: number;
  rawPct: number;
  filteredPct: number;
  rawFits: boolean;
  filteredFits: boolean;
}

const CONTEXT_WINDOWS: Array<{ model: string; windowTokens: number }> = [
  { model: 'deepseek-r1', windowTokens: 64_000 },
  { model: 'gpt-4o', windowTokens: 128_000 },
  { model: 'claude-sonnet-4-5', windowTokens: 200_000 },
  { model: 'gemini-2.5-pro', windowTokens: 1_000_000 },
];

export function summarizeContextFit(report: TokenDiffReport): ContextWindowFit[] {
  return CONTEXT_WINDOWS.map(({ model, windowTokens }) => {
    const rawPct = Number(((report.totalTokens / windowTokens) * 100).toFixed(1));
    const filteredPct = Number(((report.signalTokens / windowTokens) * 100).toFixed(1));
    return {
      model,
      windowTokens,
      rawPct,
      filteredPct,
      rawFits: report.totalTokens <= windowTokens,
      filteredFits: report.signalTokens <= windowTokens,
    };
  });
}

export interface ModelCostRow {
  model: string;
  usdPer1M: number;
  rawCostUsd: number;
  filteredCostUsd: number;
  savedUsd: number;
}

export function compareModelCosts(report: TokenDiffReport): ModelCostRow[] {
  return Object.entries(MODEL_INPUT_USD_PER_1M).map(([model, usdPer1M]) => {
    const rawCostUsd = Math.round((report.totalTokens / 1_000_000) * usdPer1M * 10000) / 10000;
    const filteredCostUsd = Math.round((report.signalTokens / 1_000_000) * usdPer1M * 10000) / 10000;
    return {
      model,
      usdPer1M,
      rawCostUsd,
      filteredCostUsd,
      savedUsd: Math.round((rawCostUsd - filteredCostUsd) * 10000) / 10000,
    };
  });
}

export function renderModelComparisonTable(rows: ModelCostRow[]): string {
  const lines = [
    '',
    '  Multi-Model PR Review Cost Comparison:',
    '  Model                Raw USD    Filtered USD   Saved USD',
    '  ────────────────────────────────────────────────────────',
  ];
  for (const r of rows) {
    lines.push(
      `  ${r.model.padEnd(20)} $${r.rawCostUsd.toFixed(4).padEnd(9)} $${r.filteredCostUsd.toFixed(4).padEnd(13)} $${r.savedUsd.toFixed(4)}`
    );
  }
  return lines.join('\n') + '\n';
}

export function renderPrCommentMarkdown(report: TokenDiffReport): string {
  const topFiles = report.files
    .slice(0, 10)
    .map(
      (f) =>
        `| \`${f.file}\` | ${f.category} | ${f.tokens.toLocaleString()} | ${f.pctOfDiff.toFixed(1)}% |`
    )
    .join('\n');

  return `<!-- tokendiff-pr-summary -->
### 🔬 tokendiff — PR LLM Token Weight

| Metric | Raw Diff | High-Signal (\`--filter\`) |
| :--- | ---: | ---: |
| **Tokens** | ${report.totalTokens.toLocaleString()} | **${report.signalTokens.toLocaleString()}** (${report.noisePct.toFixed(1)}% noise stripped) |
| **Est. Review Cost** | $${report.estCostUsd.toFixed(4)} | **$${report.filteredCostUsd.toFixed(4)}** |

<details>
<summary>Top ${Math.min(10, report.files.length)} heaviest files (${report.totalFiles} total)</summary>

| File | Category | Tokens | Share |
| :--- | :--- | ---: | ---: |
${topFiles}

</details>
`;
}
