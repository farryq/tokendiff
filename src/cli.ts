#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { Command } from 'commander';
import {
  analyzeUnifiedDiff,
  buildDemoDiff,
  filterHighSignalDiff,
  MODEL_INPUT_USD_PER_1M,
  resolveModelInputPrice,
} from './analyzer.js';
import {
  compareModelCosts,
  renderModelComparisonTable,
  renderPrCommentMarkdown,
  summarizeContextFit,
} from './compare.js';
import { loadConfig, renderSarifReport } from './config_sarif.js';
import { renderHtmlReport, renderMarkdownReport, renderTerminalReport } from './reporter.js';

const program = new Command();

program
  .name('tokendiff')
  .description(
    'Weigh any git diff or PR in exact LLM tokens & USD — catch lockfile/dist/SVG bloat and emit a high-signal --filter diff.'
  )
  .version('0.6.1')
  .option('--base <ref>', 'Git base ref to diff against (e.g. main, HEAD~1)')
  .option('--staged', 'Diff staged changes (`git diff --cached`)', false)
  .option('--patch <file>', 'Read unified diff from a .patch file instead of running git')
  .option('--stdin', 'Read unified diff from standard input (for Unix pipes)', false)
  .option('--config <path>', 'Path to .tokendiffrc.json config file')
  .option(
    '-m, --model <id>',
    `Model for USD review cost (${Object.keys(MODEL_INPUT_USD_PER_1M).join(', ')})`
  )
  .option('--compare-models', 'Show side-by-side USD cost across all supported LLM models', false)
  .option('--comment', 'Emit a collapsible GitHub PR comment Markdown summary', false)
  .option('--top <n>', 'Limit table output to top N heaviest files')
  .option('-f, --format <type>', 'Output format: table | json | markdown | html | sarif', 'table')
  .option('-o, --out <path>', 'Write output to file')
  .option('--filter', 'Emit clean high-signal unified diff with lockfiles, dist & snapshots stripped', false)
  .option('-b, --budget <tokens>', 'Fail with exit code 1 if high-signal diff exceeds token budget')
  .option('--budget-usd <usd>', 'Fail with exit code 1 if filtered PR review cost exceeds USD budget')
  .option('--demo', 'Run with a realistic demo PR diff showing 95%+ lockfile/bundle bloat', false)
  .action((opts) => {
    try {
      const cfg = opts.demo ? {} : loadConfig(process.cwd(), opts.config ? String(opts.config) : undefined);
      const { usdPer1M } = resolveModelInputPrice(opts.model ?? cfg.model ?? 'claude-sonnet-4-5');
      let rawDiff: string;
      if (opts.demo) {
        rawDiff = buildDemoDiff();
      } else if (opts.stdin) {
        rawDiff = fs.readFileSync(0, 'utf8');
      } else if (opts.patch) {
        rawDiff = fs.readFileSync(path.resolve(String(opts.patch)), 'utf8');
      } else {
        const gitArgs = opts.staged
          ? ['diff', '--cached']
          : opts.base
            ? ['diff', String(opts.base)]
            : ['diff', 'HEAD'];
        rawDiff = execFileSync('git', gitArgs, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      }

      const budget =
        opts.budget !== undefined ? Number.parseInt(String(opts.budget), 10) : cfg.budget;
      const budgetUsd =
        opts.budgetUsd !== undefined ? Number.parseFloat(String(opts.budgetUsd)) : cfg.budgetUsd;
      const report = analyzeUnifiedDiff(rawDiff, {
        budget: budget !== undefined && Number.isFinite(budget) ? budget : undefined,
        usdPer1MInput: usdPer1M,
      });

      const topN = opts.top !== undefined ? Number.parseInt(String(opts.top), 10) : undefined;
      const displayReport =
        topN && Number.isFinite(topN) && topN > 0
          ? { ...report, files: report.files.slice(0, topN) }
          : report;

      let output: string;
      if (opts.filter) {
        output = filterHighSignalDiff(report);
      } else if (opts.comment) {
        output = renderPrCommentMarkdown(displayReport);
      } else {
        const fmt = String(opts.format).toLowerCase();
        if (fmt === 'json') {
          const cleanReport = {
            ...displayReport,
            files: displayReport.files.map(({ rawChunk: _omit, ...rest }) => rest),
            contextFit: summarizeContextFit(report),
            ...(opts.compareModels ? { modelComparison: compareModelCosts(report) } : {}),
          };
          output = JSON.stringify(cleanReport, null, 2);
        } else if (fmt === 'markdown') {
          output = renderMarkdownReport(displayReport);
        } else if (fmt === 'html') {
          output = renderHtmlReport(displayReport);
        } else if (fmt === 'sarif') {
          output = renderSarifReport(displayReport);
        } else {
          output =
            renderTerminalReport(displayReport) +
            (opts.compareModels ? renderModelComparisonTable(compareModelCosts(report)) : '');
        }
      }

      if (opts.out) {
        const dest = path.resolve(String(opts.out));
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, output, 'utf8');
        console.log(chalk.green(`✓ Written to ${dest}`));
      } else {
        process.stdout.write(output.endsWith('\n') ? output : `${output}\n`);
      }

      const usdExceeded =
        budgetUsd !== undefined && Number.isFinite(budgetUsd) && report.filteredCostUsd > budgetUsd;
      if (!opts.demo && (report.budgetExceeded || usdExceeded)) {
        process.exitCode = 1;
      }
    } catch (err) {
      console.error(chalk.red(`Error: ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 2;
    }
  });

program.parse();
