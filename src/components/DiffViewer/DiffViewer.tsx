import { buildDiff } from '../../engine/diffBuilder';
import type { DiffLine } from '../../engine/diffBuilder';
import './DiffViewer.css';

interface DiffViewerProps {
  original: string;
  improved: string;
}

export function DiffViewer({ original, improved }: DiffViewerProps) {
  const lines = buildDiff(original, improved);
  const hasChanges = lines.some((l: DiffLine) => l.type !== 'unchanged');

  return (
    <div className="diff-viewer">
      <div className="panel-header">
        <h3>⟳ Before / After</h3>
        <span className="badge badge-purple">Rule-Based Analysis</span>
      </div>
      {!hasChanges ? (
        <div className="empty-state">
          <span className="empty-icon">↔</span>
          <p>No differences to show — no improvements were applied.</p>
        </div>
      ) : (
        <div className="diff-container" role="region" aria-label="Code diff">
          {lines.map((line: DiffLine, i: number) => (
            <div
              key={i}
              className={`diff-line diff-line--${line.type}`}
              data-testid={`diff-line-${line.type}`}
            >
              <span className="diff-prefix">
                {line.type === 'added' ? '+' : line.type === 'removed' ? '−' : ' '}
              </span>
              <code className="diff-content">{line.content}</code>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
