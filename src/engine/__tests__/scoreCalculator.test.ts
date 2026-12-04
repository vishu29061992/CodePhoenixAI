import { describe, it, expect } from 'vitest';
import { test } from '@fast-check/vitest';
import * as fc from 'fast-check';
import { computePhoenixScore, getScoreLabel, countUndocumentedExports } from '../scoreCalculator';

// Feature: code-phoenix-ai, Property 9: Phoenix Score is always in [0, 100]
describe('computePhoenixScore — Property 9', () => {
  test.prop([fc.nat(20), fc.nat(30), fc.nat(50)])(
    'score value is always in [0, 100]',
    (bugCount, suggestionCount, undocumentedExportCount) => {
      const result = computePhoenixScore(bugCount, suggestionCount, undocumentedExportCount);
      expect(result.value).toBeGreaterThanOrEqual(0);
      expect(result.value).toBeLessThanOrEqual(100);
    }
  );
});

// Feature: code-phoenix-ai, Property 10: Phoenix Score deduction formula is correct
describe('computePhoenixScore — Property 10', () => {
  test.prop([fc.nat(20), fc.nat(30), fc.nat(50)])(
    'score equals deduction formula result',
    (bugCount, suggestionCount, undocumentedExportCount) => {
      const expected = Math.max(0, 100 - bugCount * 5 - suggestionCount * 3 - undocumentedExportCount * 2);
      const result = computePhoenixScore(bugCount, suggestionCount, undocumentedExportCount);
      expect(result.value).toBe(expected);
    }
  );
});

// Feature: code-phoenix-ai, Property 11: Score label partitions [0, 100] correctly
describe('getScoreLabel — Property 11', () => {
  test.prop([fc.integer({ min: 0, max: 100 })])(
    'label partitions [0, 100] into exactly three ranges',
    (score) => {
      const label = getScoreLabel(score);
      
      if (score >= 80) {
        expect(label).toBe('Healthy');
      } else if (score >= 50) {
        expect(label).toBe('Needs Work');
      } else {
        expect(label).toBe('Critical');
      }
    }
  );
});

// Unit tests for countUndocumentedExports
describe('countUndocumentedExports', () => {
  it('counts exports without JSDoc', () => {
    const source = `
export function foo() {}

/** JSDoc comment */
export const bar = 42;

export class Baz {}
`;
    // foo and Baz are undocumented, bar is documented
    expect(countUndocumentedExports(source)).toBe(2);
  });

  it('returns 0 when no exports', () => {
    expect(countUndocumentedExports('const x = 1;')).toBe(0);
  });
});
