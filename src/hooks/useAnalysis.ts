import { useState, useCallback } from 'react';
import type { Language, AnalysisState } from '../types/analysis';
import { analyzeCode } from '../engine/ruleEngine';
import { DEFAULT_SNIPPET } from '../constants/defaultSnippet';

export function useAnalysis() {
  const [source, setSource] = useState<string>(DEFAULT_SNIPPET);
  const [language, setLanguage] = useState<Language>('javascript');
  const [state, setState] = useState<AnalysisState>({ status: 'idle' });

  const analyze = useCallback(() => {
    // Guard: reject sources over 500 KB
    if (source.length > 512_000) {
      setState({ status: 'error', message: 'Source too large (max 500 KB).' });
      return;
    }

    setState({ status: 'analyzing' });

    // Run analysis in a microtask to allow the UI to show the loading state
    queueMicrotask(() => {
      try {
        const result = analyzeCode(source, language);
        setState({ status: 'ready', result });
      } catch (err) {
        setState({
          status: 'error',
          message: err instanceof Error ? err.message : 'An unexpected error occurred.',
        });
      }
    });
  }, [source, language]);

  const dismissError = useCallback(() => {
    setState({ status: 'idle' });
  }, []);

  return { state, source, language, setSource, setLanguage, analyze, dismissError };
}
