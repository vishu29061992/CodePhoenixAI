import type { TestOutput } from '../../types/analysis';

interface TestGeneratorPanelProps {
  output: TestOutput;
}

export function TestGeneratorPanel({ output }: TestGeneratorPanelProps) {
  return (
    <div style={{
      background: '#1A1A24',
      border: '1px solid #2A2A3A',
      borderRadius: '8px',
      padding: '16px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ color: '#E2E8F0', margin: 0, fontSize: '16px' }}>🧪 Test Suggestions</h3>
        <span style={{
          background: '#7C3AED',
          color: '#fff',
          fontSize: '11px',
          fontWeight: 600,
          padding: '2px 8px',
          borderRadius: '4px',
        }}>Rule-Based Analysis</span>
      </div>

      {!output.hasExports ? (
        <div style={{ textAlign: 'center', padding: '24px 0', color: '#94A3B8' }}>
          <p style={{ margin: 0 }}>
            No testable exports detected — export a function or class to generate test suggestions.
          </p>
        </div>
      ) : (
        <>
          <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              background: '#7C3AED',
              color: '#fff',
              borderRadius: '4px',
              padding: '2px 8px',
              fontSize: '12px',
            }}>
              {output.exportCount} export{output.exportCount !== 1 ? 's' : ''} detected
            </span>
          </div>
          <pre style={{
            background: '#0F0F13',
            color: '#06B6D4',
            fontFamily: "'Consolas', 'Monaco', 'Courier New', monospace",
            fontSize: '12px',
            padding: '16px',
            borderRadius: '6px',
            overflowX: 'auto',
            overflowY: 'auto',
            maxHeight: '400px',
            margin: '0 0 12px 0',
            whiteSpace: 'pre',
          }}>
            <code>{output.code}</code>
          </pre>
          <p style={{
            color: '#F97316',
            fontSize: '12px',
            margin: 0,
            padding: '8px',
            background: 'rgba(249, 115, 22, 0.1)',
            borderRadius: '4px',
            borderLeft: '3px solid #F97316',
          }}>
            ⚠ Suggested — review before use. These are scaffolds, not complete tests.
          </p>
        </>
      )}
    </div>
  );
}
