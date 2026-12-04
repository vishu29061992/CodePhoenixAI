import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ExplanationPanel } from '../ExplanationPanel/ExplanationPanel';
import type { BugFinding } from '../../types/analysis';

const mockBug: BugFinding = {
  ruleId: 'BUG-002',
  ruleName: 'Loose Equality',
  lineNumber: 5,
  columnNumber: 4,
  codeSnippet: 'if (a == b)',
  explanation: {
    en: 'Using == can cause type coercion issues.',
    hi: '== का उपयोग प्रकार रूपांतरण समस्याएं उत्पन्न कर सकता है।',
  },
  label: 'Rule-Based Analysis',
};

describe('ExplanationPanel', () => {
  // Property 15: bilingual explanations present
  it('shows English as primary when explanationLanguage is "en"', () => {
    render(<ExplanationPanel findings={[mockBug]} explanationLanguage="en" />);
    const primaries = screen.getAllByTestId('explanation-primary');
    expect(primaries[0]).toHaveTextContent('Using == can cause type coercion issues.');
  });

  it('shows Hindi as primary when explanationLanguage is "hi"', () => {
    render(<ExplanationPanel findings={[mockBug]} explanationLanguage="hi" />);
    const primaries = screen.getAllByTestId('explanation-primary');
    expect(primaries[0]).toHaveTextContent('== का उपयोग');
  });

  it('shows secondary English text when language is "hi"', () => {
    render(<ExplanationPanel findings={[mockBug]} explanationLanguage="hi" />);
    const secondaries = screen.getAllByTestId('explanation-secondary');
    expect(secondaries[0]).toHaveTextContent('Using ==');
  });

  it('renders empty state when no findings', () => {
    render(<ExplanationPanel findings={[]} explanationLanguage="en" />);
    expect(screen.getByText(/Run analysis to see bilingual explanations/i)).toBeInTheDocument();
  });

  it('does not crash when hi is null', () => {
    const bugNoHindi: BugFinding = { ...mockBug, explanation: { en: 'English only', hi: null } };
    expect(() => render(<ExplanationPanel findings={[bugNoHindi]} explanationLanguage="hi" />)).not.toThrow();
    expect(screen.getByText('English only')).toBeInTheDocument();
  });
});
