import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DownloadManager } from '../DownloadManager/DownloadManager';

describe('DownloadManager', () => {
  it('button is disabled when hasImprovements is false', () => {
    render(<DownloadManager improvedSource="" language="javascript" hasImprovements={false} />);
    const btn = screen.getByTestId('download-btn');
    expect(btn).toBeDisabled();
  });

  it('button is enabled when hasImprovements is true', () => {
    render(<DownloadManager improvedSource="const x = 1;" language="javascript" hasImprovements={true} />);
    const btn = screen.getByTestId('download-btn');
    expect(btn).not.toBeDisabled();
  });

  it('shows tooltip "No improvements available" when disabled', () => {
    render(<DownloadManager improvedSource="" language="javascript" hasImprovements={false} />);
    const btn = screen.getByTestId('download-btn');
    expect(btn).toHaveAttribute('title', 'No improvements available');
  });

  // Property 16: Download filename matches selected language
  it('shows improved-code.js for javascript', () => {
    render(<DownloadManager improvedSource="const x = 1;" language="javascript" hasImprovements={true} />);
    expect(screen.getByText(/improved-code\.js/)).toBeInTheDocument();
  });

  it('shows improved-code.ts for typescript', () => {
    render(<DownloadManager improvedSource="const x = 1;" language="typescript" hasImprovements={true} />);
    expect(screen.getByText(/improved-code\.ts/)).toBeInTheDocument();
  });
});
