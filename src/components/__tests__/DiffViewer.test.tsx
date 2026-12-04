import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DiffViewer } from '../DiffViewer/DiffViewer';

describe('DiffViewer', () => {
  // Validates: Requirements 4.2, 4.3
  it('shows "No differences" message for identical inputs', () => {
    render(<DiffViewer original="hello\nworld" improved="hello\nworld" />);
    expect(screen.getByText(/No differences to show/i)).toBeInTheDocument();
  });

  it('renders diff-line--added for added lines', () => {
    render(<DiffViewer original="line1\nline3" improved="line1\nline2\nline3" />);
    const added = screen.getAllByTestId('diff-line-added');
    expect(added.length).toBeGreaterThan(0);
  });

  it('renders diff-line--removed for removed lines', () => {
    render(<DiffViewer original="line1\nline2\nline3" improved="line1\nline3" />);
    const removed = screen.getAllByTestId('diff-line-removed');
    expect(removed.length).toBeGreaterThan(0);
  });
});
