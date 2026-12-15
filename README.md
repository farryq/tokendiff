# @farryq/tokendiff

[![npm version](https://img.shields.io/npm/v/@farryq/tokendiff)](https://www.npmjs.com/package/@farryq/tokendiff)
[![CI](https://github.com/farryq/tokendiff/actions/workflows/ci.yml/badge.svg)](https://github.com/farryq/tokendiff/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

**Weigh any `git diff` or PR in exact LLM tokens & USD — strip 95%+ lockfile/bundle/snapshot bloat before sending diffs to Claude, GPT, or DeepSeek.**

## Why?

When you pipe `git diff` into an AI code reviewer, `package-lock.json`, `dist/`, and SVG snapshots routinely eat **90–98% of your context window** and review budget while adding zero signal. `tokendiff` weighs every file in tokens, compares cost across models, checks context-window fit, and emits a clean `--filter` diff containing only high-signal source changes.

## Real-World Workflows

```bash
# 1. Instant demo (no repo setup needed)
npx @farryq/tokendiff --demo --compare-models

# 2. Strip lockfiles & dist before piping your staged PR to Claude / LLM review
npx @farryq/tokendiff --staged --filter | pbcopy

# 3. Enforce a hard token or USD budget in GitHub Actions CI
npx @farryq/tokendiff --base origin/main --budget 12000 --budget-usd 0.15

# 4. Generate a collapsible GitHub PR comment summary
npx @farryq/tokendiff --base origin/main --comment -o pr-tokens.md

# 5. JSON output with multi-model context-window fit (64k / 128k / 200k / 1M)
npx @farryq/tokendiff --base origin/main --format json
```

## GitHub Actions CI Example

```yaml
- name: Gate PR diff token budget
  run: npx -y @farryq/tokendiff --base origin/main --budget 20000 --comment -o tokendiff.md
```

## Programmatic API

```ts
import { analyzeUnifiedDiff, filterHighSignalDiff, summarizeContextFit } from "@farryq/tokendiff";

const report = analyzeUnifiedDiff(diffText, { usdPer1MInput: 3.0 });
const fit = summarizeContextFit(report); // DeepSeek 64k, GPT-4o 128k, Claude 200k, Gemini 1M
const cleanDiff = filterHighSignalDiff(report);
```

## Related Tools

- **Offline Browser Diff Tool**: Need to compare JSON or code snippets visually in your browser with zero uploads? Try **[DiffSnap (100% Offline)](https://diff.qufengyu.com)**
- **Full-Stack Security Audit**: Run `npx @farryq/repoguard .` for a 1-command 30-rule repo health check.
- **AI Agent Cost Ledger**: Track Claude Code & Codex daily spend with [`@farryq/llmbill`](https://github.com/farryq/llmbill).
