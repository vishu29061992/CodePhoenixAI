import { describe, it, expect } from 'vitest';
import { detectBugs } from '../bugDetector';

// Feature: code-phoenix-ai, Property 2: Every bug finding has required fields
describe('detectBugs — Property 2', () => {
  it('every finding has non-empty lineNumber, ruleName, and explanation.en', () => {
    const source = `
var x = 1;
if (a == b) {}
console.log('test');
`;
    const findings = detectBugs(source);

    for (const finding of findings) {
      expect(finding.lineNumber).toBeGreaterThan(0);
      expect(finding.ruleName).toBeTruthy();
      expect(finding.explanation.en).toBeTruthy();
    }
  });
});

// Feature: code-phoenix-ai, Property 4: All analysis output carries "Rule-Based Analysis" label
describe('detectBugs — Property 4', () => {
  it('every finding has label === "Rule-Based Analysis"', () => {
    const source = `var x = 1;\nconsole.log(x);`;
    const findings = detectBugs(source);

    for (const finding of findings) {
      expect(finding.label).toBe('Rule-Based Analysis');
    }
  });
});

// Feature: code-phoenix-ai, Property 5: Bug rule detects its target pattern and only its target pattern
describe('detectBugs — Property 5', () => {
  it('BUG-001: detects unused variable', () => {
    const positive = 'let unused = 42;';
    expect(detectBugs(positive).some((f) => f.ruleId === 'BUG-001')).toBe(true);

    const negative = 'let used = 42; console.log(used);';
    expect(detectBugs(negative).some((f) => f.ruleId === 'BUG-001')).toBe(false);
  });

  it('BUG-002: detects loose equality', () => {
    const positive = 'if (a == b) {}';
    expect(detectBugs(positive).some((f) => f.ruleId === 'BUG-002')).toBe(true);

    const negative = 'if (a === b) {}';
    expect(detectBugs(negative).some((f) => f.ruleId === 'BUG-002')).toBe(false);
  });

  it('BUG-003: detects unhandled promise', () => {
    const positive = 'fetch(url).then(r => r.json());';
    expect(detectBugs(positive).some((f) => f.ruleId === 'BUG-003')).toBe(true);

    const negative = 'fetch(url).then(r => r.json()).catch(e => console.error(e));';
    expect(detectBugs(negative).some((f) => f.ruleId === 'BUG-003')).toBe(false);
  });

  it('BUG-004: detects var usage', () => {
    const positive = 'var x = 1;';
    expect(detectBugs(positive).some((f) => f.ruleId === 'BUG-004')).toBe(true);

    const negative = 'const x = 1;';
    expect(detectBugs(negative).some((f) => f.ruleId === 'BUG-004')).toBe(false);
  });

  it('BUG-005: detects unreachable code', () => {
    const positive = 'function f() { return 1; console.log("never"); }';
    expect(detectBugs(positive).some((f) => f.ruleId === 'BUG-005')).toBe(true);

    const negative = 'function f() { return 1; }';
    expect(detectBugs(negative).some((f) => f.ruleId === 'BUG-005')).toBe(false);
  });

  it('BUG-006: detects console statements', () => {
    const positive = 'console.log("debug");';
    expect(detectBugs(positive).some((f) => f.ruleId === 'BUG-006')).toBe(true);

    const negative = 'const x = 1;';
    expect(detectBugs(negative).some((f) => f.ruleId === 'BUG-006')).toBe(false);
  });
});
