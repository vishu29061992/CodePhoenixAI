import { describe, it, expect } from 'vitest';
import { detectLegacyPatterns, applyModernizations } from '../modernizer';

// Feature: code-phoenix-ai, Property 6: Modernization rule detects its target pattern
describe('detectLegacyPatterns — Property 6', () => {
  it('MOD-001: detects var declaration', () => {
    const source = 'var x = 1;';
    const suggestions = detectLegacyPatterns(source);
    expect(suggestions.some((s) => s.ruleId === 'MOD-001')).toBe(true);
  });

  it('MOD-002: detects function expression', () => {
    const source = 'const f = function(x) { return x + 1; };';
    const suggestions = detectLegacyPatterns(source);
    expect(suggestions.some((s) => s.ruleId === 'MOD-002')).toBe(true);
  });

  it('MOD-003: detects callback pattern', () => {
    const source = 'promise.then(function(result) { return result; });';
    const suggestions = detectLegacyPatterns(source);
    expect(suggestions.some((s) => s.ruleId === 'MOD-003')).toBe(true);
  });

  it('MOD-004: detects prototype method', () => {
    const source = 'MyClass.prototype.method = function() {};';
    const suggestions = detectLegacyPatterns(source);
    expect(suggestions.some((s) => s.ruleId === 'MOD-004')).toBe(true);
  });

  it('MOD-005: detects string concatenation', () => {
    const source = 'const msg = "Hello " + name;';
    const suggestions = detectLegacyPatterns(source);
    expect(suggestions.some((s) => s.ruleId === 'MOD-005')).toBe(true);
  });

  it('MOD-006: detects arguments object', () => {
    const source = 'function f() { return arguments[0]; }';
    const suggestions = detectLegacyPatterns(source);
    expect(suggestions.some((s) => s.ruleId === 'MOD-006')).toBe(true);
  });
});

// Feature: code-phoenix-ai, Property 7: Every modernization suggestion has required fields
describe('detectLegacyPatterns — Property 7', () => {
  it('every suggestion has non-empty original, modern, and rationale.en', () => {
    const source = `
var x = 1;
const msg = "hello " + name;
`;
    const suggestions = detectLegacyPatterns(source);

    for (const suggestion of suggestions) {
      expect(suggestion.original).toBeTruthy();
      expect(suggestion.modern).toBeTruthy();
      expect(suggestion.rationale.en).toBeTruthy();
    }
  });
});

// Feature: code-phoenix-ai, Property 4: All suggestions carry "Rule-Based Analysis" label
describe('detectLegacyPatterns — Property 4', () => {
  it('every suggestion has label === "Rule-Based Analysis"', () => {
    const source = 'var x = 1;';
    const suggestions = detectLegacyPatterns(source);

    for (const suggestion of suggestions) {
      expect(suggestion.label).toBe('Rule-Based Analysis');
    }
  });
});

// Unit test for applyModernizations
describe('applyModernizations', () => {
  it('applies var → const transformation', () => {
    const source = 'var x = 1;';
    const suggestions = detectLegacyPatterns(source);
    const improved = applyModernizations(source, suggestions);
    expect(improved).toContain('const x = 1');
  });
});
