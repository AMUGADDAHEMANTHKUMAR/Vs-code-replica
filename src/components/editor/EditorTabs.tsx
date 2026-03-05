import { X, Circle } from 'lucide-react';
import { useEditorStore } from '@/store/editorStore';
import { cn } from '@/lib/utils';

export const EditorTabs = () => {
  const { tabs, activeTabId, setActiveTab, closeTab, saveTab } = useEditorStore();
  
  const handleClose = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    closeTab(tabId);
  };
  
  const handleMiddleClick = (e: React.MouseEvent, tabId: string) => {
    if (e.button === 1) {
      closeTab(tabId);
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent, tabId: string) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      saveTab(tabId);
    }
  };
  
  if (tabs.length === 0) {
    return (
      <div className="h-9 bg-editor-titlebar border-b border-border" />
    );
  }
  
  return (
    <div className="flex bg-editor-titlebar border-b border-border overflow-x-auto scrollbar-thin">
      {tabs.map(tab => (
        <div
          key={tab.id}
          className={cn(
            'editor-tab min-w-[120px] max-w-[200px]',
            activeTabId === tab.id && 'active'
          )}
          onClick={() => setActiveTab(tab.id)}
          onMouseDown={(e) => handleMiddleClick(e, tab.id)}
          onKeyDown={(e) => handleKeyDown(e, tab.id)}
          tabIndex={0}
        >
          <span className="truncate flex-1 text-sm">{tab.name}</span>
          <button
            className="p-0.5 rounded hover:bg-muted transition-colors flex-shrink-0"
            onClick={(e) => handleClose(e, tab.id)}
          >
            {tab.isDirty ? (
              <Circle className="w-3 h-3 fill-current" />
            ) : (
              <X className="w-3 h-3" />
            )}
          </button>
        </div>
      ))}
    </div>
  );
};
