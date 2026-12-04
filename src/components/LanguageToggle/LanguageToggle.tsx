import type { Language } from '../../types/analysis';
import './LanguageToggle.css';

interface LanguageToggleProps {
  codeLanguage: Language;
  onCodeLanguageChange: (lang: Language) => void;
  explanationLanguage: 'en' | 'hi';
  onExplanationLanguageChange: (lang: 'en' | 'hi') => void;
}

export function LanguageToggle({
  codeLanguage,
  onCodeLanguageChange,
  explanationLanguage,
  onExplanationLanguageChange,
}: LanguageToggleProps) {
  return (
    <div className="language-toggles">
      <div className="toggle-group">
        <span className="toggle-label">Language</span>
        <div className="toggle-buttons">
          <button
            className={`toggle-btn ${codeLanguage === 'javascript' ? 'active-purple' : ''}`}
            onClick={() => onCodeLanguageChange('javascript')}
          >
            JavaScript
          </button>
          <button
            className={`toggle-btn ${codeLanguage === 'typescript' ? 'active-purple' : ''}`}
            onClick={() => onCodeLanguageChange('typescript')}
          >
            TypeScript
          </button>
        </div>
      </div>

      <div className="toggle-group">
        <span className="toggle-label">Explanations</span>
        <div className="toggle-buttons">
          <button
            className={`toggle-btn ${explanationLanguage === 'en' ? 'active-cyan' : ''}`}
            onClick={() => onExplanationLanguageChange('en')}
          >
            English
          </button>
          <button
            className={`toggle-btn ${explanationLanguage === 'hi' ? 'active-cyan' : ''}`}
            onClick={() => onExplanationLanguageChange('hi')}
          >
            हिन्दी
          </button>
        </div>
      </div>
    </div>
  );
}
