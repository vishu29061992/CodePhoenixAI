import { useState, useEffect } from 'react';

export function useMonacoFallback(): { useFallback: boolean } {
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    // Attempt to verify Monaco can load (Web Workers must be supported)
    if (typeof Worker === 'undefined') {
      setUseFallback(true);
      return;
    }
    // Try dynamic import — if it rejects, fall back to textarea
    import('@monaco-editor/react').catch(() => {
      setUseFallback(true);
    });
  }, []);

  return { useFallback };
}
