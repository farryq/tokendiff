export {
  analyzeUnifiedDiff,
  buildDemoDiff,
  classifyDiffFile,
  filterHighSignalDiff,
  splitUnifiedDiff,
  type BloatCategory,
  type DiffFileWeight,
  type TokenDiffReport,
} from './analyzer.js';
export { renderHtmlReport, renderMarkdownReport, renderTerminalReport } from './reporter.js';
