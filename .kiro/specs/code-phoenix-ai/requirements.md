# Requirements Document

## Introduction

Code Phoenix AI is a professional browser-based developer assistant built with React, TypeScript, and Vite. It provides static code analysis, bug detection, legacy code modernization, and test case generation for JavaScript and TypeScript source code — entirely client-side, with no code execution. The application features a dark dashboard with purple, orange, and cyan accents, an interactive Monaco Editor, bilingual (Hindi and English) explanations, a Phoenix Score quality metric, before/after code comparison, and a download capability for improved source code.

The tagline is: **Revive the Past. Build the Future.**

---

## Glossary

- **Code_Phoenix_AI**: The overall application and its root React component.
- **Editor**: The Monaco Editor component used to accept and display source code input.
- **Analyzer**: The rule-based static analysis engine that inspects JavaScript/TypeScript source text without executing it.
- **Bug_Detector**: The sub-component of the Analyzer that identifies code patterns associated with known bugs and anti-patterns.
- **Modernizer**: The sub-component of the Analyzer that identifies legacy JavaScript/TypeScript patterns and suggests modern equivalents.
- **Phoenix_Score**: A numeric quality score (0–100) computed by the Analyzer from documented, rule-based criteria applied to the source text.
- **Diff_Viewer**: The component that renders a before/after comparison of original and improved source code.
- **Test_Generator**: The rule-based component that produces suggested unit test cases for detected functions and classes.
- **Explanation_Panel**: The UI component that presents analysis results in both Hindi and English.
- **Dashboard**: The main layout component containing all feature panels within a dark-themed interface.
- **Download_Manager**: The component that packages improved source code into a downloadable file.
- **Rule_Engine**: The internal module containing all static analysis rules; every rule is documented with its rationale.
- **Language**: Either "JavaScript" or "TypeScript", as detected or selected by the user.

---

## Requirements

### Requirement 1: Interactive Code Editor

**User Story:** As a developer, I want to paste or type source code into an embedded editor, so that I can submit code for analysis without leaving the application.

#### Acceptance Criteria

1. THE Editor SHALL render a Monaco Editor instance within the Dashboard.
2. WHEN the user loads the application, THE Editor SHALL display a default JavaScript/TypeScript code snippet as placeholder content.
3. WHEN the user selects a language from the language toggle, THE Editor SHALL apply the corresponding Monaco syntax highlighting mode (javascript or typescript).
4. THE Editor SHALL accept source code input of up to 500 KB without performance degradation (no UI freeze exceeding 500 ms).
5. IF the user's browser does not support Monaco Editor, THEN THE Editor SHALL display a plain `<textarea>` fallback with an informational message.

---

### Requirement 2: Static Code Analysis — Bug Detection

**User Story:** As a developer, I want the application to detect bugs and anti-patterns in my JavaScript/TypeScript code, so that I can fix issues without running the code.

#### Acceptance Criteria

1. WHEN the user triggers analysis, THE Bug_Detector SHALL evaluate the source text against the Rule_Engine without executing the code.
2. THE Bug_Detector SHALL identify at minimum these pattern categories: unused variables, `==` vs `===` comparisons, missing error handling in `Promise` chains, `var` declarations in function scope, unreachable code after `return`/`throw`, and console statements left in production paths.
3. WHEN a bug pattern is detected, THE Bug_Detector SHALL report the line number, pattern name, and a plain-language explanation for each finding.
4. THE Rule_Engine SHALL document each rule with its name, rationale, and the code pattern it matches, accessible within the codebase.
5. IF no bug patterns are detected, THEN THE Bug_Detector SHALL display a "No issues found" confirmation message.
6. THE Analyzer SHALL clearly label all findings as "Rule-Based Analysis" to distinguish them from AI-generated results.

---

### Requirement 3: Legacy Code Modernization Suggestions

**User Story:** As a developer, I want to see modernization suggestions for outdated JavaScript/TypeScript patterns, so that I can update legacy codebases to current standards.

#### Acceptance Criteria

1. WHEN the user triggers analysis, THE Modernizer SHALL scan the source text for legacy patterns defined in the Rule_Engine.
2. THE Modernizer SHALL detect at minimum: `var` → `const`/`let`, `function` expressions replaceable with arrow functions, callback-based async patterns replaceable with `async`/`await`, `prototype`-based class definitions replaceable with ES6 `class` syntax, string concatenation replaceable with template literals, and `arguments` object usage replaceable with rest parameters.
3. WHEN a legacy pattern is detected, THE Modernizer SHALL provide the original code snippet, the suggested modern equivalent, and the rationale for the change.
4. THE Modernizer SHALL apply suggestions only to patterns where the transformation is semantically safe according to the documented rule.
5. IF no legacy patterns are detected, THEN THE Modernizer SHALL display a "Code is already modern" confirmation message.

---

### Requirement 4: Before and After Code Comparison

**User Story:** As a developer, I want to see the original code alongside the improved version, so that I can understand exactly what changed and why.

#### Acceptance Criteria

1. WHEN modernization suggestions are available, THE Diff_Viewer SHALL render the original source code and the suggested improved code in a side-by-side or unified diff view.
2. THE Diff_Viewer SHALL highlight added lines in a distinct color (green-tinted) and removed lines in a distinct color (red-tinted) consistent with the dark theme.
3. WHEN no suggestions are available, THE Diff_Viewer SHALL display a message indicating no differences to show.
4. THE Diff_Viewer SHALL be rendered using client-side logic only, without sending source code to any external service.

---

### Requirement 5: Phoenix Score

**User Story:** As a developer, I want a single quality score for my code, so that I can quickly understand its overall health and track improvements over time.

#### Acceptance Criteria

1. WHEN the user triggers analysis, THE Analyzer SHALL compute a Phoenix_Score between 0 and 100 inclusive.
2. THE Phoenix_Score SHALL be derived by applying documented deductions: each bug pattern detected deducts 5 points, each legacy pattern detected deducts 3 points, and absence of JSDoc/TSDoc comments on exported functions deducts 2 points per undocumented export, with a minimum score of 0.
3. THE Dashboard SHALL display the Phoenix_Score with a visual indicator (progress ring or bar) using the purple-orange-cyan accent palette.
4. WHEN the Phoenix_Score is 80 or above, THE Dashboard SHALL apply a "Healthy" label; WHEN between 50 and 79, a "Needs Work" label; WHEN below 50, a "Critical" label.
5. THE Dashboard SHALL display the Phoenix_Score deduction breakdown so the user can see which issues affected the score.

---

### Requirement 6: Test Case Generation

**User Story:** As a developer, I want the application to suggest unit tests for my code, so that I can improve test coverage without writing boilerplate from scratch.

#### Acceptance Criteria

1. WHEN the user triggers test generation, THE Test_Generator SHALL parse the source text to identify exported functions and classes using static pattern matching.
2. FOR each identified exported function or class, THE Test_Generator SHALL generate at minimum one positive test case (valid input produces expected output) and one negative test case (invalid or edge-case input).
3. THE Test_Generator SHALL emit test code formatted for Vitest (`describe`/`it`/`expect` syntax).
4. THE Test_Generator SHALL clearly label generated tests as "Suggested — review before use" in a comment at the top of the output.
5. IF no exported functions or classes are found, THEN THE Test_Generator SHALL display a message indicating no testable exports were detected.

---

### Requirement 7: Bilingual Explanations (Hindi and English)

**User Story:** As a developer who reads Hindi, I want explanations of findings in both Hindi and English, so that I can understand issues in my preferred language.

#### Acceptance Criteria

1. THE Explanation_Panel SHALL display every finding explanation in both English and Hindi.
2. WHEN the user toggles the language preference to "Hindi", THE Explanation_Panel SHALL show the Hindi explanation prominently and the English explanation as secondary text.
3. WHEN the user toggles the language preference to "English", THE Explanation_Panel SHALL show the English explanation prominently and the Hindi explanation as secondary text.
4. THE Explanation_Panel SHALL store bilingual explanation strings for all Rule_Engine rules as static content within the codebase, with no external translation service calls.
5. IF a rule does not have a Hindi translation defined, THEN THE Explanation_Panel SHALL display the English explanation only and log a warning to the browser console.

---

### Requirement 8: Download Improved Source Code

**User Story:** As a developer, I want to download the improved version of my code as a file, so that I can apply the changes directly to my project.

#### Acceptance Criteria

1. WHEN modernization suggestions are available, THE Download_Manager SHALL provide a download button that saves the improved source code as a `.js` or `.ts` file matching the selected language.
2. WHEN the user activates the download, THE Download_Manager SHALL generate the file using the browser's `URL.createObjectURL` and `<a>` download mechanism, with no data sent to any server.
3. THE Download_Manager SHALL name the downloaded file `improved-code.js` or `improved-code.ts` based on the selected language.
4. IF no modernization suggestions exist, THEN THE Download_Manager SHALL disable the download button and display a tooltip explaining that no improvements are available.

---

### Requirement 9: Responsive Dark Dashboard

**User Story:** As a developer, I want to use the application on different screen sizes, so that I can access it on a laptop or a wide monitor.

#### Acceptance Criteria

1. THE Dashboard SHALL apply a dark background theme with purple (`#7C3AED`), orange (`#F97316`), and cyan (`#06B6D4`) as accent colors throughout the UI.
2. THE Dashboard SHALL render a usable single-column layout on viewports 320 px wide and above.
3. THE Dashboard SHALL render a multi-column layout on viewports 1024 px wide and above, displaying the Editor and analysis results panels side by side.
4. WHEN the viewport width changes, THE Dashboard SHALL reflow the layout without requiring a page reload.
5. THE Dashboard SHALL display the tagline "Revive the Past. Build the Future." in the application header.

---

### Requirement 10: Safety and Transparency Constraints

**User Story:** As a user, I want assurance that my code is never executed or transmitted, so that I can trust the application with sensitive source code.

#### Acceptance Criteria

1. THE Analyzer SHALL perform all analysis through static text pattern matching and AST-based inspection only; THE Analyzer SHALL never invoke `eval`, `new Function`, `setTimeout` with string arguments, or any equivalent code execution mechanism on user-submitted source text.
2. THE Code_Phoenix_AI SHALL not transmit user source code to any external URL or third-party service.
3. WHEN the application loads, THE Dashboard SHALL display a visible notice: "Analysis is 100% client-side. Your code never leaves your browser."
4. THE Dashboard SHALL label every analysis panel with "Rule-Based Analysis" to clearly distinguish rule-based findings from outputs that might be mistaken for AI-generated results.
