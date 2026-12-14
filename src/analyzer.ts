import { encode } from 'gpt-tokenizer';

export const MODEL_INPUT_USD_PER_1M: Record<string, number> = {
  'claude-sonnet-4-5': 3.0,
  'claude-sonnet-4': 3.0,
  'claude-opus-4-5': 15.0,
  'claude-opus-4': 15.0,
  'claude-haiku-4-5': 0.8,
  'gpt-5': 1.25,
  'gpt-4.1': 2.0,
  'gemini-2.5-pro': 1.25,
  'gemini-3-flash': 0.15,
  'deepseek-r1': 0.55,
  'deepseek-v3': 0.27,
  'qwen-3-coder': 0.3,
};

export function topTokenHotspots(report: TokenDiffReport, limit = 5): DiffFileWeight[] {
  return [...report.files].sort((a, b) => b.tokens - a.tokens).slice(0, Math.max(0, limit));
}

export function resolveModelInputPrice(modelId?: string): { model: string; usdPer1M: number } {
  const key = (modelId ?? 'claude-sonnet-4-5').trim().toLowerCase();
  const usdPer1M = MODEL_INPUT_USD_PER_1M[key];
  if (usdPer1M === undefined) {
    throw new Error(
      `Unknown model "${modelId}". Supported: ${Object.keys(MODEL_INPUT_USD_PER_1M).join(', ')}`
    );
  }
  return { model: key, usdPer1M };
}

export type BloatCategory = 'lockfile' | 'generated-dist' | 'snapshot-svg' | 'oversized' | 'signal';

export interface DiffFileWeight {
  file: string;
  addedLines: number;
  removedLines: number;
  tokens: number;
  pctOfDiff: number;
  category: BloatCategory;
  isNoise: boolean;
  rawChunk: string;
}

export interface TokenDiffReport {
  totalFiles: number;
  totalTokens: number;
  signalTokens: number;
  noiseTokens: number;
  noisePct: number;
  estCostUsd: number;
  filteredCostUsd: number;
  budget?: number;
  budgetExceeded: boolean;
  files: DiffFileWeight[];
}

const LOCKFILE_RE = /(?:^|\/)(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock|uv\.lock|poetry\.lock|Cargo\.lock|Gemfile\.lock|go\.sum|composer\.lock)$/i;
const DIST_RE = /(?:^|\/)(?:dist|build|out|\.next|coverage|vendor|node_modules)\/|(?:\.min\.(?:js|css)|\.map|\.bundle\.js)$/i;
const SNAPSHOT_RE = /(?:\.snap|\.svg|\.pb\.go|\.generated\.[a-z]+)$/i;

export function classifyDiffFile(file: string, tokens: number): BloatCategory {
  if (LOCKFILE_RE.test(file)) return 'lockfile';
  if (DIST_RE.test(file)) return 'generated-dist';
  if (SNAPSHOT_RE.test(file)) return 'snapshot-svg';
  if (tokens > 5000) return 'oversized';
  return 'signal';
}

export function splitUnifiedDiff(rawDiff: string): Array<{ file: string; chunk: string }> {
  const normalized = rawDiff.replace(/\r\n/g, '\n');
  const chunks = normalized.split(/(?=^diff --git )/m).filter((c) => c.trim().length > 0);
  const results: Array<{ file: string; chunk: string }> = [];

  for (const chunk of chunks) {
    const headerMatch = chunk.match(/^diff --git a\/(.+?) b\/(.+?)$/m);
    const file = headerMatch ? headerMatch[2].trim() : 'unknown';
    results.push({ file, chunk });
  }
  return results;
}

export function analyzeUnifiedDiff(
  rawDiff: string,
  options: { budget?: number; usdPer1MInput?: number } = {}
): TokenDiffReport {
  const usdPer1M = options.usdPer1MInput ?? 3.0; // Claude Sonnet 4.5 input baseline
  const parsed = splitUnifiedDiff(rawDiff);
  const interim = parsed.map(({ file, chunk }) => {
    const lines = chunk.split('\n');
    let addedLines = 0;
    let removedLines = 0;
    for (const ln of lines) {
      if (ln.startsWith('+') && !ln.startsWith('+++')) addedLines += 1;
      else if (ln.startsWith('-') && !ln.startsWith('---')) removedLines += 1;
    }
    const tokens = encode(chunk).length;
    const category = classifyDiffFile(file, tokens);
    const isNoise = category === 'lockfile' || category === 'generated-dist' || category === 'snapshot-svg';
    return { file, addedLines, removedLines, tokens, category, isNoise, rawChunk: chunk };
  });

  const totalTokens = interim.reduce((s, f) => s + f.tokens, 0);
  const files: DiffFileWeight[] = interim
    .map((f) => ({
      ...f,
      pctOfDiff: totalTokens > 0 ? Number(((f.tokens / totalTokens) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.tokens - a.tokens);

  const noiseTokens = files.filter((f) => f.isNoise).reduce((s, f) => s + f.tokens, 0);
  const signalTokens = totalTokens - noiseTokens;
  const noisePct = totalTokens > 0 ? Number(((noiseTokens / totalTokens) * 100).toFixed(1)) : 0;

  return {
    totalFiles: files.length,
    totalTokens,
    signalTokens,
    noiseTokens,
    noisePct,
    estCostUsd: Number(((totalTokens / 1_000_000) * usdPer1M).toFixed(4)),
    filteredCostUsd: Number(((signalTokens / 1_000_000) * usdPer1M).toFixed(4)),
    budget: options.budget,
    budgetExceeded: options.budget !== undefined ? signalTokens > options.budget : false,
    files,
  };
}

export function filterHighSignalDiff(report: TokenDiffReport): string {
  return report.files
    .filter((f) => !f.isNoise)
    .map((f) => f.rawChunk.trimEnd())
    .join('\n')
    .concat('\n');
}

export function buildDemoDiff(): string {
  const lockNoise = Array.from({ length: 140 }, (_, i) => `+"pkg-${i}": { "version": "1.0.${i}", "integrity": "sha512-abcdef${i}9999999999" },`).join('\n');
  return [
    'diff --git a/src/auth.ts b/src/auth.ts',
    '--- a/src/auth.ts',
    '+++ b/src/auth.ts',
    '@@ -10,4 +10,7 @@',
    ' export function verifyToken(tok: string): boolean {',
    '-  return tok.length > 0;',
    '+  if (!tok || tok.length < 32) return false;',
    '+  return /^[A-Za-z0-9._-]+$/.test(tok);',
    ' }',
    'diff --git a/package-lock.json b/package-lock.json',
    '--- a/package-lock.json',
    '+++ b/package-lock.json',
    '@@ -1,2 +1,142 @@',
    lockNoise,
    'diff --git a/dist/bundle.min.js b/dist/bundle.min.js',
    '--- a/dist/bundle.min.js',
    '+++ b/dist/bundle.min.js',
    '@@ -1 +1 @@',
    `+var a=${JSON.stringify(Array.from({ length: 80 }, (_, i) => `chunk_${i}_minified_payload`))};`,
  ].join('\n');
}
