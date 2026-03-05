import { Bot, Sparkles } from 'lucide-react';

export const AiPanel = () => {
  return (
    <div className="h-full flex flex-col bg-editor-bg border-l border-border">
      <div className="flex items-center gap-2 px-3 py-2 bg-editor-titlebar border-b border-border">
        <Bot className="w-4 h-4 text-primary" />
        <span className="text-sm font-medium">AI Assistant</span>
      </div>
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
          <Sparkles className="w-8 h-8 text-primary" />
        </div>
        <h3 className="text-sm font-semibold mb-2">AI Assistant</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          This panel is reserved for AI-powered code assistance. 
          Features like code suggestions, refactoring, and chat will be available here.
        </p>
      </div>
    </div>
  );
};
