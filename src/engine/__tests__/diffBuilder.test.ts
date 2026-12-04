import { describe, it, expect } from 'vitest';
import { buildDiff } from '../diffBuilder';

describe('buildDiff — Task 8.1', () => {
  // Validates: Requirements 4.1, 4.2
  it('identical strings produce only unchanged lines', () => {
    const src = 'line1\nline2\nline3';
    const result = buildDiff(src, src);
    expect(result.every(l => l.type === 'unchanged')).toBe(true);
    expect(result).toHaveLength(3);
  });

  it('a single added line produces exactly one added entry', () => {
    const original = 'line1\nline3';
    const improved = 'line1\nline2\nline3';
    const result = buildDiff(original, improved);
    const added = result.filter(l => l.type === 'added');
    const unchanged = result.filter(l => l.type === 'unchanged');
    expect(added).toHaveLength(1);
    expect(added[0].content).toBe('line2');
    expect(unchanged).toHaveLength(2);
  });

  it('a single removed line produces exactly one removed entry', () => {
    const original = 'line1\nline2\nline3';
    const improved = 'line1\nline3';
    const result = buildDiff(original, improved);
    const removed = result.filter(l => l.type === 'removed');
    const unchanged = result.filter(l => l.type === 'unchanged');
    expect(removed).toHaveLength(1);
    expect(removed[0].content).toBe('line2');
    expect(unchanged).toHaveLength(2);
  });

  it('empty strings both produce empty diff', () => {
    expect(buildDiff('', '')).toHaveLength(0);
  });

  it('completely different strings mark all lines as added/removed', () => {
    const result = buildDiff('a\nb', 'x\ny');
    const changed = result.filter(l => l.type !== 'unchanged');
    expect(changed.length).toBeGreaterThan(0);
  });
});
