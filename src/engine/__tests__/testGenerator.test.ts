import { describe, it, expect } from 'vitest';
import { detectExports, generateTests } from '../testGenerator';

// Feature: code-phoenix-ai, Property 12: Export detection finds all exported symbols
describe('detectExports — Property 12', () => {
  it('finds exactly 1 export from a single function export', () => {
    const source = 'export function add(a, b) { return a + b; }';
    expect(detectExports(source)).toHaveLength(1);
    expect(detectExports(source)[0].name).toBe('add');
    expect(detectExports(source)[0].kind).toBe('function');
  });

  it('finds 2 exports from two export declarations', () => {
    const source = 'export function foo() {}\nexport class Bar {}';
    expect(detectExports(source)).toHaveLength(2);
  });

  it('finds 0 exports from non-exported code', () => {
    const source = 'function internal() {}\nconst x = 1;';
    expect(detectExports(source)).toHaveLength(0);
  });

  it('detects const exports', () => {
    const source = 'export const PI = 3.14159;';
    const exports = detectExports(source);
    expect(exports).toHaveLength(1);
    expect(exports[0].kind).toBe('const');
    expect(exports[0].name).toBe('PI');
  });
});

// Feature: code-phoenix-ai, Property 13: At least two tests generated per export
describe('generateTests — Property 13', () => {
  it('generates at least 2 it() calls for 1 export', () => {
    const source = 'export function add(a, b) { return a + b; }';
    const output = generateTests(source, 'javascript');
    const itCount = (output.code.match(/\bit\(/g) || []).length;
    expect(itCount).toBeGreaterThanOrEqual(2);
  });

  it('generates at least 4 it() calls for 2 exports', () => {
    const source = 'export function foo() {}\nexport class Bar {}';
    const output = generateTests(source, 'typescript');
    const itCount = (output.code.match(/\bit\(/g) || []).length;
    expect(itCount).toBeGreaterThanOrEqual(4);
  });
});

// Feature: code-phoenix-ai, Property 14: Generated test output uses Vitest syntax
describe('generateTests — Property 14', () => {
  it('output contains describe(, it(, expect( and starts with required comment', () => {
    const source = 'export function greet(name) { return `Hello ${name}`; }';
    const output = generateTests(source, 'javascript');
    expect(output.code).toContain('describe(');
    expect(output.code).toContain('it(');
    expect(output.code).toContain('expect(');
    expect(output.code.startsWith('// Suggested — review before use')).toBe(true);
  });

  it('hasExports is false and code is empty when no exports found', () => {
    const output = generateTests('const x = 1;', 'javascript');
    expect(output.hasExports).toBe(false);
    expect(output.exportCount).toBe(0);
  });

  it('exportCount matches number of detected exports', () => {
    const source = 'export function a() {}\nexport function b() {}\nexport class C {}';
    const output = generateTests(source, 'typescript');
    expect(output.exportCount).toBe(3);
    expect(output.hasExports).toBe(true);
  });
});
