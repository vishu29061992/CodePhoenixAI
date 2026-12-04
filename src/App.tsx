
import { useState } from 'react';
import { useAnalysis } from './hooks/useAnalysis';
import { DEFAULT_SNIPPET } from './constants/defaultSnippet';
import { CodeEditor } from './components/CodeEditor/CodeEditor';
import { LanguageToggle } from './components/LanguageToggle/LanguageToggle';
import { PhoenixScoreCard } from './components/PhoenixScoreCard/PhoenixScoreCard';
import { BugDetectorPanel } from './components/BugDetectorPanel/BugDetectorPanel';
import { ModernizerPanel } from './components/ModernizerPanel/ModernizerPanel';
import { DiffViewer } from './components/DiffViewer/DiffViewer';
import { TestGeneratorPanel } from './components/TestGeneratorPanel/TestGeneratorPanel';
import { ExplanationPanel } from './components/ExplanationPanel/ExplanationPanel';
import { DownloadManager } from './components/DownloadManager/DownloadManager';
import { GenerativeAIPanel } from './components/GenerativeAIPanel';

import './components/shared.css';
import './App.css';

export default function App() {
  const {
    state,
    source,
    language,
    setSource,
    setLanguage,
    analyze,
    dismissError,
  } = useAnalysis();

  const [explanationLanguage, setExplanationLanguage] =
    useState<'en' | 'hi'>('en');

  const [analysisMode, setAnalysisMode] =
    useState<'rule' | 'ai'>('rule');

  const [snapshot, setSnapshot] = useState('');

  const busy = state.status === 'analyzing';

  const result =
    state.status === 'ready' &&
    snapshot === source &&
    state.result.language === language
      ? state.result
      : null;

  function runAnalysis() {
    setSnapshot(source);
    analyze();
  }

  return (
    <main className="phoenix-shell">

      <header className="phoenix-header">
        <div className="brand">
          <span className="brand-mark">🔥</span>

          <div>
            <strong>
              CODE PHOENIX <em>AI</em>
            </strong>

            <small>
              Hybrid Intelligence Workspace
            </small>
          </div>
        </div>

        <span className="local-tag">
          HYBRID AI ENGINE
        </span>
      </header>

      <section className="hero">
        <span className="eyebrow">
          LEGACY CODE • NEW POSSIBILITIES
        </span>

        <h1>
          Revive the Past.
          <br />
          <span>Build the Future.</span>
        </h1>

        <p>
          Discover code issues, identify security risks,
          modernize legacy code and generate test
          suggestions using rule-based analysis and
          Google Gemini Generative AI.
        </p>
      </section>

      <section className="workspace">

        <div className="workspace-bar">
          <h2>01 / Code workspace</h2>

          <LanguageToggle
            codeLanguage={language}
            onCodeLanguageChange={setLanguage}
            explanationLanguage={explanationLanguage}
            onExplanationLanguageChange={
              setExplanationLanguage
            }
          />
        </div>

        <div className="toolbar">
          <button
            className={
              analysisMode === 'rule' ? 'primary' : ''
            }
            disabled={busy}
            onClick={() => {
              dismissError();
              setAnalysisMode('rule');
            }}
          >
            ⚙ Rule-Based Analysis
          </button>

          <button
            className={
              analysisMode === 'ai' ? 'primary' : ''
            }
            disabled={busy}
            onClick={() => {
              dismissError();
              setAnalysisMode('ai');
            }}
          >
            ✨ Generative AI
          </button>
        </div>

        <div className="toolbar">

          <button
            onClick={() => {
              setSource(DEFAULT_SNIPPET);
              setLanguage('javascript');
              dismissError();
            }}
            disabled={busy}
          >
            Load demo
          </button>

          <button
            onClick={() => {
              setSource('');
              dismissError();
            }}
            disabled={busy}
          >
            Clear
          </button>

          <span className="character-count">
            {source.length.toLocaleString()} characters
          </span>

          {analysisMode === 'rule' && (
            <button
              className="primary"
              onClick={runAnalysis}
              disabled={busy || !source.trim()}
            >
              {busy
                ? 'Analyzing...'
                : '⚡ Analyze Code'}
            </button>
          )}

        </div>

        <CodeEditor
          value={source}
          language={language}
          onChange={setSource}
        />

        <p className="note">
          {analysisMode === 'rule'
            ? 'Local rule-based analysis. Submitted code is not executed.'
            : 'Generative AI powered by Google Gemini. Code is sent to Google for analysis. Do not submit confidential information.'}
          {' '}
          Review suggested changes and tests before use.
        </p>

      </section>

      {analysisMode === 'rule' &&
        state.status === 'error' && (
          <div className="error" role="alert">
            {state.message}

            <button onClick={dismissError}>
              Dismiss
            </button>
          </div>
        )}

      {analysisMode === 'ai' && (
        <GenerativeAIPanel
          source={source}
          language={language}
          explanationLanguage={explanationLanguage}
        />
      )}

      {analysisMode === 'rule' && (
        <section
          aria-live="polite"
          className="results"
        >

          <h2>02 / Analysis report</h2>

          {result ? (
            <>
              <div className="metrics">

                <PhoenixScoreCard
                  score={result.score}
                />

                <div className="metric">
                  <small>Potential issues</small>
                  <strong>
                    {result.bugs.length}
                  </strong>
                </div>

                <div className="metric">
                  <small>
                    Modernization suggestions
                  </small>
                  <strong>
                    {result.suggestions.length}
                  </strong>
                </div>

              </div>

              <div className="report-grid">

                <BugDetectorPanel
                  bugs={result.bugs}
                  language={language}
                />

                <ModernizerPanel
                  suggestions={result.suggestions}
                />

                <DiffViewer
                  original={snapshot}
                  improved={result.improvedSource}
                />

                <TestGeneratorPanel
                  output={result.tests}
                />

                <ExplanationPanel
                  findings={[
                    ...result.bugs,
                    ...result.suggestions,
                  ]}
                  explanationLanguage={
                    explanationLanguage
                  }
                />

                <DownloadManager
                  improvedSource={
                    result.improvedSource
                  }
                  language={language}
                  hasImprovements={
                    snapshot !== result.improvedSource
                  }
                />

              </div>
            </>
          ) : (
            <div className="placeholder">
              {busy
                ? 'Analyzing your code...'
                : 'Run Analyze Code to view a report for the current source.'}
            </div>
          )}

        </section>
      )}

      <footer>
        CODE PHOENIX AI · Hybrid AI developer toolkit ·
        Powered by Rule-Based Analysis and Google Gemini ·
        Results are suggestions, not guarantees.
      </footer>

    </main>
  );
}
