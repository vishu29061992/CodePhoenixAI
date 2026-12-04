# Implementation Plan: Code Phoenix AI

## Overview

Implement Code Phoenix AI as a fully client-side React 19 + TypeScript + Vite 8 application. The build proceeds in layers: shared types and configuration first, then the analysis engine (score, bugs, modernizer, diff, tests), then UI components, then full wiring. Property-based tests are co-located with each engine module so correctness is verified incrementally.

## Tasks

- [x] 1. Install dependencies and configure Vitest
  - Run `npm install @monaco-editor/react acorn acorn-walk` to add editor and parser
  - Run `npm install -D vitest @vitest/ui jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event fast-check @fast-check/vitest @types/acorn` to add test stack
  - Extend `vite.config.ts` to add the `test` block: `environment: 'jsdom'`, `globals: true`, `setupFiles: ['./src/test/setup.ts']`, coverage via `v8` over `src/engine/**` and `src/hooks/**`
  - Create `src/test/setup.ts` that imports `@testing-library/jest-dom`
  - Add `"test": "vitest --run"` and `"test:ui": "vitest --ui"` scripts to `package.json`
  - _Requirements: (infrastructure for all requirements)_

- [x] 2. Define shared TypeScript types
  - Create `src/types/analysis.ts` with all interfaces and type aliases from the design: `Language`, `ScoreLabel`, `BilingualString`, `Rule`, `BugFinding`, `ModernizationSuggestion`, `PhoenixScore`, `ScoreDeduction`, `TestOutput`, `AnalysisResult`, `AnalysisState`, `DetectedExport`
  - Export every type; no implementation logic in this file
  - _Requirements: 2.3, 2.6, 3.3, 5.1, 6.1, 10.4_

- [x] 3. Implement the Rule Engine catalogs
  - Create `src/engine/rules/bugRules.ts` — export a `BUG_RULES` array of `Rule` objects for BUG-001 through BUG-006, each with non-empty `id`, `name`, `rationale`, `pattern`, and bilingual `explanation` (`en` + `hi`)
  - Create `src/engine/rules/modernizationRules.ts` — export a `MOD_RULES` array of `Rule` objects for MOD-001 through MOD-006, each with `semanticallySafe: true` and bilingual `explanation`
  - _Requirements: 2.2, 2.4, 3.2, 3.4, 7.4_

  - [x]* 3.1 Write property tests for rule catalog completeness
    - **Property 3: Bug detection rules are fully documented** — for every rule in `BUG_RULES`, assert `id`, `name`, `rationale`, `pattern` are all non-empty strings
    - **Property 8: Modernization rules are documented as semantically safe** — for every rule in `MOD_RULES`, assert `semanticallySafe === true` and `rationale` is non-empty
    - Place tests in `src/engine/__tests__/rules.test.ts`
    - **Validates: Requirements 2.4, 3.4**

- [x] 4. Implement Phoenix Score calculator
  - Create `src/engine/scoreCalculator.ts` exporting `countUndocumentedExports(source: string): number`, `getScoreLabel(value: number): ScoreLabel`, and `computePhoenixScore(bugCount, suggestionCount, undocumentedExportCount): PhoenixScore`
  - `countUndocumentedExports` uses the regex `export\s+(function|const|class)\s+\w+` and checks whether the immediately preceding non-empty line starts with `*/`
  - `getScoreLabel` returns `'Healthy'` for ≥ 80, `'Needs Work'` for 50–79, `'Critical'` for < 50
  - `computePhoenixScore` applies `Math.max(0, 100 - bugs*5 - suggestions*3 - undocumented*2)` and fills `deductions`
  - _Requirements: 5.1, 5.2, 5.4_

  - [x]* 4.1 Write property tests for score computation
    - **Property 9: Phoenix Score is always in [0, 100]** — arbitrary non-negative integers for all three counts; assert `value` is in `[0, 100]`
    - **Property 10: Phoenix Score deduction formula is correct** — assert `value === Math.max(0, 100 - bugs*5 - suggestions*3 - undocumented*2)`
    - **Property 11: Score label partitions [0, 100] correctly** — arbitrary integer in `[0, 100]`; assert exactly one label applies and the three ranges are exhaustive
    - Place tests in `src/engine/__tests__/scoreCalculator.test.ts`
    - **Validates: Requirements 5.1, 5.2, 5.4**

- [x] 5. Implement Bug Detector
  - Create `src/engine/bugDetector.ts` exporting `detectBugs(source: string): BugFinding[]`
  - Implement each of BUG-001 through BUG-006 as a pure function using the regex strategies from the design; map each match to a `BugFinding` with `lineNumber`, `columnNumber`, `codeSnippet`, `explanation`, and `label: 'Rule-Based Analysis'`
  - Add a TypeScript pre-processing pass (strip type annotations via regex) so the same logic runs on TS source without requiring `acorn` to handle TS syntax
  - _Requirements: 2.1, 2.2, 2.3, 2.6_

  - [x]* 5.1 Write property tests for Bug Detector
    - **Property 2: Every bug finding has required fields** — for any source that produces findings, every `BugFinding` has non-empty `lineNumber`, `ruleName`, and `explanation.en`
    - **Property 4: All analysis output carries the "Rule-Based Analysis" label** — every `BugFinding` has `label === 'Rule-Based Analysis'`
    - **Property 5: Bug rule detects its target pattern and only its target pattern** — for each of the six rules, craft a minimal positive example (should detect) and a negative example (should not detect); assert accordingly
    - Place tests in `src/engine/__tests__/bugDetector.test.ts`
    - **Validates: Requirements 2.2, 2.3, 2.6**

- [x] 6. Implement Modernizer
  - Create `src/engine/modernizer.ts` exporting `detectLegacyPatterns(source: string): ModernizationSuggestion[]` and `applyModernizations(source: string, suggestions: ModernizationSuggestion[]): string`
  - Implement MOD-001 through MOD-006 using the regex/AST strategies in the design
  - MOD-002 (function expr → arrow) uses `acorn` + `acorn-walk` to find `FunctionExpression` nodes that are not constructors and do not use `this` or `arguments`
  - `applyModernizations` applies all safe transformations in a single pass to produce `improvedSource`; each suggestion carries `label: 'Rule-Based Analysis'`
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 10.1_

  - [x]* 6.1 Write property tests for Modernizer
    - **Property 6: Modernization rule detects its target pattern** — for each of the six rules, assert at least one suggestion is returned for a crafted positive example
    - **Property 7: Every modernization suggestion has required fields** — for any source producing suggestions, every `ModernizationSuggestion` has non-empty `original`, `modern`, `rationale.en`
    - **Property 4 (Modernizer): All suggestions carry "Rule-Based Analysis" label**
    - Place tests in `src/engine/__tests__/modernizer.test.ts`
    - **Validates: Requirements 3.2, 3.3, 3.4**

- [x] 7. Checkpoint — engine core complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement Diff Builder
  - Create `src/engine/diffBuilder.ts` exporting `buildDiff(original: string, improved: string): DiffLine[]`
  - Implement the Myers LCS diff algorithm in-process: split both strings into line arrays, run Myers to produce `DiffLine[]` with `type: 'unchanged' | 'added' | 'removed'`, `content`, and `lineNumber`
  - No external diff library; the implementation is fully self-contained
  - _Requirements: 4.1, 4.4_

  - [x]* 8.1 Write unit tests for Diff Builder
    - Verify that identical strings produce only `unchanged` lines
    - Verify that a single added line produces exactly one `added` entry and correct unchanged entries
    - Verify that a single removed line produces exactly one `removed` entry
    - Place tests in `src/engine/__tests__/diffBuilder.test.ts`
    - **Validates: Requirements 4.1, 4.2**

- [x] 9. Implement Test Generator
  - Create `src/engine/testGenerator.ts` exporting `detectExports(source: string): DetectedExport[]` and `generateTests(source: string, language: Language): TestOutput`
  - `detectExports` uses the regex `/export\s+(default\s+)?(function\s+(\w+)|class\s+(\w+)|const\s+(\w+)\s*=)/g`
  - `generateTests` emits a Vitest-formatted file beginning with `// Suggested — review before use\n// Generated by Code Phoenix AI — Rule-Based Analysis`; at least one positive and one negative `it(` block per export
  - Set `hasExports` and `exportCount` on `TestOutput` correctly
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x]* 9.1 Write property tests for Test Generator
    - **Property 12: Export detection finds all and only exported symbols** — for a source string with N known exports, assert `detectExports` returns exactly N entries
    - **Property 13: At least two tests generated per export** — arbitrary N ≥ 1 exports; assert `code` contains at least 2N `it(` occurrences
    - **Property 14: Generated test output uses Vitest syntax** — assert `code` contains `describe(`, `it(`, `expect(`, and starts with `// Suggested — review before use`
    - Place tests in `src/engine/__tests__/testGenerator.test.ts`
    - **Validates: Requirements 6.1, 6.2, 6.3, 6.4**

- [x] 10. Implement Rule Engine orchestrator
  - Create `src/engine/ruleEngine.ts` exporting `analyzeCode(source: string, language: Language): AnalysisResult`
  - Calls `detectBugs`, `detectLegacyPatterns`, `computePhoenixScore`, `generateTests`, `applyModernizations`, and `buildDiff` in sequence
  - Sets `label: 'Rule-Based Analysis'` on the returned `AnalysisResult`
  - Does NOT call `eval`, `new Function`, `fetch`, `XMLHttpRequest`, or `navigator.sendBeacon` — verified by code review
  - _Requirements: 2.1, 3.1, 5.1, 6.1, 10.1, 10.2, 10.4_

  - [x]* 10.1 Write property tests for Rule Engine output labels
    - **Property 4 (AnalysisResult): AnalysisResult carries "Rule-Based Analysis" label** — for any source, assert `result.label === 'Rule-Based Analysis'`
    - **Property 17: Analyzer never calls forbidden execution APIs** — assert that `analyzeCode` does not invoke `eval` or `new Function` by checking that the module source does not import or reference these APIs (static assertion via source inspection in test)
    - **Property 18: Analyzer never makes network requests** — same static assertion approach for `fetch`, `XMLHttpRequest`, `sendBeacon`
    - Place tests in `src/engine/__tests__/ruleEngine.test.ts`
    - **Validates: Requirements 2.6, 10.1, 10.2, 10.4**

- [x] 11. Implement `useMonacoFallback` hook
  - Create `src/hooks/useMonacoFallback.ts` returning `{ useFallback: boolean }`
  - Wraps a dynamic `import('@monaco-editor/react')` in an error boundary / try-catch; sets `useFallback: true` if the import rejects (e.g., Web Workers not supported)
  - _Requirements: 1.5_

  - [x]* 11.1 Write unit test for Monaco fallback
    - Mock `import('@monaco-editor/react')` to reject; assert hook returns `{ useFallback: true }`
    - Place tests in `src/components/__tests__/CodeEditor.test.tsx`
    - **Validates: Requirements 1.5**

- [x] 12. Implement `useAnalysis` hook
  - Create `src/hooks/useAnalysis.ts` exposing `state`, `source`, `language`, `setSource`, `setLanguage`, `analyze`
  - `analyze()` checks `source.length > 512_000` first and sets `status: 'error'` if exceeded
  - Wraps the full `analyzeCode` call in `try/catch`; on error sets `status: 'error'` with the message
  - Transitions: `idle → analyzing → ready` (or `error`)
  - _Requirements: 1.4, 2.1, 10.1_

- [x] 13. Implement CodeEditor component
  - Create `src/components/CodeEditor/CodeEditor.tsx` and `CodeEditor.css`
  - Lazy-load `@monaco-editor/react` using React `lazy` + `Suspense`; show a skeleton while loading
  - Use `useMonacoFallback`; if `useFallback` is true, render a `<textarea>` with the informational message "Monaco Editor could not load — using basic editor."
  - Wire `value`, `language`, and `onChange` props per the design contract
  - _Requirements: 1.1, 1.3, 1.5_

  - [x]* 13.1 Write unit tests for CodeEditor
    - Verify Monaco renders when load succeeds
    - Verify `<textarea>` fallback renders with correct message when Monaco load fails
    - **Property 1: Language toggle maps to valid Monaco language identifier** — for `'javascript'` and `'typescript'`, assert the `language` prop passed to `<Editor>` equals the canonical Monaco string
    - **Validates: Requirements 1.1, 1.3, 1.5**

- [x] 14. Implement LanguageToggle component
  - Create `src/components/LanguageToggle/LanguageToggle.tsx`
  - Renders a two-option toggle for `'javascript'` / `'typescript'`; calls `setLanguage` on change
  - _Requirements: 1.3_

- [x] 15. Implement PhoenixScoreCard component
  - Create `src/components/PhoenixScoreCard/PhoenixScoreCard.tsx` and `PhoenixScoreCard.css`
  - Renders `score.value` with a progress ring or bar using the purple-orange-cyan accent palette
  - Displays the `score.label` badge and the `score.deductions` breakdown list
  - _Requirements: 5.3, 5.4, 5.5_

- [x] 16. Implement BugDetectorPanel component
  - Create `src/components/BugDetectorPanel/BugDetectorPanel.tsx`
  - Renders a list of `BugFinding` items (rule name, line number, code snippet); shows "No issues found" when empty
  - Labels the panel "Rule-Based Analysis" visibly
  - _Requirements: 2.3, 2.5, 2.6_

- [x] 17. Implement ModernizerPanel component
  - Create `src/components/ModernizerPanel/ModernizerPanel.tsx`
  - Renders a list of `ModernizationSuggestion` items (rule name, original, modern, rationale); shows "Code is already modern" when empty
  - Labels the panel "Rule-Based Analysis" visibly
  - _Requirements: 3.3, 3.5, 10.4_

- [x] 18. Implement DiffViewer component
  - Create `src/components/DiffViewer/DiffViewer.tsx` and `DiffViewer.css`
  - Renders `DiffLine[]` from `buildDiff`; applies CSS classes `diff-added` (green-tinted `var(--color-added)`) and `diff-removed` (red-tinted `var(--color-removed)`) per line type
  - Shows "No differences to show" when `DiffLine[]` is empty or all lines are unchanged
  - _Requirements: 4.1, 4.2, 4.3_

  - [x]* 18.1 Write unit tests for DiffViewer
    - Assert `diff-added` class applied to added lines
    - Assert `diff-removed` class applied to removed lines
    - Assert "No differences to show" message renders for identical inputs
    - **Validates: Requirements 4.2, 4.3**

- [x] 19. Implement TestGeneratorPanel component
  - Create `src/components/TestGeneratorPanel/TestGeneratorPanel.tsx`
  - Renders `TestOutput.code` in a syntax-highlighted `<pre>` block; shows "No testable exports detected" when `hasExports` is false
  - _Requirements: 6.3, 6.5_

- [x] 20. Implement ExplanationPanel component
  - Create `src/components/ExplanationPanel/ExplanationPanel.tsx`
  - Accepts `findings: Array<BugFinding | ModernizationSuggestion>` and `language: Language`
  - Calls `getDisplayText(str, language)` for each finding; renders primary text prominently and secondary text as muted
  - When `explanation.hi` is null, renders English only (no crash) after `console.warn`
  - Includes a language toggle trigger that feeds back to parent via prop
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x]* 20.1 Write unit tests for ExplanationPanel
    - Assert Hindi is primary when `language === 'hindi'`
    - Assert English is primary when `language === 'english'`
    - Assert no crash and English-only render when `hi` is null
    - **Property 15: Every rule has a bilingual explanation present in the Explanation Panel**
    - **Validates: Requirements 7.1, 7.2, 7.3, 7.5**

- [x] 21. Implement DownloadManager component
  - Create `src/components/DownloadManager/DownloadManager.tsx`
  - Renders a download button that calls `downloadImprovedCode(source, language)` on click
  - Disables the button with tooltip "No improvements available" when `hasImprovements` is false
  - Wraps `URL.createObjectURL` in `try/catch`; on failure shows an `alert` "Download not supported in this browser."
  - _Requirements: 8.1, 8.2, 8.3, 8.4_

  - [ ]* 21.1 Write unit tests for DownloadManager
    - Assert button is disabled and tooltip present when `hasImprovements` is false
    - Assert button is enabled when `hasImprovements` is true
    - **Property 16: Download filename matches selected language** — assert filename is `improved-code.js` / `improved-code.ts` per `language` prop
    - **Validates: Requirements 8.1, 8.3, 8.4**

- [ ] 22. Checkpoint — all engine and component units complete
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 23. Implement Dashboard layout and global CSS
  - Create `src/components/Dashboard/Dashboard.tsx` and `Dashboard.css`
  - Set CSS custom properties in `src/index.css`: `--color-bg`, `--color-surface`, `--color-border`, `--color-purple`, `--color-orange`, `--color-cyan`, `--color-text`, `--color-text-muted`, `--color-added`, `--color-removed` per design spec values
  - Apply single-column layout for viewports ≥ 320 px; two-column layout for viewports ≥ 1024 px using CSS Grid or Flexbox
  - Render the Header with tagline "Revive the Past. Build the Future." and the client-side notice "Analysis is 100% client-side. Your code never leaves your browser."
  - Render `EditorPane` (left) and `AnalysisPane` (right) shells; label every analysis panel "Rule-Based Analysis"
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 10.3, 10.4_

  - [ ]* 23.1 Write unit tests for Dashboard
    - Assert tagline text is present in the rendered output
    - Assert client-side notice is present
    - Assert "Rule-Based Analysis" label appears on each analysis panel
    - **Validates: Requirements 9.5, 10.3, 10.4**

- [ ] 24. Wire all components into Dashboard via `useAnalysis`
  - Import and render `LanguageToggle`, `CodeEditor`, `PhoenixScoreCard`, `BugDetectorPanel`, `ModernizerPanel`, `DiffViewer`, `TestGeneratorPanel`, `ExplanationPanel`, and `DownloadManager` inside `Dashboard`
  - Connect all props from `useAnalysis` state: pass `bugs`, `suggestions`, `score`, `tests`, `improvedSource`, `language` to respective panels
  - Render an `AnalyzeButton` that calls `analyze()` and shows a loading indicator while `state.status === 'analyzing'`
  - Render an error banner when `state.status === 'error'` with the error message and a dismiss button that resets to `idle`
  - Create `src/constants/defaultSnippet.ts` exporting a `DEFAULT_SNIPPET` string (a short JS snippet demonstrating several detectable patterns)
  - Set `DEFAULT_SNIPPET` as the initial `source` in `useAnalysis`
  - _Requirements: 1.2, 2.5, 3.5, 5.3, 6.5_

- [ ] 25. Update App.tsx to render Dashboard
  - Replace the Vite scaffold content in `src/App.tsx` with `<Dashboard />`
  - Remove unused default styles from `src/App.css` that conflict with the dark theme
  - _Requirements: 9.1_

- [ ] 26. Safety audit — verify no forbidden API usage
  - Search all files in `src/engine/` and `src/hooks/` for `eval`, `new Function`, `fetch`, `XMLHttpRequest`, `sendBeacon`, `setTimeout.*string`, `setInterval.*string`
  - Confirm zero matches; document the result in a brief comment at the top of `ruleEngine.ts`
  - _Requirements: 10.1, 10.2_

- [ ] 27. Final checkpoint — full application functional
  - Run `npm run test` and confirm all tests pass
  - Run `npm run build` and confirm a clean TypeScript compile with no errors
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP; all core behavior is covered by non-optional tasks.
- Each task references specific requirements for traceability.
- Property-based tests cover Properties 1–18 from the design document; each test comment cites its property number.
- The Myers LCS diff (task 8) is implemented in-process — no external diff library added to keep the dependency footprint small.
- Monaco lazy-loading (task 13) means the ~2 MB Monaco bundle does not block first paint.
- Run tests with `npm run test` (single-run via `--run`), not `npm run test:ui` in CI.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["4.1", "8.1", "9.1"] },
    { "id": 4, "tasks": ["5.1", "6.1"] },
    { "id": 5, "tasks": ["10.1"] },
    { "id": 6, "tasks": ["11.1", "12"] },
    { "id": 7, "tasks": ["13.1", "14"] },
    { "id": 8, "tasks": ["15", "16", "17", "18.1", "19", "20.1", "21.1"] },
    { "id": 9, "tasks": ["7"] },
    { "id": 10, "tasks": ["22", "23.1"] },
    { "id": 11, "tasks": ["24", "25"] },
    { "id": 12, "tasks": ["26"] },
    { "id": 13, "tasks": ["27"] }
  ]
}
```
