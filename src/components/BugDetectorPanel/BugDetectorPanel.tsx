import type { BugFinding, Language } from '../../types/analysis';
import './BugDetectorPanel.css';

interface BugDetectorPanelProps {
  bugs: BugFinding[];
  language: Language;
}

export function BugDetectorPanel({ bugs }: BugDetectorPanelProps) {
  return (
    <div className="bug-panel">
      <div className="panel-header">
        <h3>🐛 Bug Detection</h3>
        <span className="badge badge-orange">Rule-Based Analysis</span>
      </div>
      {bugs.length === 0 ? (
        <div className="empty-state empty-state--success">
          <span className="empty-icon">✓</span>
          <p>No issues found — your code looks clean!</p>
        </div>
      ) : (
        <ul className="finding-list">
          {bugs.map((bug, i) => (
            <li key={i} className="finding-item">
              <div className="finding-header">
                <span className="finding-name">{bug.ruleName}</span>
                <span className="line-badge">Line {bug.lineNumber}</span>
              </div>
              {bug.codeSnippet && (
                <code className="finding-snippet">{bug.codeSnippet}</code>
              )}
              <p className="finding-explanation">{bug.explanation.en}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
