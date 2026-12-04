import type { BugFinding, ModernizationSuggestion, BilingualString } from '../../types/analysis';

interface ExplanationPanelProps {
  findings: Array<BugFinding | ModernizationSuggestion>;
  explanationLanguage: 'en' | 'hi';
}

function getDisplayText(str: BilingualString, lang: 'en' | 'hi') {
  if (str.hi === null) {
    console.warn('[CodePhoenixAI] No Hindi translation for rule. Falling back to English.');
    return { primary: str.en, secondary: null };
  }
  return lang === 'hi'
    ? { primary: str.hi, secondary: str.en }
    : { primary: str.en, secondary: str.hi };
}

function isBugFinding(f: BugFinding | ModernizationSuggestion): f is BugFinding {
  return 'codeSnippet' in f;
}

export function ExplanationPanel({ findings, explanationLanguage }: ExplanationPanelProps) {
  const langLabel = explanationLanguage === 'hi' ? 'हिन्दी' : 'English';
  const explanation = (f: BugFinding | ModernizationSuggestion) =>
    isBugFinding(f) ? f.explanation : f.rationale;

  return (
    <div className="explanation-panel" style={{
      background: '#1A1A24',
      border: '1px solid #2A2A3A',
      borderRadius: '8px',
      padding: '16px',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ color: '#E2E8F0', margin: 0, fontSize: '16px' }}>💬 Explanations</h3>
        <span style={{
          background: '#06B6D4',
          color: '#0F0F13',
          fontSize: '11px',
          fontWeight: 600,
          padding: '2px 8px',
          borderRadius: '4px',
        }}>{langLabel}</span>
      </div>

      {findings.length === 0 ? (
        <p style={{ color: '#94A3B8', textAlign: 'center', padding: '24px 0', margin: 0 }}>
          Run analysis to see bilingual explanations.
        </p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {findings.map((finding, i) => {
            const str = explanation(finding);
            const { primary, secondary } = getDisplayText(str, explanationLanguage);
            const isBug = isBugFinding(finding);
            const nameColor = isBug ? '#F97316' : '#06B6D4';
            return (
              <li key={i} style={{ borderBottom: '1px solid #2A2A3A', padding: '12px 0' }}>
                <div style={{ color: nameColor, fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  {isBug ? '🐛' : '⚡'} {finding.ruleName}
                </div>
                <p
                  data-testid="explanation-primary"
                  style={{ color: '#E2E8F0', fontSize: '14px', margin: '0 0 4px 0', lineHeight: 1.5 }}
                >
                  {primary}
                </p>
                {secondary && (
                  <p
                    data-testid="explanation-secondary"
                    style={{ color: '#94A3B8', fontSize: '12px', margin: 0, lineHeight: 1.5 }}
                  >
                    {secondary}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
