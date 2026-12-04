import { describe, it, expect } from 'vitest';
import { analyzeCode } from '../ruleEngine';
import ruleEngineSource from '../ruleEngine.ts?raw';

// A representative JS snippet that exercises multiple rules
const SAMPLE_SOURCE = `
var counter = 0;

function add(a, b) {
  console.log("adding");
  return a + b;
  counter++;
}

const greet = function(name) {
  return "Hello " + name;
};

fetch('/api/data').then(r => r.json());
`;

// Feature: code-phoenix-ai, Property 4 (AnalysisResult): result carries "Rule-Based Analysis" label
describe('analyzeCode — Property 4', () => {
  it('AnalysisResult carries label === "Rule-Based Analysis"', () => {
    const result = analyzeCode(SAMPLE_SOURCE, 'javascript');
    expect(result.label).toBe('Rule-Based Analysis');
  });

  it('every bug finding carries label === "Rule-Based Analysis"', () => {
    const result = analyzeCode(SAMPLE_SOURCE, 'javascript');
    for (const bug of result.bugs) {
      expect(bug.label).toBe('Rule-Based Analysis');
    }
  });

  it('every suggestion carries label === "Rule-Based Analysis"', () => {
    const result = analyzeCode(SAMPLE_SOURCE, 'javascript');
    for (const s of result.suggestions) {
      expect(s.label).toBe('Rule-Based Analysis');
    }
  });
});

// Feature: code-phoenix-ai, Property 17: Analyzer never calls forbidden execution APIs
describe('analyzeCode — Property 17 (static source check)', () => {
  it('ruleEngine.ts source does not reference eval or new Function', () => {
    // Read the source file text directly — this is a static assertion on the module source
    const src = ruleEngineSource;
    // Should not have eval( or new Function(
    expect(src).not.toMatch(/\beval\s*\(/);
    expect(src).not.toMatch(/new\s+Function\s*\(/);
    expect(src).not.toMatch(/setTimeout\s*\(\s*['"]/);
    expect(src).not.toMatch(/setInterval\s*\(\s*['"]/);
  });
});

// Feature: code-phoenix-ai, Property 18: Analyzer never makes network requests
describe('analyzeCode — Property 18 (static source check)', () => {
  it('ruleEngine.ts source does not reference fetch or XMLHttpRequest or sendBeacon', () => {
    const src = ruleEngineSource;
    expect(src).not.toMatch(/\bfetch\s*\(/);
    expect(src).not.toMatch(/XMLHttpRequest/);
    expect(src).not.toMatch(/sendBeacon/);
  });
});

// Integration: result shape is complete
describe('analyzeCode — result shape', () => {
  it('returns all required fields', () => {
    const result = analyzeCode(SAMPLE_SOURCE, 'javascript');
    expect(result).toHaveProperty('bugs');
    expect(result).toHaveProperty('suggestions');
    expect(result).toHaveProperty('score');
    expect(result).toHaveProperty('tests');
    expect(result).toHaveProperty('improvedSource');
    expect(result).toHaveProperty('language', 'javascript');
  });

  it('score value is in [0, 100]', () => {
    const result = analyzeCode(SAMPLE_SOURCE, 'javascript');
    expect(result.score.value).toBeGreaterThanOrEqual(0);
    expect(result.score.value).toBeLessThanOrEqual(100);
  });

  it('detects bugs in the sample source', () => {
    const result = analyzeCode(SAMPLE_SOURCE, 'javascript');
    expect(result.bugs.length).toBeGreaterThan(0);
  });

  it('detects legacy patterns in the sample source', () => {
    const result = analyzeCode(SAMPLE_SOURCE, 'javascript');
    expect(result.suggestions.length).toBeGreaterThan(0);
  });

  it('improvedSource is a string', () => {
    const result = analyzeCode(SAMPLE_SOURCE, 'javascript');
    expect(typeof result.improvedSource).toBe('string');
  });

  it('typescript language is passed through to result', () => {
    const result = analyzeCode('export function greet() {}', 'typescript');
    expect(result.language).toBe('typescript');
  });
});
