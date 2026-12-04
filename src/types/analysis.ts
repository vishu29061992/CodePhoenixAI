export type Language = 'javascript' | 'typescript';

export type ScoreLabel = 'Healthy' | 'Needs Work' | 'Critical';

export interface BilingualString {
  en: string;
  hi: string | null; // null triggers fallback to English + console.warn
}

export interface Rule {
  id: string;
  name: string;
  rationale: string; // English prose
  pattern: string; // human-readable description of matched pattern
  semanticallySafe?: boolean; // required on modernization rules
  explanation: BilingualString;
}

export interface BugFinding {
  ruleId: string;
  ruleName: string;
  lineNumber: number;
  columnNumber: number;
  codeSnippet: string;
  explanation: BilingualString;
  label: 'Rule-Based Analysis';
}

export interface ModernizationSuggestion {
  ruleId: string;
  ruleName: string;
  lineNumber: number;
  original: string;
  modern: string;
  rationale: BilingualString;
  label: 'Rule-Based Analysis';
}

export interface ScoreDeduction {
  reason: string;
  points: number;
}

export interface PhoenixScore {
  value: number; // 0–100
  label: ScoreLabel;
  deductions: ScoreDeduction[];
}

export interface TestOutput {
  code: string; // Vitest-formatted test file content
  exportCount: number;
  hasExports: boolean;
}

export interface AnalysisResult {
  bugs: BugFinding[];
  suggestions: ModernizationSuggestion[];
  score: PhoenixScore;
  tests: TestOutput;
  improvedSource: string; // source with all safe modernizations applied
  language: Language;
  label: 'Rule-Based Analysis';
}

export type AnalysisState =
  | { status: 'idle' }
  | { status: 'analyzing' }
  | { status: 'ready'; result: AnalysisResult }
  | { status: 'error'; message: string };

export interface DetectedExport {
  name: string;
  kind: 'function' | 'class' | 'const';
  lineNumber: number;
}
