import type { Language } from '../../types/analysis';

interface DownloadManagerProps {
  improvedSource: string;
  language: Language;
  hasImprovements: boolean;
}

function downloadImprovedCode(source: string, language: Language): void {
  const filename = language === 'typescript' ? 'improved-code.ts' : 'improved-code.js';
  try {
    const blob = new Blob([source], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  } catch {
    alert('Download not supported in this browser.');
  }
}

export function DownloadManager({ improvedSource, language, hasImprovements }: DownloadManagerProps) {
  const filename = language === 'typescript' ? 'improved-code.ts' : 'improved-code.js';

  return (
    <div style={{
      background: '#1A1A24',
      border: '1px solid #2A2A3A',
      borderRadius: '8px',
      padding: '16px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '8px',
    }}>
      <h3 style={{ color: '#E2E8F0', margin: 0, fontSize: '16px', alignSelf: 'flex-start' }}>
        ⬇ Download Improved Code
      </h3>
      <button
        data-testid="download-btn"
        disabled={!hasImprovements}
        title={!hasImprovements ? 'No improvements available' : `Download ${filename}`}
        onClick={() => downloadImprovedCode(improvedSource, language)}
        style={{
          marginTop: '8px',
          padding: '10px 24px',
          background: hasImprovements ? '#06B6D4' : '#2A2A3A',
          color: hasImprovements ? '#0F0F13' : '#94A3B8',
          border: 'none',
          borderRadius: '6px',
          fontWeight: 600,
          fontSize: '14px',
          cursor: hasImprovements ? 'pointer' : 'not-allowed',
          opacity: hasImprovements ? 1 : 0.4,
          transition: 'opacity 0.2s',
          width: '100%',
        }}
      >
        ⬇ Download {filename}
      </button>
      {!hasImprovements && (
        <p style={{ color: '#94A3B8', fontSize: '12px', margin: 0, textAlign: 'center' }}>
          No improvements available — run analysis first.
        </p>
      )}
    </div>
  );
}
