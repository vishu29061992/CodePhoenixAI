import { describe, it, expect } from 'vitest';
import { BUG_RULES } from '../rules/bugRules';
import { MOD_RULES } from '../rules/modernizationRules';

// Feature: code-phoenix-ai, Property 3: Bug detection rules are fully documented
describe('BUG_RULES — Property 3', () => {
  it('every bug rule has non-empty id, name, rationale, and pattern', () => {
    for (const rule of BUG_RULES) {
      expect(rule.id).toBeTruthy();
      expect(rule.name).toBeTruthy();
      expect(rule.rationale).toBeTruthy();
      expect(rule.pattern).toBeTruthy();
      expect(rule.explanation.en).toBeTruthy();
    }
  });

  it('BUG_RULES has exactly 6 rules', () => {
    expect(BUG_RULES).toHaveLength(6);
  });
});

// Feature: code-phoenix-ai, Property 8: Modernization rules are documented as semantically safe
describe('MOD_RULES — Property 8', () => {
  it('every modernization rule has semanticallySafe === true and non-empty rationale', () => {
    for (const rule of MOD_RULES) {
      expect(rule.semanticallySafe).toBe(true);
      expect(rule.rationale).toBeTruthy();
      expect(rule.explanation.en).toBeTruthy();
    }
  });

  it('MOD_RULES has exactly 6 rules', () => {
    expect(MOD_RULES).toHaveLength(6);
  });
});
