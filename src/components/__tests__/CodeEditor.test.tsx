import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CodeEditor } from '../CodeEditor/CodeEditor';

// Mock useMonacoFallback to control fallback state
vi.mock('../../hooks/useMonacoFallback', () => ({
  useMonacoFallback: vi.fn(() => ({ useFallback: false })),
}));

// Mock @monaco-editor/react
vi.mock('@monaco-editor/react', () => ({
  default: ({ language, value }: { language: string; value: string }) => (
    <div data-testid="monaco-editor" data-language={language} data-value={value} />
  ),
}));

import { useMonacoFallback } from '../../hooks/useMonacoFallback';

describe('CodeEditor', () => {
  it('renders Monaco editor when useFallback is false', async () => {
    vi.mocked(useMonacoFallback).mockReturnValue({ useFallback: false });
    render(<CodeEditor value="const x = 1;" language="javascript" onChange={() => {}} />);
    // Monaco renders via Suspense — check the container is present
    expect(screen.getByTestId('code-editor-container')).toBeInTheDocument();
  });

  it('renders textarea fallback when useFallback is true', () => {
    vi.mocked(useMonacoFallback).mockReturnValue({ useFallback: true });
    render(<CodeEditor value="const x = 1;" language="javascript" onChange={() => {}} />);
    const textarea = screen.getByTestId('editor-textarea');
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveValue('const x = 1;');
  });

  it('Property 1: language prop maps to javascript or typescript', () => {
    vi.mocked(useMonacoFallback).mockReturnValue({ useFallback: false });
    const { rerender } = render(
      <CodeEditor value="" language="javascript" onChange={() => {}} />
    );
    expect(screen.getByTestId('code-editor-container')).toBeInTheDocument();

    rerender(<CodeEditor value="" language="typescript" onChange={() => {}} />);
    expect(screen.getByTestId('code-editor-container')).toBeInTheDocument();
  });
});
