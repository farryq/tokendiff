export {
  analyzeUnifiedDiff,
  buildDemoDiff,
  classifyDiffFile,
  filterHighSignalDiff,
  MODEL_INPUT_USD_PER_1M,
  resolveModelInputPrice,
  splitUnifiedDiff,
  topTokenHotspots,
  type BloatCategory,
  type DiffFileWeight,
  type TokenDiffReport,
} from './analyzer.js';
export { renderHtmlReport, renderMarkdownReport, renderTerminalReport } from './reporter.js';
