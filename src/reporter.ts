import chalk from 'chalk';
import Table from 'cli-table3';
import type { TokenDiffReport } from './analyzer.js';

export function renderTerminalReport(report: TokenDiffReport): string {
  const lines: string[] = [];
  lines.push(chalk.bold.cyan('\n  tokendiff — Git Diff & PR LLM Token Weigher\n'));

  const table = new Table({
    head: ['File', '+/-', 'Tokens', '% Diff', 'Class'],
    style: { head: ['cyan'] },
  });

  for (const f of report.files) {
    const badge = f.isNoise
      ? chalk.red(f.category)
      : f.category === 'oversized'
        ? chalk.yellow('oversized')
        : chalk.green('signal');
    table.push([
      f.file,
      `+${f.addedLines}/-${f.removedLines}`,
      f.tokens.toLocaleString(),
      `${f.pctOfDiff}%`,
      badge,
    ]);
  }
  lines.push(table.toString());

  lines.push(
    `\n  Raw diff     : ${chalk.bold(report.totalTokens.toLocaleString())} tokens ($${report.estCostUsd.toFixed(4)} / review)`
  );
  lines.push(
    `  Noise bloat  : ${chalk.red(report.noiseTokens.toLocaleString())} tokens (${report.noisePct}% lockfiles/dist/snapshots)`
  );
  lines.push(
    `  High-signal  : ${chalk.green.bold(report.signalTokens.toLocaleString())} tokens ($${report.filteredCostUsd.toFixed(4)} / review) — use ${chalk.cyan('--filter')} to pipe clean diff`
  );

  if (report.budgetExceeded && report.budget !== undefined) {
    lines.push(
      chalk.red(`\n  ✗ High-signal diff exceeded budget: ${report.signalTokens.toLocaleString()} > ${report.budget.toLocaleString()} tokens`)
    );
  }
  return `${lines.join('\n')}\n`;
}

export function renderMarkdownReport(report: TokenDiffReport): string {
  const rows = report.files.map(
    (f) => `| \`${f.file}\` | +${f.addedLines}/-${f.removedLines} | ${f.tokens.toLocaleString()} | ${f.pctOfDiff}% | ${f.category} |`
  );
  return [
    '## tokendiff PR Context Report',
    '',
    `- **Raw diff**: ${report.totalTokens.toLocaleString()} tokens ($${report.estCostUsd.toFixed(4)}/review)`,
    `- **Noise bloat**: ${report.noiseTokens.toLocaleString()} tokens (${report.noisePct}%)`,
    `- **High-signal diff**: **${report.signalTokens.toLocaleString()} tokens** ($${report.filteredCostUsd.toFixed(4)}/review)`,
    '',
    '| File | Lines | Tokens | % Diff | Class |',
    '| :--- | :---: | ---: | ---: | :---: |',
    ...rows,
    '',
  ].join('\n');
}

export function renderHtmlReport(report: TokenDiffReport): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rows = report.files
    .map(
      (f) =>
        `<tr><td><code>${esc(f.file)}</code></td><td>+${f.addedLines}/-${f.removedLines}</td><td>${f.tokens.toLocaleString()}</td><td>${f.pctOfDiff}%</td><td class="${f.isNoise ? 'noise' : 'sig'}">${esc(f.category)}</td></tr>`
    )
    .join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>tokendiff Report</title><style>body{background:#0b1020;color:#e5e7eb;font-family:system-ui,sans-serif;max-width:920px;margin:2rem auto;padding:0 1rem}table{width:100%;border-collapse:collapse;margin:1rem 0}th,td{border-bottom:1px solid #1f2937;padding:.6rem;text-align:left}th{color:#38bdf8}.noise{color:#f87171;font-weight:600}.sig{color:#34d399}</style></head><body><h1>tokendiff PR Context Report</h1><p>Raw: <strong>${report.totalTokens.toLocaleString()}</strong> tokens &middot; Noise: <strong class="noise">${report.noiseTokens.toLocaleString()} (${report.noisePct}%)</strong> &middot; High-signal: <strong class="sig">${report.signalTokens.toLocaleString()}</strong> tokens</p><table><thead><tr><th>File</th><th>Lines</th><th>Tokens</th><th>% Diff</th><th>Class</th></tr></thead><tbody>${rows}</tbody></table></body></html>`;
}
