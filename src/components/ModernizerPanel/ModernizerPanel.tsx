import type { ModernizationSuggestion } from '../../types/analysis';
import './ModernizerPanel.css';

interface ModernizerPanelProps {
  suggestions: ModernizationSuggestion[];
}

export function ModernizerPanel({ suggestions }: ModernizerPanelProps) {
  return (
    <div className="modernizer-panel">
      <div className="panel-header">
        <h3>⚡ Code Modernizer</h3>
        <span className="badge badge-cyan">Rule-Based Analysis</span>
      </div>
      {suggestions.length === 0 ? (
        <div className="empty-state empty-state--success">
          <span className="empty-icon">✓</span>
          <p>Code is already modern — no legacy patterns found!</p>
        </div>
      ) : (
        <ul className="finding-list">
          {suggestions.map((s, i) => (
            <li key={i} className="finding-item">
              <div className="finding-header">
                <span className="finding-name" style={{ color: '#06B6D4' }}>{s.ruleName}</span>
                <span className="line-badge">Line {s.lineNumber}</span>
              </div>
              <div className="mod-comparison">
                <div className="mod-before">
                  <span className="mod-label">Before</span>
                  <code className="finding-snippet mod-snippet-before">{s.original}</code>
                </div>
                <div className="mod-after">
                  <span className="mod-label">After</span>
                  <code className="finding-snippet mod-snippet-after">{s.modern}</code>
                </div>
              </div>
              <p className="finding-explanation">{s.rationale.en}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
