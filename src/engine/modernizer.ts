import * as acorn from 'acorn';
import * as walk from 'acorn-walk';
import type { ModernizationSuggestion } from '../types/analysis';
import { MOD_RULES } from './rules/modernizationRules';

// ---------------------------------------------------------------------------
// TypeScript pre-processing
// Strip TS-specific syntax so acorn (which only parses JS) can work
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
// Helper: compute 1-indexed line number from an index
// ---------------------------------------------------------------------------

function getLineNumber(source: string, index: number): number {
  const before = source.slice(0, index);
  return (before.match(/\n/g) ?? []).length + 1;
}

// ---------------------------------------------------------------------------
// Helper: get a specific line from the original source (1-indexed)
// ---------------------------------------------------------------------------

function getLine(source: string, lineNumber: number): string {
  return source.split('\n')[lineNumber - 1] ?? '';
}

// ---------------------------------------------------------------------------
// Rule MOD-001: var → const/let
// ---------------------------------------------------------------------------

function detectVarDeclarations(source: string): ModernizationSuggestion[] {
  const rule = MOD_RULES.find((r) => r.id === 'MOD-001')!;
  const suggestions: ModernizationSuggestion[] = [];
  const pattern = /\bvar\b/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    const lineNumber = getLineNumber(source, match.index);
    const original = getLine(source, lineNumber).trim();

    // For MVP, we always suggest `const` (simplified approach)
    // A more sophisticated version would check for reassignment
    const modern = original.replace(/\bvar\b/, 'const');

    suggestions.push({
      ruleId: rule.id,
      ruleName: rule.name,
      lineNumber,
      original,
      modern,
      rationale: rule.explanation,
      label: 'Rule-Based Analysis',
    });
  }

  return suggestions;
}

// ---------------------------------------------------------------------------
// Rule MOD-002: Function Expression → Arrow Function
// ---------------------------------------------------------------------------

function detectFunctionExpressions(
  source: string,
  stripped: string,
): ModernizationSuggestion[] {
  const rule = MOD_RULES.find((r) => r.id === 'MOD-002')!;
  const suggestions: ModernizationSuggestion[] = [];

  try {
    const ast = acorn.parse(stripped, {
      ecmaVersion: 2022,
      sourceType: 'module',
      locations: true,
    });

    walk.simple(ast, {
      VariableDeclarator(node: any) {
        // Check if the init is a FunctionExpression
        if (node.init?.type === 'FunctionExpression') {
          const funcNode = node.init;

          // Check if the function uses `this` or `arguments`
          let usesThisOrArguments = false;
          walk.simple(funcNode, {
            ThisExpression() {
              usesThisOrArguments = true;
            },
            Identifier(innerNode: any) {
              if (innerNode.name === 'arguments') {
                usesThisOrArguments = true;
              }
            },
          });

          // Only suggest arrow function if semantically safe
          if (!usesThisOrArguments) {
            const lineNumber = getLineNumber(stripped, funcNode.start);
            const original = getLine(source, lineNumber).trim();

            // Build a simplified arrow function suggestion
            const params = funcNode.params
              .map((p: any) => (p.name ? p.name : '...'))
              .join(', ');

            // Check if function body is a BlockStatement or single expression
            const hasBlockBody = funcNode.body.type === 'BlockStatement';
            const modern = hasBlockBody
              ? `const ${node.id?.name ?? 'fn'} = (${params}) => { /* ... */ };`
              : `const ${node.id?.name ?? 'fn'} = (${params}) => /* ... */;`;

            suggestions.push({
              ruleId: rule.id,
              ruleName: rule.name,
              lineNumber,
              original,
              modern,
              rationale: rule.explanation,
              label: 'Rule-Based Analysis',
            });
          }
        }
      },
      AssignmentExpression(node: any) {
        // Also check for assignment expressions like `obj.method = function() {}`
        if (node.right?.type === 'FunctionExpression') {
          const funcNode = node.right;

          let usesThisOrArguments = false;
          walk.simple(funcNode, {
            ThisExpression() {
              usesThisOrArguments = true;
            },
            Identifier(innerNode: any) {
              if (innerNode.name === 'arguments') {
                usesThisOrArguments = true;
              }
            },
          });

          if (!usesThisOrArguments) {
            const lineNumber = getLineNumber(stripped, funcNode.start);
            const original = getLine(source, lineNumber).trim();

            const params = funcNode.params
              .map((p: any) => (p.name ? p.name : '...'))
              .join(', ');

            const modern = `(${params}) => { /* ... */ }`;

            suggestions.push({
              ruleId: rule.id,
              ruleName: rule.name,
              lineNumber,
              original,
              modern,
              rationale: rule.explanation,
              label: 'Rule-Based Analysis',
            });
          }
        }
      },
    });
  } catch (error) {
    // If parsing fails, skip MOD-002 detection for this source
    // (This can happen with malformed code or unsupported syntax)
  }

  return suggestions;
}

// ---------------------------------------------------------------------------
// Rule MOD-003: Callback → async/await
// ---------------------------------------------------------------------------

function detectCallbackPatterns(source: string): ModernizationSuggestion[] {
  const rule = MOD_RULES.find((r) => r.id === 'MOD-003')!;
  const suggestions: ModernizationSuggestion[] = [];

  // Match .then(function or .then((
  const pattern = /\.then\s*\(\s*(?:function|[(])/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    const lineNumber = getLineNumber(source, match.index);
    const original = getLine(source, lineNumber).trim();

    // Suggest async/await pattern
    const modern = 'const result = await promise; // Replace .then() with await';

    suggestions.push({
      ruleId: rule.id,
      ruleName: rule.name,
      lineNumber,
      original,
      modern,
      rationale: rule.explanation,
      label: 'Rule-Based Analysis',
    });
  }

  return suggestions;
}

// ---------------------------------------------------------------------------
// Rule MOD-004: prototype Class → ES6 Class
// ---------------------------------------------------------------------------

function detectPrototypeClasses(source: string): ModernizationSuggestion[] {
  const rule = MOD_RULES.find((r) => r.id === 'MOD-004')!;
  const suggestions: ModernizationSuggestion[] = [];

  // Match .prototype.methodName = function
  const pattern = /\.prototype\.(\w+)\s*=\s*function/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    const lineNumber = getLineNumber(source, match.index);
    const original = getLine(source, lineNumber).trim();
    const methodName = match[1];

    // Suggest ES6 class method syntax
    const modern = `class ClassName {\n  ${methodName}() { /* ... */ }\n}`;

    suggestions.push({
      ruleId: rule.id,
      ruleName: rule.name,
      lineNumber,
      original,
      modern,
      rationale: rule.explanation,
      label: 'Rule-Based Analysis',
    });
  }

  return suggestions;
}

// ---------------------------------------------------------------------------
// Rule MOD-005: String Concatenation → Template Literal
// ---------------------------------------------------------------------------

function detectStringConcatenation(source: string): ModernizationSuggestion[] {
  const rule = MOD_RULES.find((r) => r.id === 'MOD-005')!;
  const suggestions: ModernizationSuggestion[] = [];

  // Match string literal followed by +
  // Covers both single and double quotes
  const pattern = /['"][^'"]*['"]\s*\+\s*/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    const lineNumber = getLineNumber(source, match.index);
    const original = getLine(source, lineNumber).trim();

    // Suggest template literal (simplified placeholder)
    const modern = '`${variable}` // Use template literal instead of concatenation';

    suggestions.push({
      ruleId: rule.id,
      ruleName: rule.name,
      lineNumber,
      original,
      modern,
      rationale: rule.explanation,
      label: 'Rule-Based Analysis',
    });
  }

  return suggestions;
}

// ---------------------------------------------------------------------------
// Rule MOD-006: arguments → Rest Parameters
// ---------------------------------------------------------------------------

function detectArgumentsUsage(source: string): ModernizationSuggestion[] {
  const rule = MOD_RULES.find((r) => r.id === 'MOD-006')!;
  const suggestions: ModernizationSuggestion[] = [];

  // Match the arguments object inside function bodies
  const pattern = /\barguments\b/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(source)) !== null) {
    const lineNumber = getLineNumber(source, match.index);
    const original = getLine(source, lineNumber).trim();

    // Suggest rest parameters
    const modern = 'function fn(...args) { /* Use args instead of arguments */ }';

    suggestions.push({
      ruleId: rule.id,
      ruleName: rule.name,
      lineNumber,
      original,
      modern,
      rationale: rule.explanation,
      label: 'Rule-Based Analysis',
    });
  }

  return suggestions;
}

// ---------------------------------------------------------------------------
// Public API: detectLegacyPatterns
// ---------------------------------------------------------------------------

export function detectLegacyPatterns(source: string): ModernizationSuggestion[] {
  const stripped = stripTypeScriptSyntax(source);

  return [
    ...detectVarDeclarations(source),
    ...detectFunctionExpressions(source, stripped),
    ...detectCallbackPatterns(source),
    ...detectPrototypeClasses(source),
    ...detectStringConcatenation(source),
    ...detectArgumentsUsage(source),
  ];
}

// ---------------------------------------------------------------------------
// Public API: applyModernizations
// ---------------------------------------------------------------------------

export function applyModernizations(
  source: string,
  suggestions: ModernizationSuggestion[],
): string {
  if (suggestions.length === 0) {
    return source;
  }

  try {
    const ast = acorn.parse(source, {
      ecmaVersion: 'latest',
      sourceType: 'module',
      locations: true,
    });

    const edits: {
      start: number;
      end: number;
      replacement: string;
    }[] = [];

    // Conservative transformation:
    // Only isolated, single-statement literal declarations.
    if (
      ast.body.length === 1 &&
      suggestions.some(s => s.ruleId === 'MOD-001')
    ) {
      const node = ast.body[0];

      if (
        node.type === 'VariableDeclaration' &&
        node.kind === 'var' &&
        node.declarations.length === 1
      ) {
        const declaration = node.declarations[0];

        if (
          declaration.id.type === 'Identifier' &&
          declaration.init?.type === 'Literal'
        ) {
          edits.push({
            start: node.start,
            end: node.start + 3,
            replacement: 'const',
          });
        }
      }
    }

    let improved = source;

    for (const edit of edits.sort(
      (a, b) => b.start - a.start
    )) {
      improved =
        improved.slice(0, edit.start) +
        edit.replacement +
        improved.slice(edit.end);
    }

    // Validate output without executing submitted code.
    acorn.parse(improved, {
      ecmaVersion: 'latest',
      sourceType: 'module',
    });

    return improved;
  } catch {
    return source;
  }
}