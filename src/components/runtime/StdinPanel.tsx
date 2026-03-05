import { useEditorStore } from '@/store/editorStore';
import { Terminal, Send } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export const StdinPanel = () => {
  const { pythonStdin, setPythonStdin, pythonWaitingForInput, submitPythonInput } = useEditorStore();
  const [interactiveInput, setInteractiveInput] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus the interactive input when waiting
  useEffect(() => {
    if (pythonWaitingForInput && inputRef.current) {
      inputRef.current.focus();
    }
  }, [pythonWaitingForInput]);

  const handleSubmitInput = () => {
    if (!pythonWaitingForInput) return;
    submitPythonInput(interactiveInput);
    setInteractiveInput('');
  };

  return (
    <div className="flex flex-col gap-1 px-3 py-2 border-b border-border bg-editor-titlebar">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Terminal className="w-3.5 h-3.5" />
        <span>Stdin Input (for competitive coding)</span>
      </div>
      <textarea
        value={pythonStdin}
        onChange={(e) => setPythonStdin(e.target.value)}
        placeholder="Pre-fill input here (one value per line)..."
        className="w-full h-16 bg-editor-bg border border-border rounded px-2 py-1.5 font-mono text-sm text-foreground placeholder:text-muted-foreground resize-y focus:outline-none focus:ring-1 focus:ring-ring"
        spellCheck={false}
      />

      {/* Interactive stdin prompt */}
      {pythonWaitingForInput && (
        <div className="flex items-center gap-2 mt-1">
          <span className="text-xs text-yellow-400 animate-pulse">input():</span>
          <input
            ref={inputRef}
            type="text"
            value={interactiveInput}
            onChange={(e) => setInteractiveInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleSubmitInput(); }}
            placeholder="Type input and press Enter..."
            className="flex-1 bg-editor-bg border border-yellow-500/50 rounded px-2 py-1 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-yellow-500"
          />
          <button
            onClick={handleSubmitInput}
            className="p-1 rounded bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400"
            title="Submit Input"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
