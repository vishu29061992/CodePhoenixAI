# Design Document — Code Phoenix AI

## Overview

Code Phoenix AI is a client-side developer tool built with React 19, TypeScript, and Vite 8. It accepts JavaScript or TypeScript source code in an embedded Monaco Editor and runs entirely browser-side static analysis: bug detection, legacy-pattern modernization suggestions, a computed Phoenix Score, bilingual (Hindi/English) explanations, a diff viewer, unit-test scaffolding, and a file download for the improved code.

**Tagline:** *Revive the Past. Build the Future.*

**Key architectural constraints:**
- Zero network transmission of user source code — all processing is in-process JavaScript.
- No `eval`, `new Function`, or `setTimeout` with string arguments on user input.
- Monaco Editor is lazy-loaded; a `<textarea>` fallback activates if the load fails.
- All bilingual strings are static compile-time maps — no translation APIs.

**New dependencies to add:**
- `@monaco-editor/react` — React wrapper for Monaco Editor (supports React 19 + Vite without additional Webpack plugins; loads Monaco workers from CDN or via local worker import).
- `acorn` + `acorn-walk` — lightweight ESTree-compatible parser for JS/TS pattern detection (browser-safe, no Node APIs).
- `vitest` + `@vitest/ui` + `jsdom` + `@testing-library/react` + `@testing-library/jest-dom` — test stack.
- `fast-check` + `@fast-check/vitest` — property-based testing.

> **Research note:** `@monaco-editor/react` v4 explicitly supports React 19 and Vite. The package self-configures Monaco workers without a Vite plugin for typical use. For production builds, `vite-plugin-monaco-editor` can be added to inline workers and reduce CDN dependence, but it is not required for initial implementation.
>
> `acorn` is the parser underlying both Vite and ESLint; it is a small, well-maintained ESTree parser that runs in the browser with no Node.js dependency. TypeScript-specific syntax is stripped by a pre-processing pass (removing type annotations via regex) before passing to `acorn`, which keeps the dependency footprint small and avoids bundling the full TypeScript compiler.

---

## Architecture

### High-Level Component Tree

```mermaid
graph TD
    App --> Dashboard

    Dashboard --> Header
    Dashboard --> EditorPane
    Dashboard --> AnalysisPane

    EditorPane --> LanguageToggle
    EditorPane --> CodeEditor
    CodeEditor --> MonacoEditor["Monaco Editor (lazy)"]
    CodeEditor --> TextareaFallback["textarea (fallback)"]

    AnalysisPane --> PhoenixScoreCard
    AnalysisPane --> BugDetectorPanel
    AnalysisPane --> ModernizerPanel
    AnalysisPane --> DiffViewer
    AnalysisPane --> TestGeneratorPanel
    AnalysisPane --> ExplanationPanel
    AnalysisPane --> DownloadManager

    Dashboard --> AnalyzeButton
```

### Data Flow

```mermaid
sequenceDiagram
    participant U as User
    participant CE as CodeEditor
    participant AB as AnalyzeButton
    participant RE as RuleEngine
    participant BD as BugDetector
    participant MO as Modernizer
    participant PS as PhoenixScoreCalculator
    participant TG as TestGenerator
    participant UI as AnalysisPanels

    U->>CE: types / pastes source code
    U->>AB: clicks "Analyze"
    AB->>RE: analyzeCode(source, language)
    RE->>BD: detectBugs(source)
    BD-->>RE: BugFinding[]
    RE->>MO: detectLegacyPatterns(source)
    MO-->>RE: ModernizationSuggestion[]
    RE->>PS: computeScore(bugs, suggestions, source)
    PS-->>RE: PhoenixScore
    RE->>TG: generateTests(source, language)
    TG-->>RE: TestOutput
    RE-->>AB: AnalysisResult
    AB->>UI: setState(analysisResult)
    UI-->>U: renders findings, score, diff, tests
```

### State Shape

All analysis results flow through a single top-level `useAnalysis` hook that lives in `Dashboard`. Child components receive slices as props.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Analyzing : user clicks Analyze
    Analyzing --> Ready : analysis completes
    Ready --> Analyzing : user edits code and re-analyzes
    Analyzing --> Error : unhandled exception
    Error --> Idle : user dismisses
```

---

## Components and Interfaces

### Directory Layout

```
src/
  components/
    Dashboard/
      Dashboard.tsx
      Dashboard.css
    CodeEditor/
      CodeEditor.tsx          # Monaco + fallback wrapper
      CodeEditor.css
    LanguageToggle/
      LanguageToggle.tsx
    PhoenixScoreCard/
      PhoenixScoreCard.tsx
      PhoenixScoreCard.css
    BugDetectorPanel/
      BugDetectorPanel.tsx
    ModernizerPanel/
      ModernizerPanel.tsx
    DiffViewer/
      DiffViewer.tsx
      DiffViewer.css
    TestGeneratorPanel/
      TestGeneratorPanel.tsx
    ExplanationPanel/
      ExplanationPanel.tsx
    DownloadManager/
      DownloadManager.tsx
  engine/
    ruleEngine.ts             # orchestrator
    bugDetector.ts
    modernizer.ts
    scoreCalculator.ts
    testGenerator.ts
    diffBuilder.ts
    rules/
      bugRules.ts             # rule definitions + bilingual strings
      modernizationRules.ts
  hooks/
    useAnalysis.ts
    useMonacoFallback.ts
  types/
    analysis.ts               # shared TypeScript interfaces
  constants/
    defaultSnippet.ts
    theme.ts
```

### Key TypeScript Interfaces (`src/types/analysis.ts`)

```typescript
export type Language = 'javascript' | 'typescript';

export type ScoreLabel = 'Healthy' | 'Needs Work' | 'Critical';

export interface BilingualString {
  en: string;
  hi: string | null;  // null triggers fallback to English + console.warn
}

export interface Rule {
  id: string;
  name: string;
  rationale: string;           // English prose
  pattern: string;             // human-readable description of matched pattern
  semanticallySafe?: boolean;  // required on modernization rules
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

export interface PhoenixScore {
  value: number;              // 0–100
  label: ScoreLabel;
  deductions: ScoreDeduction[];
}

export interface ScoreDeduction {
  reason: string;
  points: number;
}

export interface TestOutput {
  code: string;               // Vitest-formatted test file content
  exportCount: number;
  hasExports: boolean;
}

export interface AnalysisResult {
  bugs: BugFinding[];
  suggestions: ModernizationSuggestion[];
  score: PhoenixScore;
  tests: TestOutput;
  improvedSource: string;     // source with all safe modernizations applied
  language: Language;
  label: 'Rule-Based Analysis';
}

export type AnalysisState =
  | { status: 'idle' }
  | { status: 'analyzing' }
  | { status: 'ready'; result: AnalysisResult }
  | { status: 'error'; message: string };
```

### Component Props Contracts

```typescript
// CodeEditor
interface CodeEditorProps {
  value: string;
  language: Language;
  onChange: (value: string) => void;
}

// PhoenixScoreCard
interface PhoenixScoreCardProps {
  score: PhoenixScore;
}

// BugDetectorPanel
interface BugDetectorPanelProps {
  bugs: BugFinding[];
  language: Language;
}

// ModernizerPanel
interface ModernizerPanelProps {
  suggestions: ModernizationSuggestion[];
}

// DiffViewer
interface DiffViewerProps {
  original: string;
  improved: string;
}

// TestGeneratorPanel
interface TestGeneratorPanelProps {
  output: TestOutput;
}

// ExplanationPanel
interface ExplanationPanelProps {
  findings: Array<BugFinding | ModernizationSuggestion>;
  language: Language;
}

// DownloadManager
interface DownloadManagerProps {
  improvedSource: string;
  language: Language;
  hasImprovements: boolean;
}
```

### `useAnalysis` Hook Signature

```typescript
// src/hooks/useAnalysis.ts
export function useAnalysis(): {
  state: AnalysisState;
  source: string;
  language: Language;
  setSource: (s: string) => void;
  setLanguage: (l: Language) => void;
  analyze: () => void;
};
```

---

## Data Models

### Rule Schema

Every rule — both bug and modernization — is a `Rule` object stored in `src/engine/rules/`.

```typescript
// Example bug rule entry
const unusedVariableRule: Rule = {
  id: 'BUG-001',
  name: 'Unused Variable',
  rationale: 'Unused variables increase cognitive load and may indicate dead code or incomplete refactors.',
  pattern: 'Variable declared with var/let/const but never referenced thereafter in the same scope',
  explanation: {
    en: 'This variable is declared but never used. Remove it or use it to avoid confusion.',
    hi: 'यह वेरिएबल घोषित किया गया है लेकिन कभी उपयोग नहीं किया गया। भ्रम से बचने के लिए इसे हटाएं या उपयोग करें।',
  },
};

// Example modernization rule entry
const varToConstLetRule: Rule = {
  id: 'MOD-001',
  name: 'var → const/let',
  rationale: 'var has function scope and hoisting behavior that leads to subtle bugs. const/let use block scope.',
  pattern: 'var declaration that can be replaced with const (never reassigned) or let (reassigned)',
  semanticallySafe: true,
  explanation: {
    en: 'Replace var with const (if the value is never reassigned) or let (if it is) for predictable block scoping.',
    hi: 'var को const (यदि मान कभी पुनः नहीं दिया गया) या let (यदि दिया गया है) से बदलें, ब्लॉक स्कोपिंग के लिए।',
  },
};
```

### Bug Rule Catalog (`BUG-001` through `BUG-006`)

| ID | Name | Detection Strategy |
|----|------|--------------------|
| BUG-001 | Unused Variable | Regex: declared with `(var\|let\|const)\s+(\w+)` then search for subsequent usage of `\b<name>\b` |
| BUG-002 | Loose Equality | Regex: `[^=!]==[^=]` or `!=[^=]` (not `===` or `!==`) |
| BUG-003 | Unhandled Promise | Regex: `.then(` without adjacent `.catch(` within 3 lines or `.catch(` within chain |
| BUG-004 | var in Function Scope | Regex: `\bvar\b` anywhere in source |
| BUG-005 | Unreachable Code | Regex: statements on lines following `return` or `throw` within the same block depth |
| BUG-006 | Console in Production | Regex: `console\.(log\|warn\|error\|debug\|info)\s*\(` |

### Modernization Rule Catalog (`MOD-001` through `MOD-006`)

| ID | Name | Detection Strategy | Safe |
|----|----|----|----|
| MOD-001 | var → const/let | Regex: `\bvar\b` | ✓ |
| MOD-002 | Function expr → Arrow | AST: `FunctionExpression` nodes that are not constructors and don't use `this` or `arguments` | ✓ |
| MOD-003 | Callback → async/await | Regex: `.then(function` or `.then((` patterns | ✓ |
| MOD-004 | prototype class → ES6 class | Regex: `\.prototype\.\w+\s*=\s*function` | ✓ |
| MOD-005 | String concat → Template literal | Regex: `['"][^'"]*['"]\s*\+\s*` adjacent to variable/expression | ✓ |
| MOD-006 | arguments → rest params | Regex: `\barguments\b` inside function bodies | ✓ |

---

## Phoenix Score Computation

### Algorithm

```
score = 100
score -= count(BugFindings)      * 5
score -= count(ModSuggestions)   * 3
score -= count(UndocumentedExports) * 2
score = max(0, score)
```

**Undocumented export detection:** a regex pass finds all `export function`, `export const`, `export class` declarations. For each, it checks whether the immediately preceding non-empty line starts with `*/` (closing a JSDoc block). If not, it counts as undocumented.

### Label Thresholds

| Score Range | Label |
|---|---|
| 80 – 100 | Healthy |
| 50 – 79 | Needs Work |
| 0 – 49 | Critical |

### Score Calculator Function Signature

```typescript
// src/engine/scoreCalculator.ts
export function computePhoenixScore(
  bugCount: number,
  suggestionCount: number,
  undocumentedExportCount: number
): PhoenixScore;

export function getScoreLabel(value: number): ScoreLabel;

export function countUndocumentedExports(source: string): number;
```

---

## Monaco Editor Integration

```mermaid
flowchart TD
    A[CodeEditor mounts] --> B{Monaco loads?}
    B -- Yes --> C[render Editor from @monaco-editor/react]
    B -- No --> D[render textarea fallback + info message]
    C --> E[set language prop to 'javascript' or 'typescript']
    C --> F[set defaultValue to DEFAULT_SNIPPET]
    C --> G[wire onChange to setSource]
```

### Implementation Notes

- `@monaco-editor/react` is imported with React's `lazy` + `Suspense` to defer the ~2 MB Monaco bundle until after first paint. The `loading` prop displays a skeleton while Monaco initializes.
- The `useMonacoFallback` hook wraps the lazy load in an error boundary. If the dynamic import rejects (e.g., browser does not support Web Workers), the hook returns `{ useFallback: true }` and `CodeEditor` renders the `<textarea>`.
- Monaco workers are loaded from the `@monaco-editor/react` default CDN path. For offline environments, `loader.config({ paths: { vs: '/monaco-editor/min/vs' } })` can redirect to a locally bundled copy.

```typescript
// src/hooks/useMonacoFallback.ts
export function useMonacoFallback(): { useFallback: boolean };

// src/components/CodeEditor/CodeEditor.tsx (sketch)
const MonacoEditor = lazy(() =>
  import('@monaco-editor/react').catch(() => ({
    default: () => null,  // triggers fallback
  }))
);
```

---

## Diff Viewer — Client-Side Implementation

The `diffBuilder.ts` module produces a line-level diff without any external service. It uses the Myers diff algorithm implemented in-process:

1. Split `original` and `improved` source code into line arrays.
2. Run a simplified Myers LCS (Longest Common Subsequence) diff to produce a list of `DiffLine` objects.
3. `DiffViewer` renders each `DiffLine` with the appropriate CSS class.

```typescript
// src/engine/diffBuilder.ts
export type DiffLineType = 'unchanged' | 'added' | 'removed';

export interface DiffLine {
  type: DiffLineType;
  content: string;
  lineNumber: number;
}

export function buildDiff(original: string, improved: string): DiffLine[];
```

The CSS classes `diff-added` (green-tinted background `rgba(16, 185, 129, 0.15)`) and `diff-removed` (red-tinted `rgba(239, 68, 68, 0.15)`) are consistent with the dark theme.

---

## Bilingual System

All rule explanation strings are `BilingualString` objects stored statically in `bugRules.ts` and `modernizationRules.ts`. No runtime translation occurs.

### Rendering Logic (`ExplanationPanel`)

```typescript
function getDisplayText(
  str: BilingualString,
  language: Language
): { primary: string; secondary: string | null } {
  if (str.hi === null) {
    // Log warning and return English only
    console.warn(`[CodePhoenixAI] No Hindi translation for rule. Falling back to English.`);
    return { primary: str.en, secondary: null };
  }
  if (language === 'hindi') {
    return { primary: str.hi, secondary: str.en };
  }
  return { primary: str.en, secondary: str.hi };
}
```

The `LanguageToggle` component controls the `language` state in `useAnalysis`, which propagates to `ExplanationPanel` via props.

---

## Test Generator

### Static Export Detection

The Test Generator uses regex-based pattern matching (not full AST parsing) to identify exported symbols:

```
/export\s+(default\s+)?(function\s+(\w+)|class\s+(\w+)|const\s+(\w+)\s*=)/g
```

For each match it emits:
- One **positive test case** using a representative valid call with a placeholder argument.
- One **negative test case** using `null` or `undefined` to trigger edge-case handling.

### Output Format

```typescript
// src/engine/testGenerator.ts
export interface DetectedExport {
  name: string;
  kind: 'function' | 'class' | 'const';
  lineNumber: number;
}

export function detectExports(source: string): DetectedExport[];

export function generateTests(
  source: string,
  language: Language
): TestOutput;
```

**Output header comment** (required by Requirement 6.4):
```
// Suggested — review before use
// Generated by Code Phoenix AI — Rule-Based Analysis
```

---

## File Download

```typescript
// src/components/DownloadManager/DownloadManager.tsx
function downloadImprovedCode(source: string, language: Language): void {
  const filename = language === 'typescript'
    ? 'improved-code.ts'
    : 'improved-code.js';
  const blob = new Blob([source], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
```

The download button is disabled (with a tooltip "No improvements available") when `hasImprovements` is `false`.

---

## Responsive Layout and Theme

### Breakpoints

| Viewport | Layout |
|---|---|
| ≥ 320 px | Single column — editor stacked above analysis panels |
| ≥ 1024 px | Two-column — editor (left, ~50%) alongside analysis panels (right, ~50%) |

### CSS Custom Properties (`src/index.css`)

```css
:root {
  --color-bg:        #0F0F13;
  --color-surface:   #1A1A24;
  --color-border:    #2A2A3A;
  --color-purple:    #7C3AED;
  --color-orange:    #F97316;
  --color-cyan:      #06B6D4;
  --color-text:      #E2E8F0;
  --color-text-muted:#94A3B8;
  --color-added:     rgba(16, 185, 129, 0.15);
  --color-removed:   rgba(239, 68, 68, 0.15);
}
```

### Layout Sketch

```
┌─────────────────────────────────────────────────────────┐
│  🔥 Code Phoenix AI   Revive the Past. Build the Future. │
│  [Analysis is 100% client-side. Your code never leaves   │
│   your browser.]                                         │
├────────────────────────┬────────────────────────────────┤
│  [JS | TS] toggle      │                                │
│  ┌──────────────────┐  │  Phoenix Score ████░░ 72       │
│  │  Monaco Editor   │  │  Label: Needs Work             │
│  │                  │  │  Deductions: …                 │
│  │                  │  │─────────────────────────────── │
│  └──────────────────┘  │  🐛 Bugs (Rule-Based Analysis) │
│  [Analyze ▶]           │  MOD: Modernization Suggestions│
│                        │  DIFF: Before / After          │
│                        │  🧪 Test Suggestions           │
│                        │  💬 Explanations [EN | HI]     │
│                        │  ⬇ Download improved-code.ts  │
└────────────────────────┴────────────────────────────────┘
```

---

## Safety Constraints

Both constraints are enforced at the design level by never calling these APIs in `ruleEngine.ts`, `bugDetector.ts`, `modernizer.ts`, or `testGenerator.ts`:

- **Forbidden execution APIs:** `eval`, `new Function(...)`, `setTimeout(string, ...)`, `setInterval(string, ...)`.
- **Forbidden network APIs:** `fetch`, `XMLHttpRequest`, `navigator.sendBeacon`, `WebSocket` with external URLs.

The `useAnalysis` hook calls the Rule Engine synchronously (or via a `queueMicrotask` for large inputs) entirely in-process.

A visible notice in `Dashboard`'s header reads: *"Analysis is 100% client-side. Your code never leaves your browser."*

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

---

### Property 1: Language toggle maps to valid Monaco language identifier

*For any* language value in the supported set `{ 'javascript', 'typescript' }`, selecting that language in the editor and reading back the applied Monaco language mode SHALL equal the canonical Monaco language string for that value.

**Validates: Requirements 1.3**

---

### Property 2: Every bug finding has required fields

*For any* source text that causes the Bug Detector to produce findings, every `BugFinding` in the returned array SHALL have a non-empty `lineNumber`, `ruleName`, and `explanation` with a non-empty `en` string.

**Validates: Requirements 2.3**

---

### Property 3: Bug detection rules are fully documented

*For any* rule in the Bug Detector's Rule Engine registry, that rule SHALL have non-empty `id`, `name`, `rationale`, and `pattern` fields.

**Validates: Requirements 2.4**

---

### Property 4: All analysis output carries the "Rule-Based Analysis" label

*For any* source text submitted to the Analyzer, every `BugFinding` and `ModernizationSuggestion` in the `AnalysisResult` SHALL have `label === 'Rule-Based Analysis'`, and the `AnalysisResult` itself SHALL carry `label === 'Rule-Based Analysis'`.

**Validates: Requirements 2.6, 10.4**

---

### Property 5: Bug rule detects its target pattern and only its target pattern

*For any* source text that provably contains a specific bug pattern (by construction), the Bug Detector SHALL return at least one finding for that rule. *For any* source text that provably does NOT contain the pattern, the Bug Detector SHALL return zero findings for that rule.

**Validates: Requirements 2.2**

---

### Property 6: Modernization rule detects its target pattern

*For any* source text containing a known legacy pattern (by construction), the Modernizer SHALL return at least one suggestion matching that pattern's `ruleId`.

**Validates: Requirements 3.2**

---

### Property 7: Every modernization suggestion has required fields

*For any* source text that causes the Modernizer to produce suggestions, every `ModernizationSuggestion` SHALL have non-empty `original`, `modern`, and `rationale.en` fields.

**Validates: Requirements 3.3**

---

### Property 8: Modernization rules are documented as semantically safe

*For any* modernization rule in the Rule Engine registry, that rule SHALL have `semanticallySafe === true` and a non-empty `rationale` string.

**Validates: Requirements 3.4**

---

### Property 9: Phoenix Score is always in [0, 100]

*For any* source text, the `PhoenixScore.value` computed by the Analyzer SHALL be an integer in the closed interval `[0, 100]`.

**Validates: Requirements 5.1**

---

### Property 10: Phoenix Score deduction formula is correct

*For any* non-negative integers `bugCount`, `suggestionCount`, and `undocumentedExportCount`, the computed score SHALL equal `Math.max(0, 100 - bugCount * 5 - suggestionCount * 3 - undocumentedExportCount * 2)`.

**Validates: Requirements 5.2**

---

### Property 11: Score label partitions [0, 100] correctly

*For any* integer score in `[0, 100]`, the label function SHALL return exactly `'Healthy'` when `score >= 80`, `'Needs Work'` when `50 <= score <= 79`, and `'Critical'` when `score < 50`. These three ranges are exhaustive and mutually exclusive.

**Validates: Requirements 5.4**

---

### Property 12: Export detection finds all and only exported symbols

*For any* source text, every symbol that matches the export pattern SHALL appear in the `DetectedExport[]` returned by `detectExports`, and no symbol that does not match the pattern SHALL appear.

**Validates: Requirements 6.1**

---

### Property 13: At least two tests generated per export

*For any* source text with N detected exports (N ≥ 1), `generateTests` SHALL produce a `TestOutput` whose `code` contains at least 2N `it(` calls — one positive and one negative per export.

**Validates: Requirements 6.2**

---

### Property 14: Generated test output uses Vitest syntax

*For any* source text with exports, `generateTests` SHALL return a `code` string that contains `describe(`, `it(`, and `expect(` and begins with the comment `// Suggested — review before use`.

**Validates: Requirements 6.3, 6.4**

---

### Property 15: Every rule has a bilingual explanation present in the Explanation Panel

*For any* `BugFinding` or `ModernizationSuggestion` produced by the Analyzer, the rendered `ExplanationPanel` SHALL contain both the `explanation.en` text and — when `explanation.hi` is non-null — the `explanation.hi` text.

**Validates: Requirements 7.1**

---

### Property 16: Download filename matches selected language

*For any* language in `{ 'javascript', 'typescript' }`, the filename produced by `downloadImprovedCode` SHALL equal `'improved-code.js'` for `'javascript'` and `'improved-code.ts'` for `'typescript'`.

**Validates: Requirements 8.3**

---

### Property 17: Analyzer never calls forbidden execution APIs

*For any* source text, running the full analysis pipeline SHALL result in zero calls to `eval`, `new Function`, `setTimeout` with a string first argument, or `setInterval` with a string first argument.

**Validates: Requirements 10.1**

---

### Property 18: Analyzer never makes network requests

*For any* source text, running the full analysis pipeline SHALL result in zero calls to `fetch`, `XMLHttpRequest`, or `navigator.sendBeacon`.

**Validates: Requirements 10.2**

---

## Error Handling

| Scenario | Handling |
|---|---|
| Monaco fails to load | `useMonacoFallback` catches the error; `CodeEditor` renders `<textarea>` with "Monaco Editor could not load — using basic editor." |
| Source code exceeds 500 KB | `analyze()` in `useAnalysis` checks `source.length > 512_000` before running; sets `AnalysisState` to `error` with message "Source too large (max 500 KB)." |
| `acorn` parse error on user code | `bugDetector` / `modernizer` catch `SyntaxError` from `acorn.parse`; analysis continues with regex-only rules and appends a warning finding "Could not fully parse source — AST-based rules skipped." |
| Rule Engine throws unexpectedly | `useAnalysis.analyze()` wraps the full call in `try/catch`; sets `status: 'error'` with the error message. The user sees an error banner. |
| Missing Hindi translation | `getDisplayText` logs `console.warn` and returns English-only text. UI renders without crash. |
| Download API unavailable | `downloadImprovedCode` wraps `URL.createObjectURL` in `try/catch`; on failure, displays an alert "Download not supported in this browser." |

---

## Testing Strategy

### Stack

| Tool | Role |
|---|---|
| `vitest` | Test runner (integrates with Vite config) |
| `jsdom` | Browser environment simulation |
| `@testing-library/react` | Component rendering and DOM assertions |
| `@testing-library/jest-dom` | Extended DOM matchers |
| `fast-check` + `@fast-check/vitest` | Property-based testing (minimum 100 iterations per property) |

### Vitest Configuration (added to `vite.config.ts`)

```typescript
// vite.config.ts (addition)
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/engine/**', 'src/hooks/**'],
    },
  },
});
```

```typescript
// src/test/setup.ts
import '@testing-library/jest-dom';
```

### Test File Locations

```
src/
  engine/
    __tests__/
      bugDetector.test.ts        # property + unit tests for each rule
      modernizer.test.ts
      scoreCalculator.test.ts    # PBT for score formula + label
      testGenerator.test.ts      # PBT for export detection + output
      diffBuilder.test.ts
  components/
    __tests__/
      CodeEditor.test.tsx        # fallback, language toggle
      DiffViewer.test.tsx
      ExplanationPanel.test.tsx
      DownloadManager.test.tsx
      Dashboard.test.tsx         # safety notices, "Rule-Based Analysis" labels
```

### Property Test Tagging

Each property-based test references its design property:

```typescript
// Feature: code-phoenix-ai, Property 10: Phoenix Score deduction formula is correct
test.prop([fc.nat(20), fc.nat(30), fc.nat(50)])(
  'score equals deduction formula result',
  (bugCount, suggestionCount, undocumentedExportCount) => {
    const expected = Math.max(0, 100 - bugCount * 5 - suggestionCount * 3 - undocumentedExportCount * 2);
    expect(computePhoenixScore(bugCount, suggestionCount, undocumentedExportCount).value).toBe(expected);
  }
);
```

### Test Priorities

**Unit / example tests** focus on:
- Monaco fallback renders textarea when load fails
- Each specific bug rule fires on a crafted minimal example
- DiffViewer renders green/red line classes
- ExplanationPanel Hindi/English toggle primary/secondary ordering
- Download button disabled state and tooltip
- Dashboard displays client-side notice and tagline

**Property tests** cover the 18 correctness properties above, using `fast-check` generators to explore the input space:
- Arbitrary JS/TS source strings (including empty, whitespace-only, very long)
- Arbitrary integer combinations for the score formula
- Arbitrary `Language` values from the supported enum set
- Arbitrary `BugFinding` and `ModernizationSuggestion` arrays for label checking

**PBT is not applied to:**
- Monaco Editor rendering (UI rendering — snapshot tests instead)
- Responsive layout (visual — snapshot + manual testing)
- File download mechanism (side-effect — mock-based unit tests)
