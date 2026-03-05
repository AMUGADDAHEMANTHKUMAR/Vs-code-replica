import Editor, { Monaco } from '@monaco-editor/react';
import { useEditorStore } from '@/store/editorStore';
import { useEffect, useRef, useCallback } from 'react';
import { Loader2, AlertCircle, FileCode } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const MonacoEditor = () => {
  const { 
    tabs, activeTabId, updateTabContent, saveTab, theme, 
    selectFile, settings, setCursorPosition 
  } = useEditorStore();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const editorRef = useRef<any>(null);
  const activeTab = tabs.find(tab => tab.id === activeTabId);

  const getMonacoTheme = () => {
    switch (theme) {
      case 'light': return 'vs';
      case 'monokai': return 'monokai';
      case 'dracula': return 'dracula';
      default: return 'vs-dark';
    }
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleEditorMount = useCallback((editor: any, monaco: Monaco) => {
    editorRef.current = editor;

    monaco.editor.defineTheme('monokai', {
      base: 'vs-dark', inherit: true,
      rules: [
        { token: 'comment', foreground: '88846f' },
        { token: 'keyword', foreground: 'f92672' },
        { token: 'string', foreground: 'e6db74' },
        { token: 'number', foreground: 'ae81ff' },
        { token: 'type', foreground: '66d9ef' },
      ],
      colors: {
        'editor.background': '#272822',
        'editor.foreground': '#f8f8f2',
        'editorLineNumber.foreground': '#90908a',
        'editor.selectionBackground': '#49483e',
        'editor.lineHighlightBackground': '#3e3d32',
      },
    });

    monaco.editor.defineTheme('dracula', {
      base: 'vs-dark', inherit: true,
      rules: [
        { token: 'comment', foreground: '6272a4' },
        { token: 'keyword', foreground: 'ff79c6' },
        { token: 'string', foreground: 'f1fa8c' },
        { token: 'number', foreground: 'bd93f9' },
        { token: 'type', foreground: '8be9fd' },
      ],
      colors: {
        'editor.background': '#282a36',
        'editor.foreground': '#f8f8f2',
        'editorLineNumber.foreground': '#6272a4',
        'editor.selectionBackground': '#44475a',
        'editor.lineHighlightBackground': '#44475a',
      },
    });

    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      const tabId = useEditorStore.getState().activeTabId;
      if (tabId) useEditorStore.getState().saveTab(tabId);
    });

    // Track cursor position
    editor.onDidChangeCursorPosition((e: { position: { lineNumber: number; column: number } }) => {
      setCursorPosition(e.position.lineNumber, e.position.column);
    });
  }, [setCursorPosition]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (activeTabId) saveTab(activeTabId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTabId, saveTab]);

  if (!activeTab) {
    return (
      <div className="flex-1 flex items-center justify-center bg-editor-bg">
        <div className="text-center text-muted-foreground max-w-md px-4">
          <FileCode className="w-16 h-16 mx-auto mb-4 opacity-50" />
          <p className="text-lg mb-2">No file open</p>
          <p className="text-sm">Select a file from the explorer to start editing</p>
          <p className="text-xs mt-4 text-muted-foreground/60">
            Tip: Press Ctrl+S to save, Ctrl+F to find
          </p>
        </div>
      </div>
    );
  }

  if (activeTab.isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-editor-bg">
        <div className="text-center text-muted-foreground">
          <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin" />
          <p className="text-sm">Loading {activeTab.name}...</p>
        </div>
      </div>
    );
  }

  if (activeTab.error) {
    return (
      <div className="flex-1 flex items-center justify-center bg-editor-bg">
        <div className="text-center max-w-md px-4">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-destructive" />
          <p className="text-lg text-destructive mb-2">Failed to load file</p>
          <p className="text-sm text-muted-foreground mb-4">{activeTab.error}</p>
          <Button variant="outline" onClick={() => selectFile(activeTab.fileId, activeTab.path)}>
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-editor-bg">
      <Editor
        height="100%"
        language={activeTab.language}
        value={activeTab.content}
        theme={getMonacoTheme()}
        onChange={(value) => updateTabContent(activeTab.id, value || '')}
        onMount={handleEditorMount}
        loading={
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        }
        options={{
          fontSize: settings.fontSize,
          fontFamily: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
          fontLigatures: true,
          lineNumbers: 'on',
          minimap: { enabled: settings.minimap, scale: 1 },
          scrollBeyondLastLine: false,
          wordWrap: settings.wordWrap,
          automaticLayout: true,
          tabSize: settings.tabSize,
          bracketPairColorization: { enabled: true },
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          smoothScrolling: true,
          padding: { top: 16 },
          renderLineHighlight: 'all',
          renderWhitespace: 'selection',
          folding: true,
          foldingStrategy: 'indentation',
          showFoldingControls: 'always',
          suggest: { showMethods: true, showFunctions: true, showConstructors: true, showFields: true, showVariables: true, showClasses: true, showStructs: true, showInterfaces: true, showModules: true, showProperties: true, showEvents: true, showOperators: true, showUnits: true, showValues: true, showConstants: true, showEnums: true, showEnumMembers: true, showKeywords: true, showWords: true, showColors: true, showFiles: true, showReferences: true, showSnippets: true },
          quickSuggestions: { other: true, comments: false, strings: true },
          guides: { bracketPairs: true, indentation: true },
          find: { autoFindInSelection: 'multiline', seedSearchStringFromSelection: 'selection' },
        }}
      />
    </div>
  );
};
