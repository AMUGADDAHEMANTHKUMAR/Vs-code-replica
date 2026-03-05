import { useEditorStore, ConsoleOutput } from '@/store/editorStore';
import { 
  X, Trash2, Terminal as TerminalIcon, AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRef, useEffect } from 'react';
import { StdinPanel } from './StdinPanel';

const ConsoleMessage = ({ output }: { output: ConsoleOutput }) => {
  const getIcon = () => {
    switch (output.type) {
      case 'error': return <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />;
      case 'warn': return <AlertCircle className="w-4 h-4 text-yellow-500 flex-shrink-0" />;
      case 'info': return <TerminalIcon className="w-4 h-4 text-blue-400 flex-shrink-0" />;
      default: return null;
    }
  };
  const timestamp = output.timestamp.toLocaleTimeString();

  return (
    <div className={cn(
      "flex items-start gap-2 px-3 py-1 font-mono text-sm hover:bg-secondary/30",
      output.type === 'error' && "bg-destructive/10",
      output.type === 'warn' && "bg-yellow-500/10"
    )}>
      {getIcon()}
      <span className="text-muted-foreground text-xs">[{timestamp}]</span>
      <pre className={cn(
        "flex-1 whitespace-pre-wrap break-words",
        output.type === 'error' && "text-destructive",
        output.type === 'warn' && "text-yellow-500",
        output.type === 'info' && "text-blue-400"
      )}>
        {output.message}
      </pre>
    </div>
  );
};

export const OutputPanel = () => {
  const { 
    consoleOutput, clearConsole, toggleTerminal,
    activeBottomTab, setActiveBottomTab,
    activeTabId, tabs
  } = useEditorStore();

  const activeTab = tabs.find(t => t.id === activeTabId);
  const isPythonFile = activeTab?.language === 'python';

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [consoleOutput]);

  const errors = consoleOutput.filter(o => o.type === 'error');

  return (
    <div className="h-full flex flex-col bg-editor-bg border-t border-border">
      <div className="flex items-center justify-between px-2 py-1 bg-editor-titlebar border-b border-border">
        <div className="flex items-center gap-1">
          <button
            className={cn(
              "px-3 py-1 text-sm rounded-t transition-colors",
              activeBottomTab === 'output' ? "bg-editor-bg text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setActiveBottomTab('output')}
          >
            <span className="flex items-center gap-1">
              <TerminalIcon className="w-4 h-4" /> Output
            </span>
          </button>
          <button
            className={cn(
              "px-3 py-1 text-sm rounded-t transition-colors",
              activeBottomTab === 'errors' ? "bg-editor-bg text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setActiveBottomTab('errors')}
          >
            <span className="flex items-center gap-1">
              <AlertCircle className="w-4 h-4" /> Errors
              {errors.length > 0 && (
                <span className="px-1.5 py-0.5 bg-destructive text-destructive-foreground text-xs rounded-full">
                  {errors.length}
                </span>
              )}
            </span>
          </button>
          <button
            className={cn(
              "px-3 py-1 text-sm rounded-t transition-colors",
              activeBottomTab === 'terminal' ? "bg-editor-bg text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
            onClick={() => setActiveBottomTab('terminal')}
          >
            <span className="flex items-center gap-1">
              <TerminalIcon className="w-4 h-4" /> Terminal
            </span>
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-1 hover:bg-secondary rounded" onClick={clearConsole} title="Clear Console">
            <Trash2 className="w-4 h-4" />
          </button>
          <button className="p-1 hover:bg-secondary rounded" onClick={toggleTerminal} title="Close Panel">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {isPythonFile && activeBottomTab === 'output' && <StdinPanel />}
      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin">
        {activeBottomTab === 'output' ? (
          consoleOutput.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              <p>No output. Run your code to see results here.</p>
            </div>
          ) : (
            consoleOutput.map(output => <ConsoleMessage key={output.id} output={output} />)
          )
        ) : activeBottomTab === 'errors' ? (
          errors.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              <p>No errors. Your code is running clean!</p>
            </div>
          ) : (
            errors.map(output => <ConsoleMessage key={output.id} output={output} />)
          )
        ) : null}
      </div>
    </div>
  );
};
