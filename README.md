# 🔬 tokendiff

**Weigh any `git diff` or PR in exact LLM tokens & USD — catch lockfile, minified bundle, and SVG bloat, and pipe a clean `--filter` diff that cuts AI code review tokens by 80–95%.**

[![CI](https://github.com/farryq/tokendiff/actions/workflows/ci.yml/badge.svg)](https://github.com/farryq/tokendiff/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/Node-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org)

> Completes the **AI Context Optimization Trilogy** alongside [`mcpweigh`](https://github.com/mcpweigh/mcpweigh) (MCP tool definitions) and [`ruleweigh`](https://github.com/farryq/ruleweigh) (`CLAUDE.md` / `AGENTS.md` / `.cursorrules`).

---

## Quick Start

```bash
# Preview immediately with a realistic demo PR diff (no git repo needed)
npx @farryq/tokendiff --demo

# Weigh your current git diff against main
npx @farryq/tokendiff --base main

# Pipe a clean, high-signal diff (lockfiles/dist/SVGs stripped) straight into your AI reviewer
npx @farryq/tokendiff --base main --filter > clean.patch

# Enforce a high-signal PR token budget in CI
npx @farryq/tokendiff --base origin/main --budget 15000 --format markdown
```

---

## License

[MIT](LICENSE) © 2026 tokendiff contributors
