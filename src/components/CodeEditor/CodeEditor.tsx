import { lazy, Suspense } from 'react';
import type { Language } from '../../types/analysis';
import { useMonacoFallback } from '../../hooks/useMonacoFallback';
import './CodeEditor.css';

const MonacoEditor = lazy(() => import('@monaco-editor/react'));

export interface CodeEditorProps {
  value: string;
  language: Language;
  onChange: (value: string) => void;
}

const MONACO_OPTIONS = {
  fontSize: 14,
  minimap: { enabled: false },
  scrollBeyondLastLine: false,
  wordWrap: 'on' as const,
};

function EditorSkeleton() {
  return <div className="editor-skeleton">Loading editor…</div>;
}

export function CodeEditor({ value, language, onChange }: CodeEditorProps) {
  const { useFallback } = useMonacoFallback();

  return (
    <div className="code-editor-container" data-testid="code-editor-container">
      {useFallback ? (
        <>
          <p style={{ color: 'var(--color-text-muted, #94A3B8)', margin: '8px 16px 0', fontSize: 13 }}>
            Monaco Editor could not load — using basic editor.
          </p>
          <textarea
            className="editor-textarea"
            data-testid="editor-textarea"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            spellCheck={false}
          />
        </>
      ) : (
        <Suspense fallback={<EditorSkeleton />}>
          <MonacoEditor
            height="400px"
            language={language}
            value={value}
            theme="vs-dark"
            options={MONACO_OPTIONS}
            onChange={(val) => onChange(val ?? '')}
          />
        </Suspense>
      )}
    </div>
  );
}
