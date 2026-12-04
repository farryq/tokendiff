#!/usr/bin/env node
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { Command } from 'commander';
import { analyzeUnifiedDiff, buildDemoDiff, filterHighSignalDiff } from './analyzer.js';
import { renderHtmlReport, renderMarkdownReport, renderTerminalReport } from './reporter.js';

const program = new Command();

program
  .name('tokendiff')
  .description(
    'Weigh any git diff or PR in exact LLM tokens & USD — catch lockfile/dist/SVG bloat and emit a high-signal --filter diff.'
  )
  .version('0.1.0')
  .option('--base <ref>', 'Git base ref to diff against (e.g. main, HEAD~1)')
  .option('--staged', 'Diff staged changes (`git diff --cached`)', false)
  .option('--patch <file>', 'Read unified diff from a .patch file instead of running git')
  .option('-f, --format <type>', 'Output format: table | json | markdown | html', 'table')
  .option('-o, --out <path>', 'Write output to file')
  .option('--filter', 'Emit clean high-signal unified diff with lockfiles, dist & snapshots stripped', false)
  .option('-b, --budget <tokens>', 'Fail with exit code 1 if high-signal diff exceeds token budget')
  .option('--demo', 'Run with a realistic demo PR diff showing 95%+ lockfile/bundle bloat', false)
  .action((opts) => {
    try {
      let rawDiff: string;
      if (opts.demo) {
        rawDiff = buildDemoDiff();
      } else if (opts.patch) {
        rawDiff = fs.readFileSync(path.resolve(String(opts.patch)), 'utf8');
      } else {
        const cmd = opts.staged
          ? 'git diff --cached'
          : opts.base
            ? `git diff ${String(opts.base)}`
            : 'git diff HEAD';
        rawDiff = execSync(cmd, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      }

      const budget = opts.budget !== undefined ? Number.parseInt(String(opts.budget), 10) : undefined;
      const report = analyzeUnifiedDiff(rawDiff, {
        budget: Number.isFinite(budget) ? budget : undefined,
      });

      let output: string;
      if (opts.filter) {
        output = filterHighSignalDiff(report);
      } else {
        const fmt = String(opts.format).toLowerCase();
        if (fmt === 'json') {
          const cleanReport = {
            ...report,
            files: report.files.map(({ rawChunk: _omit, ...rest }) => rest),
          };
          output = JSON.stringify(cleanReport, null, 2);
        } else if (fmt === 'markdown') {
          output = renderMarkdownReport(report);
        } else if (fmt === 'html') {
          output = renderHtmlReport(report);
        } else {
          output = renderTerminalReport(report);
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

      if (report.budgetExceeded) {
        process.exitCode = 1;
      }
    } catch (err) {
      console.error(chalk.red(`Error: ${err instanceof Error ? err.message : String(err)}`));
      process.exitCode = 2;
    }
  });

program.parse();
