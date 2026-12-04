import type { BugFinding } from '../types/analysis';
import { BUG_RULES } from './rules/bugRules';

// ---------------------------------------------------------------------------
// TypeScript pre-processing
// Strip TS-specific syntax so the same regex patterns work on both JS and TS.
// ---------------------------------------------------------------------------

function stripTypeScriptSyntax(source: string): string {
  let result = source;

  // Remove generic type parameters: <Type>, <T extends U>, etc.
  // We iterate a few times to handle nesting like Array<Map<string, number>>
  for (let i = 0; i < 5; i++) {
    result = result.replace(/<[A-Za-z_$][\w$,\s.|&?[\]]*>/g, '');
  }

  // Remove type annotations: `: SomeType` (variable/param/return type annotations)
  // Handles simple types, union/intersection types, arrays (SomeType[])
  result = result.replace(/:\s*[A-Za-z_$][\w$.|&?[\]\s]*/g, '');

  // Remove `as Type` casts
  result = result.replace(/\bas\s+[A-Za-z_$][\w$.|&?[\]\s]*/g, '');

  return result;
}

// ---------------------------------------------------------------------------
// Helper: compute 1-indexed line number and 0-indexed column from an index
// ---------------------------------------------------------------------------

function getLineAndColumn(
  source: string,
  index: number,
): { lineNumber: number; columnNumber: number } {
  const before = source.slice(0, index);
  const lineNumber = (before.match(/\n/g) ?? []).length + 1;
  const lastNewline = before.lastIndexOf('\n');
  const columnNumber = lastNewline === -1 ? index : index - lastNewline - 1;
  return { lineNumber, columnNumber };
}

// ---------------------------------------------------------------------------
// Helper: get a specific line from the original source (1-indexed)
// ---------------------------------------------------------------------------

function getLine(source: string, lineNumber: number): string {
  return source.split('\n')[lineNumber - 1] ?? '';
}

// ---------------------------------------------------------------------------
// Individual rule detectors
// ---------------------------------------------------------------------------

function detectUnusedVariables(source: string): BugFinding[] {
  const rule = BUG_RULES.find((r) => r.id === 'BUG-001')!;
  const findings: BugFinding[] = [];

  // Match declarations: var/let/const <name>
  const declPattern = /\b(?:var|let|const)\s+([A-Za-z_$][\w$]*)/g;
  let match: RegExpExecArray | null;

  while ((match = declPattern.exec(source)) !== null) {
    const varName = match[1];
    const declEnd = match.index + match[0].length;
    const rest = source.slice(declEnd);

    // Look for any usage of the variable name after the declaration.
    // We require a word-boundary match so `x` doesn't match inside `ax`.
    const usagePattern = new RegExp(`\\b${escapeRegex(varName)}\\b`);
    if (!usagePattern.test(rest)) {
      const { lineNumber, columnNumber } = getLineAndColumn(source, match.index);
      findings.push({
        ruleId: rule.id,
        ruleName: rule.name,
        lineNumber,
        columnNumber,
        codeSnippet: getLine(source, lineNumber).trim(),
        explanation: rule.explanation,
        label: 'Rule-Based Analysis',
      });
    }
  }

  return findings;
}

function detectLooseEquality(source: string): BugFinding[] {
  const rule = BUG_RULES.find((r) => r.id === 'BUG-002')!;
  const findings: BugFinding[] = [];

  // Match == that is not === and != that is not !==
  // Use a pattern that captures the operator position precisely.
  const pattern = /(?<![=!])==(?!=)|!=(?!=)/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    const { lineNumber, columnNumber } = getLineAndColumn(source, match.index);
    findings.push({
      ruleId: rule.id,
      ruleName: rule.name,
      lineNumber,
      columnNumber,
      codeSnippet: getLine(source, lineNumber).trim(),
      explanation: rule.explanation,
      label: 'Rule-Based Analysis',
    });
  }

  return findings;
}

function detectUnhandledPromises(source: string): BugFinding[] {
  const rule = BUG_RULES.find((r) => r.id === 'BUG-003')!;
  const findings: BugFinding[] = [];
  const lines = source.split('\n');

  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].includes('.then(')) continue;

    // Check the current line and up to 3 subsequent lines for a .catch(
    const windowEnd = Math.min(i + 3, lines.length - 1);
    const window = lines.slice(i, windowEnd + 1).join('\n');

    if (!window.includes('.catch(')) {
      const lineNumber = i + 1; // 1-indexed
      const columnNumber = lines[i].indexOf('.then(');
      findings.push({
        ruleId: rule.id,
        ruleName: rule.name,
        lineNumber,
        columnNumber,
        codeSnippet: lines[i].trim(),
        explanation: rule.explanation,
        label: 'Rule-Based Analysis',
      });
    }
  }

  return findings;
}

function detectVarUsage(source: string): BugFinding[] {
  const rule = BUG_RULES.find((r) => r.id === 'BUG-004')!;
  const findings: BugFinding[] = [];
  const pattern = /\bvar\b/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    const { lineNumber, columnNumber } = getLineAndColumn(source, match.index);
    findings.push({
      ruleId: rule.id,
      ruleName: rule.name,
      lineNumber,
      columnNumber,
      codeSnippet: getLine(source, lineNumber).trim(),
      explanation: rule.explanation,
      label: 'Rule-Based Analysis',
    });
  }

  return findings;
}

function detectUnreachableCode(source: string): BugFinding[] {
  const rule = BUG_RULES.find((r) => r.id === 'BUG-005')!;
  const findings: BugFinding[] = [];
  const lines = source.split('\n');

  let afterReturnOrThrow = false;

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    // -----------------------------------------------------------------------
    // Single-line detection: `return …; <statement>` or `throw …; <statement>`
    // Split the line by semicolons and look for statements after return/throw.
    // -----------------------------------------------------------------------
    const semiParts = trimmed.split(';');
    let returnThrowSeenInLine = false;
    for (let p = 0; p < semiParts.length; p++) {
      const part = semiParts[p].trim();
      if (returnThrowSeenInLine) {
        // Any non-empty, non-closing-brace part after return/throw is unreachable
        if (part !== '' && part !== '}') {
          const columnNumber = lines[i].indexOf(part, lines[i].indexOf(';'));
          findings.push({
            ruleId: rule.id,
            ruleName: rule.name,
            lineNumber: i + 1,
            columnNumber: columnNumber >= 0 ? columnNumber : 0,
            codeSnippet: trimmed,
            explanation: rule.explanation,
            label: 'Rule-Based Analysis',
          });
          returnThrowSeenInLine = false; // report only the first per segment
        }
      }
      if (/\b(?:return|throw)\b/.test(part)) {
        returnThrowSeenInLine = true;
      }
    }

    // -----------------------------------------------------------------------
    // Multi-line detection: flag carried across line boundaries
    // -----------------------------------------------------------------------
    if (afterReturnOrThrow) {
      // A closing brace (or empty line) ends the unreachable block detection
      if (trimmed === '' || trimmed === '}') {
        afterReturnOrThrow = false;
      } else {
        // Non-empty, non-closing-brace line after return/throw → unreachable
        findings.push({
          ruleId: rule.id,
          ruleName: rule.name,
          lineNumber: i + 1,
          columnNumber: lines[i].indexOf(trimmed),
          codeSnippet: trimmed,
          explanation: rule.explanation,
          label: 'Rule-Based Analysis',
        });
        // Only report the first unreachable line per block to avoid noise
        afterReturnOrThrow = false;
      }
    }

    // Set the cross-line flag based on whether this line ends with a
    // return/throw statement (last non-empty semicolon segment contains one).
    // If the return/throw was already handled inline (returnThrowSeenInLine
    // went true but had no unreachable statement on the same line), it means
    // the next line may still be unreachable.
    if (returnThrowSeenInLine) {
      afterReturnOrThrow = true;
    } else if (/\b(?:return|throw)\b/.test(trimmed)) {
      afterReturnOrThrow = true;
    } else {
      // A line without return/throw resets the cross-line flag only if we
      // weren't already carrying it (handled above in the multi-line block).
      if (!afterReturnOrThrow) {
        afterReturnOrThrow = false;
      }
    }
  }

  return findings;
}

function detectConsoleStatements(source: string): BugFinding[] {
  const rule = BUG_RULES.find((r) => r.id === 'BUG-006')!;
  const findings: BugFinding[] = [];
  const pattern = /console\.(log|warn|error|debug|info)\s*\(/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    const { lineNumber, columnNumber } = getLineAndColumn(source, match.index);
    findings.push({
      ruleId: rule.id,
      ruleName: rule.name,
      lineNumber,
      columnNumber,
      codeSnippet: getLine(source, lineNumber).trim(),
      explanation: rule.explanation,
      label: 'Rule-Based Analysis',
    });
  }

  return findings;
}

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function detectBugs(source: string): BugFinding[] {
  const stripped = stripTypeScriptSyntax(source);

  return [
    ...detectUnusedVariables(stripped),
    ...detectLooseEquality(stripped),
    ...detectUnhandledPromises(stripped),
    ...detectVarUsage(stripped),
    ...detectUnreachableCode(stripped),
    ...detectConsoleStatements(stripped),
  ];
}
