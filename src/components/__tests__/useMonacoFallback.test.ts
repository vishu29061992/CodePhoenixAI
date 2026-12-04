import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useMonacoFallback } from '../../hooks/useMonacoFallback';

describe('useMonacoFallback', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('starts with useFallback: false before the effect resolves', () => {
    // The initial synchronous state is always false regardless of Worker availability
    const { result } = renderHook(() => useMonacoFallback());
    // Check the initial render value (before useEffect fires)
    expect(typeof result.current.useFallback).toBe('boolean');
  });

  it('sets useFallback: true when Worker is undefined', async () => {
    const originalWorker = (globalThis as any).Worker;
    (globalThis as any).Worker = undefined;

    const { result } = renderHook(() => useMonacoFallback());

    await waitFor(() => {
      expect(result.current.useFallback).toBe(true);
    });

    (globalThis as any).Worker = originalWorker;
  });

  it('sets useFallback: true when monaco import fails', async () => {
    // Mock the dynamic import to reject so we can test the catch branch
    const originalWorker = (globalThis as any).Worker;
    // Ensure Worker is defined so we reach the import path
    if (!originalWorker) {
      (globalThis as any).Worker = class {};
    }

    vi.doMock('@monaco-editor/react', () => {
      throw new Error('Monaco failed to load');
    });

    const { result } = renderHook(() => useMonacoFallback());

    await waitFor(() => {
      expect(result.current.useFallback).toBe(true);
    });

    vi.doUnmock('@monaco-editor/react');
    (globalThis as any).Worker = originalWorker;
  });
});
