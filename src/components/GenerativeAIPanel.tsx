
import { useState } from 'react';

interface AIResult {
  summary: string;
  score: number;
  bugs: unknown[];
  securityIssues: unknown[];
  recommendations: unknown[];
  improvedCode: string;
  generatedTests: string;
  explanationEnglish: string;
  explanationHindi: string;
  warnings: unknown[];
}

interface Props {
  source: string;
  language: 'javascript' | 'typescript';
  explanationLanguage: 'en' | 'hi';
}

function FindingList({
  items,
}: {
  items: unknown[];
}) {
  if (!items?.length) {
    return <p>No findings reported.</p>;
  }

  return (
    <ul>
      {items.map((item, index) => (
        <li key={index} style={{ marginBottom: 12 }}>
          {typeof item === 'string' ? (
            item
          ) : (
            <pre style={{ whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(item, null, 2)}
            </pre>
          )}
        </li>
      ))}
    </ul>
  );
}

function downloadFile(
  content: string,
  filename: string
) {
  const blob = new Blob([content], {
    type: 'text/plain;charset=utf-8',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function GenerativeAIPanel({
  source,
  language,
  explanationLanguage,
}: Props) {
  const [report, setReport] = useState<{
    source: string;
    language: string;
    result: AIResult;
  } | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const result =
    report?.source === source &&
    report?.language === language
      ? report.result
      : null;

  async function analyzeWithAI() {
    setBusy(true);
    setError('');
    setReport(null);

    try {
      const response = await fetch(
        'http://127.0.0.1:3001/api/ai/analyze',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            code: source,
            language,
          }),
          signal: AbortSignal.timeout(120000),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || 'AI analysis failed'
        );
      }

      const r = data.result;

      if (
        !r ||
        typeof r.summary !== 'string' ||
        typeof r.score !== 'number' ||
        !Number.isFinite(r.score) ||
        r.score < 0 ||
        r.score > 100 ||
        typeof r.improvedCode !== 'string' ||
        typeof r.generatedTests !== 'string' ||
        typeof r.explanationEnglish !== 'string' ||
        typeof r.explanationHindi !== 'string' ||
        !Array.isArray(r.bugs) ||
        !Array.isArray(r.securityIssues) ||
        !Array.isArray(r.recommendations) ||
        !Array.isArray(r.warnings)
      ) {
        throw new Error(
          'Unexpected AI response. Please retry.'
        );
      }

      setReport({
        source,
        language,
        result: r,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to AI engine'
      );
    } finally {
      setBusy(false);
    }
  }

  const extension =
    language === 'typescript' ? 'ts' : 'js';

  return (
    <section className="results">
      <h2>02 / Generative AI Analysis</h2>

      <div className="metric">
        <h3>✨ Google Gemini AI Engine</h3>

        <p>
          Context-aware code modernization,
          security analysis and test generation.
        </p>

        <p className="note">
          Your submitted code is sent to Google
          Gemini for analysis. Do not submit API
          keys, passwords or confidential code.
        </p>

        <button
          className="primary"
          onClick={analyzeWithAI}
          disabled={
            busy ||
            !source.trim() ||
            source.length > 30000
          }
        >
          {busy
            ? 'AI is analyzing your code...'
            : '✨ Analyze with Generative AI'}
        </button>
      </div>

      {source.length > 30000 && (
        <p className="error">
          AI analysis supports up to 30,000 characters.
        </p>
      )}

      {busy && (
        <div className="placeholder" role="status">
          Analyzing code, identifying risks and
          generating recommendations...
        </div>
      )}

      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}

      {result && (
        <>
          <div className="metrics">
            <div className="metric">
              <small>AI Estimated Score</small>
              <strong>{result.score}/100</strong>
            </div>

            <div className="metric">
              <small>Potential Bugs</small>
              <strong>{result.bugs.length}</strong>
            </div>

            <div className="metric">
              <small>Potential Security Issues</small>
              <strong>
                {result.securityIssues.length}
              </strong>
            </div>
          </div>

          <div className="metric">
            <h3>AI Executive Summary</h3>
            <p>{result.summary}</p>
          </div>

          <div className="report-grid">
            <div className="metric">
              <h3>🐛 AI Bug Detection</h3>
              <FindingList items={result.bugs} />
            </div>

            <div className="metric">
              <h3>🛡 Security Analysis</h3>
              <FindingList
                items={result.securityIssues}
              />
            </div>

            <div className="metric">
              <h3>⚡ AI Recommendations</h3>
              <FindingList
                items={result.recommendations}
              />
            </div>

            <div className="metric">
              <h3>💬 AI Explanation</h3>
              <p style={{ whiteSpace: 'pre-wrap' }}>
                {explanationLanguage === 'hi'
                  ? result.explanationHindi
                  : result.explanationEnglish}
              </p>
            </div>

            <div className="metric">
              <h3>🚀 AI Modernized Code</h3>

              <pre
                style={{
                  overflow: 'auto',
                  maxHeight: 400,
                  whiteSpace: 'pre-wrap',
                  fontSize: 13,
                }}
              >
                {result.improvedCode}
              </pre>

              <button
                className="primary"
                disabled={!result.improvedCode}
                onClick={() =>
                  downloadFile(
                    result.improvedCode,
                    `phoenix-ai-improved.${extension}`
                  )
                }
              >
                Download AI Code
              </button>
            </div>

            <div className="metric">
              <h3>🧪 AI Generated Tests</h3>

              <pre
                style={{
                  overflow: 'auto',
                  maxHeight: 400,
                  whiteSpace: 'pre-wrap',
                  fontSize: 13,
                }}
              >
                {result.generatedTests}
              </pre>

              <button
                className="primary"
                disabled={!result.generatedTests}
                onClick={() =>
                  downloadFile(
                    result.generatedTests,
                    `phoenix-ai.test.${extension}`
                  )
                }
              >
                Download AI Tests
              </button>
            </div>
          </div>

          <div className="metric">
            <h3>⚠ AI Warnings</h3>
            <FindingList items={result.warnings} />
            <p className="note">
              AI-generated suggestions have not been
              executed or verified. Review and test
              all changes before production use.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
