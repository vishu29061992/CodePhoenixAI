/**
 * Safety audit: this module performs no code execution and no network I/O.
 * Forbidden: eval, new Function, fetch, legacy XHR, navigator beacon, WebSocket.
 * Static analysis only — all processing is pure in-process string/AST matching.
 * Last verified: Task 26 safety audit.
 */

import type { AnalysisResult, Language } from '../types/analysis';
import { detectBugs } from './bugDetector';
import { detectLegacyPatterns, applyModernizations } from './modernizer';
import { computePhoenixScore, countUndocumentedExports } from './scoreCalculator';
import { generateTests } from './testGenerator';

export function analyzeCode(source: string, language: Language): AnalysisResult {
  const bugs = detectBugs(source);
  const suggestions = detectLegacyPatterns(source);
  const undocumentedCount = countUndocumentedExports(source);
  const score = computePhoenixScore(bugs.length, suggestions.length, undocumentedCount);
  const improvedSource = applyModernizations(source, suggestions);
  const tests = generateTests(source, language);

  return {
    bugs,
    suggestions,
    score,
    tests,
    improvedSource,
    language,
    label: 'Rule-Based Analysis',
  };
}
