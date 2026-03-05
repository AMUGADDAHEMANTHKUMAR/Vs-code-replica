// import { create } from 'zustand';
// import * as fs from '@/lib/fileSystem';
// import { runJavaScript } from '@/lib/codeRunner';
// import { runProject as runWcProject, stopProject as stopWcProject, subscribeRunner } from '@/runtime/projectRunner';
// import { runPython as execPython, initPython, onPyodideStatus, onStdinRequest, provideStdinLine, type PyodideStatus } from '@/runtime/python';

// export interface FileNode {
//   id: string; name: string; path: string; type: 'file' | 'folder';
//   language?: string; children?: FileNode[];
// }
// export interface EditorTab {
//   id: string; fileId: string; path: string; name: string; language: string;
//   content: string; isDirty: boolean; isLoading: boolean; error: string | null;
// }
// export type Theme = 'dark' | 'light' | 'monokai' | 'dracula';
// export interface DrawingTool {
//   type: 'pencil' | 'highlighter' | 'line' | 'arrow' | 'rectangle' | 'circle' | 'text' | 'eraser';
//   color: string; size: number; opacity: number;
// }
// export interface ConsoleOutput {
//   id: string; type: 'log' | 'error' | 'warn' | 'info'; message: string; timestamp: Date;
// }
// export interface EditorSettings {
//   fontSize: number; tabSize: number; wordWrap: 'on' | 'off';
//   minimap: boolean; autoSave: boolean; autoSaveDelay: number;
// }

// interface EditorState {
//   files: FileNode[]; filesLoading: boolean; filesError: string | null;
//   selectedFileId: string | null; expandedFolders: Set<string>;
//   tabs: EditorTab[]; activeTabId: string | null; theme: Theme;
//   isDrawingMode: boolean; drawingTool: DrawingTool;
//   isSidebarOpen: boolean; isTerminalOpen: boolean; isPreviewOpen: boolean; isSettingsOpen: boolean;
//   activeBottomTab: 'output' | 'errors' | 'terminal'; consoleOutput: ConsoleOutput[];
//   isRunning: boolean; serverUrl: string | null;
//   runnerStatus: 'idle' | 'booting' | 'installing' | 'starting' | 'running' | 'error';
//   runnerError: string | null; statusMessage: string | null; statusType: 'info' | 'success' | 'error' | null;
//   cursorPosition: { line: number; column: number }; settings: EditorSettings;
//   pythonStatus: PyodideStatus; pythonStdin: string; pythonPlotUrl: string | null;
//   pythonWaitingForInput: boolean; initialized: boolean;
//   initialize: () => Promise<void>; fetchFiles: () => Promise<void>;
//   toggleFolder: (folderId: string) => void; selectFile: (fileId: string, path: string) => Promise<void>;
//   createFile: (parentPath: string, name: string, type: 'file' | 'folder') => Promise<void>;
//   deleteFile: (fileId: string, path: string) => Promise<void>;
//   renameFile: (fileId: string, path: string, newName: string) => Promise<void>;
//   closeTab: (tabId: string) => void; setActiveTab: (tabId: string) => void;
//   updateTabContent: (tabId: string, content: string) => void; saveTab: (tabId: string) => Promise<void>;
//   saveAllTabs: () => Promise<void>; runCurrentFile: () => Promise<void>;
//   runProject: () => Promise<void>; stopProject: () => Promise<void>;
//   setServerUrl: (url: string | null) => void; setRunnerStatus: (status: EditorState['runnerStatus']) => void;
//   setRunnerError: (error: string | null) => void; clearConsole: () => void;
//   addConsoleOutput: (type: ConsoleOutput['type'], message: string) => void;
//   setTheme: (theme: Theme) => void; toggleDrawingMode: () => void;
//   setDrawingTool: (tool: Partial<DrawingTool>) => void; toggleSidebar: () => void;
//   toggleTerminal: () => void; togglePreview: () => void; toggleSettings: () => void;
//   setActiveBottomTab: (tab: 'output' | 'errors' | 'terminal') => void;
//   setStatus: (message: string | null, type?: 'info' | 'success' | 'error') => void;
//   setCursorPosition: (line: number, column: number) => void;
//   updateSettings: (settings: Partial<EditorSettings>) => void;
//   persistOpenTabs: () => void; setPythonStdin: (stdin: string) => void;
//   setPythonPlotUrl: (url: string | null) => void; submitPythonInput: (line: string) => void;
//   runPythonFile: () => Promise<void>;
// }

// const generateId = () => Math.random().toString(36).substr(2, 9);

// const getLanguageFromFileName = (name: string): string => {
//   const ext = name.split('.').pop()?.toLowerCase() || '';
//   const langMap: Record<string, string> = {
//     'js': 'javascript', 'jsx': 'javascript', 'ts': 'typescript', 'tsx': 'typescript',
//     'py': 'python', 'java': 'java', 'cpp': 'cpp', 'c': 'c',
//     'html': 'html', 'css': 'css', 'scss': 'scss', 'json': 'json', 'md': 'markdown',
//     'sql': 'sql', 'php': 'php', 'rb': 'ruby', 'go': 'go', 'rs': 'rust',
//     'xml': 'xml', 'yaml': 'yaml', 'yml': 'yaml', 'sh': 'shell', 'bash': 'shell',
//   };
//   return langMap[ext] || 'plaintext';
// };

// let autoSaveTimers: Record<string, ReturnType<typeof setTimeout>> = {};

// export const useEditorStore = create<EditorState>((set, get) => ({
//   files: [], filesLoading: false, filesError: null, selectedFileId: null,
//   expandedFolders: new Set<string>(), tabs: [], activeTabId: null, theme: 'dark',
//   isDrawingMode: false, drawingTool: { type: 'pencil', color: '#0078d4', size: 3, opacity: 100 },
//   isSidebarOpen: true, isTerminalOpen: false, isPreviewOpen: false, isSettingsOpen: false,
//   activeBottomTab: 'output', consoleOutput: [], isRunning: false, serverUrl: null,
//   runnerStatus: 'idle', runnerError: null, statusMessage: null, statusType: null,
//   cursorPosition: { line: 1, column: 1 },
//   settings: { fontSize: 14, tabSize: 2, wordWrap: 'off', minimap: true, autoSave: true, autoSaveDelay: 1000 },
//   pythonStatus: 'idle', pythonStdin: '', pythonPlotUrl: null, pythonWaitingForInput: false,
//   initialized: false,

//   initialize: async () => {
//     if (get().initialized) return;
//     try {
//       await fs.initFileSystem();
//       const theme = await fs.loadSettings<Theme>('theme', 'dark');
//       const settings = await fs.loadSettings<EditorSettings>('editorSettings', get().settings);
//       set({ theme, settings, initialized: true });
//       await get().fetchFiles();
//       const savedTabs = await fs.loadOpenTabs();
//       if (savedTabs?.length > 0) {
//         for (const tab of savedTabs) await get().selectFile(tab.path, tab.path);
//         const activeTab = savedTabs.find(t => t.active);
//         if (activeTab) {
//           const found = get().tabs.find(t => t.path === activeTab.path);
//           if (found) set({ activeTabId: found.id });
//         }
//       }
//     } catch (error) { console.error('Failed to initialize:', error); set({ initialized: true }); }
//   },

//   fetchFiles: async () => {
//     set({ filesLoading: true, filesError: null });
//     try {
//       const tree = await fs.getFileTree();
//       const mapNode = (node: fs.FileTreeNode): FileNode => ({
//         id: node.id, name: node.name, path: node.path, type: node.type,
//         language: node.language, children: node.children?.map(mapNode),
//       });
//       set({ files: tree.map(mapNode), filesLoading: false });
//     } catch (error) {
//       set({ filesError: error instanceof Error ? error.message : 'Failed to load files', filesLoading: false });
//     }
//   },

//   toggleFolder: (folderId) => {
//     const expanded = new Set(get().expandedFolders);
//     if (expanded.has(folderId)) expanded.delete(folderId); else expanded.add(folderId);
//     set({ expandedFolders: expanded });
//   },

//   selectFile: async (fileId, path) => {
//     const { tabs } = get();
//     const existingTab = tabs.find(tab => tab.path === path);
//     if (existingTab) { set({ activeTabId: existingTab.id, selectedFileId: fileId }); return; }
//     const newTab: EditorTab = {
//       id: generateId(), fileId, path, name: path.split('/').pop() || 'untitled',
//       language: getLanguageFromFileName(path), content: '', isDirty: false, isLoading: true, error: null,
//     };
//     set({ tabs: [...tabs, newTab], activeTabId: newTab.id, selectedFileId: fileId });
//     try {
//       const file = await fs.readFile(path);
//       set({ tabs: get().tabs.map(tab => tab.id === newTab.id ? { ...tab, content: file?.content ?? '', language: file?.language ?? tab.language, isLoading: false } : tab) });
//     } catch (error) {
//       set({ tabs: get().tabs.map(tab => tab.id === newTab.id ? { ...tab, isLoading: false, error: error instanceof Error ? error.message : 'Failed to load file' } : tab) });
//     }
//     get().persistOpenTabs();
//   },

//   createFile: async (parentPath, name, type) => {
//     try {
//       get().setStatus(`Creating ${type}...`, 'info');
//       await fs.createFile(parentPath, name, type);
//       await get().fetchFiles();
//       get().setStatus(`${type === 'folder' ? 'Folder' : 'File'} created`, 'success');
//     } catch (error) { get().setStatus(error instanceof Error ? error.message : 'Failed to create', 'error'); }
//   },

//   deleteFile: async (fileId, path) => {
//     try {
//       get().setStatus('Deleting...', 'info');
//       await fs.deleteFile(path);
//       const tabs = get().tabs.filter(tab => tab.path !== path && !tab.path.startsWith(path + '/'));
//       set({ tabs });
//       if (get().activeTabId && !tabs.find(t => t.id === get().activeTabId)) set({ activeTabId: tabs[0]?.id || null });
//       await get().fetchFiles();
//       get().setStatus('Deleted', 'success');
//       get().persistOpenTabs();
//     } catch (error) { get().setStatus(error instanceof Error ? error.message : 'Failed to delete', 'error'); }
//   },

//   renameFile: async (fileId, path, newName) => {
//     try {
//       get().setStatus('Renaming...', 'info');
//       await fs.renameFile(path, newName);
//       const parts = path.split('/');
//       parts[parts.length - 1] = newName;
//       const newPath = parts.join('/');
//       set({
//         tabs: get().tabs.map(tab => {
//           if (tab.path === path) return { ...tab, name: newName, path: newPath, language: getLanguageFromFileName(newName) };
//           if (tab.path.startsWith(path + '/')) return { ...tab, path: tab.path.replace(path, newPath) };
//           return tab;
//         }),
//       });
//       await get().fetchFiles();
//       get().setStatus('Renamed', 'success');
//       get().persistOpenTabs();
//     } catch (error) { get().setStatus(error instanceof Error ? error.message : 'Failed to rename', 'error'); }
//   },

//   closeTab: (tabId) => {
//     const tabs = get().tabs.filter(tab => tab.id !== tabId);
//     set({ tabs });
//     if (get().activeTabId === tabId) set({ activeTabId: tabs[tabs.length - 1]?.id || null });
//     get().persistOpenTabs();
//   },

//   setActiveTab: (tabId) => {
//     const tab = get().tabs.find(t => t.id === tabId);
//     set({ activeTabId: tabId, selectedFileId: tab?.fileId || null });
//     get().persistOpenTabs();
//   },

//   updateTabContent: (tabId, content) => {
//     set({ tabs: get().tabs.map(tab => tab.id === tabId ? { ...tab, content, isDirty: true } : tab) });
//     const { settings } = get();
//     if (settings.autoSave) {
//       if (autoSaveTimers[tabId]) clearTimeout(autoSaveTimers[tabId]);
//       autoSaveTimers[tabId] = setTimeout(() => { get().saveTab(tabId); delete autoSaveTimers[tabId]; }, settings.autoSaveDelay);
//     }
//   },

//   saveTab: async (tabId) => {
//     const tab = get().tabs.find(t => t.id === tabId);
//     if (!tab) return;
//     try {
//       await fs.writeFile(tab.path, tab.content);
//       set({ tabs: get().tabs.map(t => t.id === tabId ? { ...t, isDirty: false } : t) });
//       get().setStatus('Saved', 'success');
//     } catch (error) { get().setStatus(error instanceof Error ? error.message : 'Failed to save', 'error'); }
//   },

//   saveAllTabs: async () => {
//     for (const tab of get().tabs.filter(t => t.isDirty)) await get().saveTab(tab.id);
//   },

//   runCurrentFile: async () => {
//     const { activeTabId, tabs } = get();
//     const activeTab = tabs.find(t => t.id === activeTabId);
//     if (!activeTab) { get().setStatus('No file open to run', 'error'); return; }
//     set({ isRunning: true, isTerminalOpen: true, activeBottomTab: 'output' });
//     get().addConsoleOutput('info', `▶ Running ${activeTab.name}...`);
//     if (activeTab.isDirty) await get().saveTab(activeTab.id);
//     const lang = activeTab.language;
//     if (lang === 'javascript' || lang === 'typescript') {
//       const result = runJavaScript(activeTab.content);
//       for (const entry of result.output) get().addConsoleOutput(entry.type === 'clear' ? 'info' : entry.type, entry.args.join(' '));
//       if (result.error) { get().addConsoleOutput('error', result.error); get().setStatus('Run failed', 'error'); }
//       else { get().addConsoleOutput('info', `✓ Completed in ${result.executionTime}ms`); get().setStatus('Run completed', 'success'); }
//     } else if (lang === 'html') {
//       set({ isPreviewOpen: true });
//       get().addConsoleOutput('info', '✓ Opened in Live Preview');
//       get().setStatus('Preview opened', 'success');
//     } else {
//       get().addConsoleOutput('warn', `No browser runtime available for ${lang} files`);
//       get().setStatus('Language not supported', 'error');
//     }
//     set({ isRunning: false });
//   },

//   runProject: async () => {
//     await get().saveAllTabs();
//     set({ isTerminalOpen: true, activeBottomTab: 'output', isPreviewOpen: true });
//     get().clearConsole();
//     subscribeRunner((state) => {
//       set({
//         runnerStatus: state.status, serverUrl: state.serverUrl, runnerError: state.error,
//         isRunning: state.status !== 'idle' && state.status !== 'error' && state.status !== 'running',
//       });
//     });
//     await runWcProject((data) => { get().addConsoleOutput('log', data); });
//   },

//   stopProject: async () => {
//     await stopWcProject();
//     set({ isRunning: false, serverUrl: null, runnerStatus: 'idle', runnerError: null });
//   },

//   setServerUrl: (url) => set({ serverUrl: url }),
//   setRunnerStatus: (status) => set({ runnerStatus: status }),
//   setRunnerError: (error) => set({ runnerError: error }),
//   clearConsole: () => set({ consoleOutput: [] }),
//   addConsoleOutput: (type, message) => {
//     set({ consoleOutput: [...get().consoleOutput, { id: generateId(), type, message, timestamp: new Date() }] });
//   },
//   setTheme: (theme) => { set({ theme }); fs.saveSettings('theme', theme); },
//   toggleDrawingMode: () => set({ isDrawingMode: !get().isDrawingMode }),
//   setDrawingTool: (tool) => set({ drawingTool: { ...get().drawingTool, ...tool } }),
//   toggleSidebar: () => set({ isSidebarOpen: !get().isSidebarOpen }),
//   toggleTerminal: () => set({ isTerminalOpen: !get().isTerminalOpen }),
//   togglePreview: () => set({ isPreviewOpen: !get().isPreviewOpen }),
//   toggleSettings: () => set({ isSettingsOpen: !get().isSettingsOpen }),
//   setActiveBottomTab: (tab) => set({ activeBottomTab: tab }),
//   setStatus: (message, type = 'info') => {
//     set({ statusMessage: message, statusType: type });
//     if (message) setTimeout(() => set({ statusMessage: null, statusType: null }), 3000);
//   },
//   setCursorPosition: (line, column) => set({ cursorPosition: { line, column } }),
//   updateSettings: (newSettings) => {
//     const settings = { ...get().settings, ...newSettings };
//     set({ settings });
//     fs.saveSettings('editorSettings', settings);
//   },
//   persistOpenTabs: () => {
//     const { tabs, activeTabId } = get();
//     fs.saveOpenTabs(tabs.map(t => ({ path: t.path, active: t.id === activeTabId })));
//   },
//   setPythonStdin: (stdin) => set({ pythonStdin: stdin }),
//   setPythonPlotUrl: (url) => set({ pythonPlotUrl: url }),
//   submitPythonInput: (line) => {
//     provideStdinLine(line);
//     set({ pythonWaitingForInput: false });
//     get().addConsoleOutput('info', `stdin: ${line}`);
//   },

//   // ✅ Handles Python, SQL, C, C++ all via Pyodide
//   runPythonFile: async () => {
//     const { activeTabId, tabs, pythonStdin } = get();
//     const activeTab = tabs.find(t => t.id === activeTabId);
//     if (!activeTab) return;
//     if (activeTab.isDirty) await get().saveTab(activeTab.id);

//     const lang = activeTab.language;
//     const langLabel =
//       lang === 'c'   ? 'C'   :
//       lang === 'cpp' ? 'C++' :
//       lang === 'sql' ? 'SQL' : 'Python';

//     set({ isRunning: true, isTerminalOpen: true, activeBottomTab: 'output', pythonPlotUrl: null, pythonWaitingForInput: false });
//     get().addConsoleOutput('info', `▶ Running ${activeTab.name} (${langLabel})...`);

//     onPyodideStatus((status, msg) => {
//       set({ pythonStatus: status });
//       if (msg) get().addConsoleOutput('info', `🐍 ${msg}`);
//     });
//     onStdinRequest(() => {
//       set({ pythonWaitingForInput: true });
//       get().addConsoleOutput('info', '⏳ Waiting for input...');
//     });

//     let codeToRun = activeTab.content;

//     if (lang === 'sql') {
//       // Pass SQL as base64 to avoid quote escaping, use executescript for DDL+DML
//       const b64 = btoa(unescape(encodeURIComponent(activeTab.content)));
//       codeToRun = `import sqlite3, base64, re
// sql_text = base64.b64decode('${b64}').decode('utf-8')
// sql_clean = " ".join([l for l in sql_text.splitlines() if not l.strip().startswith('--')])
// conn = sqlite3.connect(':memory:')
// try:
//     conn.executescript(sql_clean)
//     conn.commit()
// except Exception as e:
//     print("Setup error:", e)
// cur = conn.cursor()
// select_stmts = [s.strip() for s in sql_clean.split(';') if re.match(r'(?i)^SELECT', s.strip())]
// for stmt in select_stmts:
//     try:
//         cur.execute(stmt)
//         rows = cur.fetchall()
//         if rows:
//             desc = cur.description
//             headers = [d[0] for d in desc]
//             widths = [max(len(h), max((len(str(r[i])) for r in rows), default=0)) for i, h in enumerate(headers)]
//             print(" | ".join(h.ljust(widths[i]) for i, h in enumerate(headers)))
//             print("-+-".join("-" * w for w in widths))
//             for row in rows:
//                 print(" | ".join(str(c).ljust(widths[i]) for i, c in enumerate(row)))
//             print("  " + str(len(rows)) + " row(s)")
//             print("")
//         else:
//             print("(no rows)")
//     except Exception as e:
//         print("Error:", e)
// conn.close()
// print("Done.")`;
//     }

//     else if (lang === 'c' || lang === 'cpp') {
//       // ✅ C/C++ runs via JSCPP — a browser-based C++ interpreter (no subprocess needed)
//       // We run it outside Pyodide by dispatching to a custom window handler
//       set({ isRunning: false, pythonWaitingForInput: false, pythonStatus: 'idle' });
//       get().addConsoleOutput('info', `⚙️ Running ${activeTab.name} via JSCPP interpreter...`);
//       try {
//         const output = await (window as any).__runCpp(activeTab.content);
//         if (output.error) {
//           get().addConsoleOutput('error', output.error);
//           get().setStatus(`${langLabel} run failed`, 'error');
//         } else {
//           get().addConsoleOutput('log', output.stdout || '(no output)');
//           get().addConsoleOutput('info', '✓ Completed');
//           get().setStatus(`${langLabel} run complete`, 'success');
//         }
//       } catch (e: any) {
//         get().addConsoleOutput('error', e?.message || String(e));
//       }
//       return;
//     }

//     const result = await execPython(codeToRun, pythonStdin, 60000);
//     if (result.stdout) get().addConsoleOutput('log', result.stdout);
//     if (result.stderr) get().addConsoleOutput('warn', result.stderr);
//     if (result.error) {
//       get().addConsoleOutput('error', result.error);
//       get().setStatus(`${langLabel} run failed`, 'error');
//     } else {
//       get().addConsoleOutput('info', `✓ Completed in ${result.executionTime}ms`);
//       get().setStatus(`${langLabel} run complete`, 'success');
//     }
//     if (result.plotDataUrl) set({ pythonPlotUrl: result.plotDataUrl, isPreviewOpen: true });
//     set({ isRunning: false, pythonWaitingForInput: false, pythonStatus: 'idle' });
//   },
// }));

import { create } from 'zustand';
import * as fs from '@/lib/fileSystem';
import { runJavaScript } from '@/lib/codeRunner';
import { runProject as runWcProject, stopProject as stopWcProject, subscribeRunner } from '@/runtime/projectRunner';
import { runPython as execPython, initPython, onPyodideStatus, onStdinRequest, provideStdinLine, type PyodideStatus } from '@/runtime/python';

export interface FileNode {
  id: string; name: string; path: string; type: 'file' | 'folder';
  language?: string; children?: FileNode[];
}
export interface EditorTab {
  id: string; fileId: string; path: string; name: string; language: string;
  content: string; isDirty: boolean; isLoading: boolean; error: string | null;
}
export type Theme = 'dark' | 'light' | 'monokai' | 'dracula';
export interface DrawingTool {
  type: 'pencil' | 'highlighter' | 'line' | 'arrow' | 'rectangle' | 'circle' | 'text' | 'eraser';
  color: string; size: number; opacity: number;
}
export interface ConsoleOutput {
  id: string; type: 'log' | 'error' | 'warn' | 'info'; message: string; timestamp: Date;
}
export interface EditorSettings {
  fontSize: number; tabSize: number; wordWrap: 'on' | 'off';
  minimap: boolean; autoSave: boolean; autoSaveDelay: number;
}

interface EditorState {
  files: FileNode[]; filesLoading: boolean; filesError: string | null;
  selectedFileId: string | null; expandedFolders: Set<string>;
  tabs: EditorTab[]; activeTabId: string | null; theme: Theme;
  isDrawingMode: boolean; drawingTool: DrawingTool;
  isSidebarOpen: boolean; isTerminalOpen: boolean; isPreviewOpen: boolean; isSettingsOpen: boolean;
  activeBottomTab: 'output' | 'errors' | 'terminal'; consoleOutput: ConsoleOutput[];
  isRunning: boolean; serverUrl: string | null;
  runnerStatus: 'idle' | 'booting' | 'installing' | 'starting' | 'running' | 'error';
  runnerError: string | null; statusMessage: string | null; statusType: 'info' | 'success' | 'error' | null;
  cursorPosition: { line: number; column: number }; settings: EditorSettings;
  pythonStatus: PyodideStatus; pythonStdin: string; pythonPlotUrl: string | null;
  pythonWaitingForInput: boolean; initialized: boolean;
  initialize: () => Promise<void>; fetchFiles: () => Promise<void>;
  toggleFolder: (folderId: string) => void; selectFile: (fileId: string, path: string) => Promise<void>;
  createFile: (parentPath: string, name: string, type: 'file' | 'folder') => Promise<void>;
  deleteFile: (fileId: string, path: string) => Promise<void>;
  renameFile: (fileId: string, path: string, newName: string) => Promise<void>;
  closeTab: (tabId: string) => void; setActiveTab: (tabId: string) => void;
  updateTabContent: (tabId: string, content: string) => void; saveTab: (tabId: string) => Promise<void>;
  saveAllTabs: () => Promise<void>; runCurrentFile: () => Promise<void>;
  runProject: () => Promise<void>; stopProject: () => Promise<void>;
  setServerUrl: (url: string | null) => void; setRunnerStatus: (status: EditorState['runnerStatus']) => void;
  setRunnerError: (error: string | null) => void; clearConsole: () => void;
  addConsoleOutput: (type: ConsoleOutput['type'], message: string) => void;
  setTheme: (theme: Theme) => void; toggleDrawingMode: () => void;
  setDrawingTool: (tool: Partial<DrawingTool>) => void; toggleSidebar: () => void;
  toggleTerminal: () => void; togglePreview: () => void; toggleSettings: () => void;
  setActiveBottomTab: (tab: 'output' | 'errors' | 'terminal') => void;
  setStatus: (message: string | null, type?: 'info' | 'success' | 'error') => void;
  setCursorPosition: (line: number, column: number) => void;
  updateSettings: (settings: Partial<EditorSettings>) => void;
  persistOpenTabs: () => void; setPythonStdin: (stdin: string) => void;
  setPythonPlotUrl: (url: string | null) => void; submitPythonInput: (line: string) => void;
  runPythonFile: () => Promise<void>;
}

const generateId = () => Math.random().toString(36).substr(2, 9);

const getLanguageFromFileName = (name: string): string => {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  const langMap: Record<string, string> = {
    'js': 'javascript', 'jsx': 'javascript', 'ts': 'typescript', 'tsx': 'typescript',
    'py': 'python', 'java': 'java', 'cpp': 'cpp', 'c': 'c',
    'html': 'html', 'css': 'css', 'scss': 'scss', 'json': 'json', 'md': 'markdown',
    'sql': 'sql', 'php': 'php', 'rb': 'ruby', 'go': 'go', 'rs': 'rust',
    'xml': 'xml', 'yaml': 'yaml', 'yml': 'yaml', 'sh': 'shell', 'bash': 'shell',
  };
  return langMap[ext] || 'plaintext';
};

let autoSaveTimers: Record<string, ReturnType<typeof setTimeout>> = {};

export const useEditorStore = create<EditorState>((set, get) => ({
  files: [], filesLoading: false, filesError: null, selectedFileId: null,
  expandedFolders: new Set<string>(), tabs: [], activeTabId: null, theme: 'dark',
  isDrawingMode: false, drawingTool: { type: 'pencil', color: '#0078d4', size: 3, opacity: 100 },
  isSidebarOpen: true, isTerminalOpen: false, isPreviewOpen: false, isSettingsOpen: false,
  activeBottomTab: 'output', consoleOutput: [], isRunning: false, serverUrl: null,
  runnerStatus: 'idle', runnerError: null, statusMessage: null, statusType: null,
  cursorPosition: { line: 1, column: 1 },
  settings: { fontSize: 14, tabSize: 2, wordWrap: 'off', minimap: true, autoSave: true, autoSaveDelay: 1000 },
  pythonStatus: 'idle', pythonStdin: '', pythonPlotUrl: null, pythonWaitingForInput: false,
  initialized: false,

  initialize: async () => {
    if (get().initialized) return;
    try {
      await fs.initFileSystem();
      const theme = await fs.loadSettings<Theme>('theme', 'dark');
      const settings = await fs.loadSettings<EditorSettings>('editorSettings', get().settings);
      set({ theme, settings, initialized: true });
      await get().fetchFiles();
      const savedTabs = await fs.loadOpenTabs();
      if (savedTabs?.length > 0) {
        for (const tab of savedTabs) await get().selectFile(tab.path, tab.path);
        const activeTab = savedTabs.find(t => t.active);
        if (activeTab) {
          const found = get().tabs.find(t => t.path === activeTab.path);
          if (found) set({ activeTabId: found.id });
        }
      }
    } catch (error) { console.error('Failed to initialize:', error); set({ initialized: true }); }
  },

  fetchFiles: async () => {
    set({ filesLoading: true, filesError: null });
    try {
      const tree = await fs.getFileTree();
      const mapNode = (node: fs.FileTreeNode): FileNode => ({
        id: node.id, name: node.name, path: node.path, type: node.type,
        language: node.language, children: node.children?.map(mapNode),
      });
      set({ files: tree.map(mapNode), filesLoading: false });
    } catch (error) {
      set({ filesError: error instanceof Error ? error.message : 'Failed to load files', filesLoading: false });
    }
  },

  toggleFolder: (folderId) => {
    const expanded = new Set(get().expandedFolders);
    if (expanded.has(folderId)) expanded.delete(folderId); else expanded.add(folderId);
    set({ expandedFolders: expanded });
  },

  selectFile: async (fileId, path) => {
    const { tabs } = get();
    const existingTab = tabs.find(tab => tab.path === path);
    if (existingTab) { set({ activeTabId: existingTab.id, selectedFileId: fileId }); return; }
    const newTab: EditorTab = {
      id: generateId(), fileId, path, name: path.split('/').pop() || 'untitled',
      language: getLanguageFromFileName(path), content: '', isDirty: false, isLoading: true, error: null,
    };
    set({ tabs: [...tabs, newTab], activeTabId: newTab.id, selectedFileId: fileId });
    try {
      const file = await fs.readFile(path);
      set({ tabs: get().tabs.map(tab => tab.id === newTab.id ? { ...tab, content: file?.content ?? '', language: file?.language ?? tab.language, isLoading: false } : tab) });
    } catch (error) {
      set({ tabs: get().tabs.map(tab => tab.id === newTab.id ? { ...tab, isLoading: false, error: error instanceof Error ? error.message : 'Failed to load file' } : tab) });
    }
    // Auto-manage preview panel based on file type
    const lang2 = getLanguageFromFileName(path);
    const previewLangs2 = ['html','css','markdown','json','xml','yaml','javascript','typescript'];
    if (previewLangs2.includes(lang2)) {
      set({ isPreviewOpen: true });
    } else if (lang2 !== 'python') {
      set({ isPreviewOpen: false });
    }
    get().persistOpenTabs();
  },

  createFile: async (parentPath, name, type) => {
    try {
      get().setStatus(`Creating ${type}...`, 'info');
      await fs.createFile(parentPath, name, type);
      await get().fetchFiles();
      get().setStatus(`${type === 'folder' ? 'Folder' : 'File'} created`, 'success');
    } catch (error) { get().setStatus(error instanceof Error ? error.message : 'Failed to create', 'error'); }
  },

  deleteFile: async (fileId, path) => {
    try {
      get().setStatus('Deleting...', 'info');
      await fs.deleteFile(path);
      const tabs = get().tabs.filter(tab => tab.path !== path && !tab.path.startsWith(path + '/'));
      set({ tabs });
      if (get().activeTabId && !tabs.find(t => t.id === get().activeTabId)) set({ activeTabId: tabs[0]?.id || null });
      await get().fetchFiles();
      get().setStatus('Deleted', 'success');
      get().persistOpenTabs();
    } catch (error) { get().setStatus(error instanceof Error ? error.message : 'Failed to delete', 'error'); }
  },

  renameFile: async (fileId, path, newName) => {
    try {
      get().setStatus('Renaming...', 'info');
      await fs.renameFile(path, newName);
      const parts = path.split('/');
      parts[parts.length - 1] = newName;
      const newPath = parts.join('/');
      set({
        tabs: get().tabs.map(tab => {
          if (tab.path === path) return { ...tab, name: newName, path: newPath, language: getLanguageFromFileName(newName) };
          if (tab.path.startsWith(path + '/')) return { ...tab, path: tab.path.replace(path, newPath) };
          return tab;
        }),
      });
      await get().fetchFiles();
      get().setStatus('Renamed', 'success');
      get().persistOpenTabs();
    } catch (error) { get().setStatus(error instanceof Error ? error.message : 'Failed to rename', 'error'); }
  },

  closeTab: (tabId) => {
    const tabs = get().tabs.filter(tab => tab.id !== tabId);
    set({ tabs });
    if (get().activeTabId === tabId) set({ activeTabId: tabs[tabs.length - 1]?.id || null });
    get().persistOpenTabs();
  },

  setActiveTab: (tabId) => {
    const tab = get().tabs.find(t => t.id === tabId);
    set({ activeTabId: tabId, selectedFileId: tab?.fileId || null });
    // Auto-manage preview panel based on file type
    const previewLangs = ['html','css','markdown','json','xml','yaml','javascript','typescript'];
    if (tab) {
      if (previewLangs.includes(tab.language)) {
        set({ isPreviewOpen: true });   // auto-open for previewable files
      } else if (tab.language !== 'python') {
        // For non-python, non-previewable files (sql, c, cpp): close preview
        // but leave it open if python plot might be showing
        set({ isPreviewOpen: false });
      }
    }
    get().persistOpenTabs();
  },

  updateTabContent: (tabId, content) => {
    set({ tabs: get().tabs.map(tab => tab.id === tabId ? { ...tab, content, isDirty: true } : tab) });
    const { settings } = get();
    if (settings.autoSave) {
      if (autoSaveTimers[tabId]) clearTimeout(autoSaveTimers[tabId]);
      autoSaveTimers[tabId] = setTimeout(() => { get().saveTab(tabId); delete autoSaveTimers[tabId]; }, settings.autoSaveDelay);
    }
  },

  saveTab: async (tabId) => {
    const tab = get().tabs.find(t => t.id === tabId);
    if (!tab) return;
    try {
      await fs.writeFile(tab.path, tab.content);
      set({ tabs: get().tabs.map(t => t.id === tabId ? { ...t, isDirty: false } : t) });
      get().setStatus('Saved', 'success');
    } catch (error) { get().setStatus(error instanceof Error ? error.message : 'Failed to save', 'error'); }
  },

  saveAllTabs: async () => {
    for (const tab of get().tabs.filter(t => t.isDirty)) await get().saveTab(tab.id);
  },

  runCurrentFile: async () => {
    const { activeTabId, tabs } = get();
    const activeTab = tabs.find(t => t.id === activeTabId);
    if (!activeTab) { get().setStatus('No file open to run', 'error'); return; }
    set({ isRunning: true, isTerminalOpen: true, activeBottomTab: 'output' });
    get().addConsoleOutput('info', `▶ Running ${activeTab.name}...`);
    if (activeTab.isDirty) await get().saveTab(activeTab.id);
    const lang = activeTab.language;
    if (lang === 'javascript' || lang === 'typescript') {
      const result = runJavaScript(activeTab.content);
      for (const entry of result.output) get().addConsoleOutput(entry.type === 'clear' ? 'info' : entry.type, entry.args.join(' '));
      if (result.error) { get().addConsoleOutput('error', result.error); get().setStatus('Run failed', 'error'); }
      else { get().addConsoleOutput('info', `✓ Completed in ${result.executionTime}ms`); get().setStatus('Run completed', 'success'); }
    } else if (lang === 'html') {
      set({ isPreviewOpen: true });
      get().addConsoleOutput('info', '✓ Opened in Live Preview');
      get().setStatus('Preview opened', 'success');
    } else {
      get().addConsoleOutput('warn', `No browser runtime available for ${lang} files`);
      get().setStatus('Language not supported', 'error');
    }
    set({ isRunning: false });
  },

  runProject: async () => {
    await get().saveAllTabs();
    set({ isTerminalOpen: true, activeBottomTab: 'output', isPreviewOpen: true });
    get().clearConsole();
    subscribeRunner((state) => {
      set({
        runnerStatus: state.status, serverUrl: state.serverUrl, runnerError: state.error,
        isRunning: state.status !== 'idle' && state.status !== 'error' && state.status !== 'running',
      });
    });
    await runWcProject((data) => { get().addConsoleOutput('log', data); });
  },

  stopProject: async () => {
    await stopWcProject();
    set({ isRunning: false, serverUrl: null, runnerStatus: 'idle', runnerError: null });
  },

  setServerUrl: (url) => set({ serverUrl: url }),
  setRunnerStatus: (status) => set({ runnerStatus: status }),
  setRunnerError: (error) => set({ runnerError: error }),
  clearConsole: () => set({ consoleOutput: [] }),
  addConsoleOutput: (type, message) => {
    set({ consoleOutput: [...get().consoleOutput, { id: generateId(), type, message, timestamp: new Date() }] });
  },
  setTheme: (theme) => { set({ theme }); fs.saveSettings('theme', theme); },
  toggleDrawingMode: () => set({ isDrawingMode: !get().isDrawingMode }),
  setDrawingTool: (tool) => set({ drawingTool: { ...get().drawingTool, ...tool } }),
  toggleSidebar: () => set({ isSidebarOpen: !get().isSidebarOpen }),
  toggleTerminal: () => set({ isTerminalOpen: !get().isTerminalOpen }),
  togglePreview: () => set({ isPreviewOpen: !get().isPreviewOpen }),
  toggleSettings: () => set({ isSettingsOpen: !get().isSettingsOpen }),
  setActiveBottomTab: (tab) => set({ activeBottomTab: tab }),
  setStatus: (message, type = 'info') => {
    set({ statusMessage: message, statusType: type });
    if (message) setTimeout(() => set({ statusMessage: null, statusType: null }), 3000);
  },
  setCursorPosition: (line, column) => set({ cursorPosition: { line, column } }),
  updateSettings: (newSettings) => {
    const settings = { ...get().settings, ...newSettings };
    set({ settings });
    fs.saveSettings('editorSettings', settings);
  },
  persistOpenTabs: () => {
    const { tabs, activeTabId } = get();
    fs.saveOpenTabs(tabs.map(t => ({ path: t.path, active: t.id === activeTabId })));
  },
  setPythonStdin: (stdin) => set({ pythonStdin: stdin }),
  setPythonPlotUrl: (url) => set({ pythonPlotUrl: url }),
  submitPythonInput: (line) => {
    provideStdinLine(line);
    set({ pythonWaitingForInput: false });
    get().addConsoleOutput('info', `stdin: ${line}`);
  },

  // ✅ Handles Python, SQL, C, C++ all via Pyodide
  runPythonFile: async () => {
    const { activeTabId, tabs, pythonStdin } = get();
    const activeTab = tabs.find(t => t.id === activeTabId);
    if (!activeTab) return;
    if (activeTab.isDirty) await get().saveTab(activeTab.id);

    const lang = activeTab.language;
    const langLabel =
      lang === 'c'   ? 'C'   :
      lang === 'cpp' ? 'C++' :
      lang === 'sql' ? 'SQL' : 'Python';

    set({ isRunning: true, isTerminalOpen: true, activeBottomTab: 'output', pythonPlotUrl: null, pythonWaitingForInput: false });
    get().addConsoleOutput('info', `▶ Running ${activeTab.name} (${langLabel})...`);

    onPyodideStatus((status, msg) => {
      set({ pythonStatus: status });
      if (msg) get().addConsoleOutput('info', `🐍 ${msg}`);
    });
    onStdinRequest(() => {
      set({ pythonWaitingForInput: true });
      get().addConsoleOutput('info', '⏳ Waiting for input...');
    });

    let codeToRun = activeTab.content;

    if (lang === 'sql') {
      // Pass SQL as base64 to avoid quote escaping, use executescript for DDL+DML
      const b64 = btoa(unescape(encodeURIComponent(activeTab.content)));
      codeToRun = `import sqlite3, base64, re
sql_text = base64.b64decode('${b64}').decode('utf-8')
sql_clean = " ".join([l for l in sql_text.splitlines() if not l.strip().startswith('--')])
conn = sqlite3.connect(':memory:')
try:
    conn.executescript(sql_clean)
    conn.commit()
except Exception as e:
    print("Setup error:", e)
cur = conn.cursor()
select_stmts = [s.strip() for s in sql_clean.split(';') if re.match(r'(?i)^SELECT', s.strip())]
for stmt in select_stmts:
    try:
        cur.execute(stmt)
        rows = cur.fetchall()
        if rows:
            desc = cur.description
            headers = [d[0] for d in desc]
            widths = [max(len(h), max((len(str(r[i])) for r in rows), default=0)) for i, h in enumerate(headers)]
            print(" | ".join(h.ljust(widths[i]) for i, h in enumerate(headers)))
            print("-+-".join("-" * w for w in widths))
            for row in rows:
                print(" | ".join(str(c).ljust(widths[i]) for i, c in enumerate(row)))
            print("  " + str(len(rows)) + " row(s)")
            print("")
        else:
            print("(no rows)")
    except Exception as e:
        print("Error:", e)
conn.close()
print("Done.")`;
    }

    else if (lang === 'c' || lang === 'cpp') {
      // ✅ C/C++ runs via JSCPP — a browser-based C++ interpreter (no subprocess needed)
      // We run it outside Pyodide by dispatching to a custom window handler
      set({ isRunning: false, pythonWaitingForInput: false, pythonStatus: 'idle' });
      get().addConsoleOutput('info', `⚙️ Running ${activeTab.name} via JSCPP interpreter...`);
      try {
        const output = await (window as any).__runCpp(activeTab.content);
        if (output.error) {
          get().addConsoleOutput('error', output.error);
          get().setStatus(`${langLabel} run failed`, 'error');
        } else {
          get().addConsoleOutput('log', output.stdout || '(no output)');
          get().addConsoleOutput('info', '✓ Completed');
          get().setStatus(`${langLabel} run complete`, 'success');
        }
      } catch (e: any) {
        get().addConsoleOutput('error', e?.message || String(e));
      }
      return;
    }

    const result = await execPython(codeToRun, pythonStdin, 60000);
    if (result.stdout) get().addConsoleOutput('log', result.stdout);
    if (result.stderr) get().addConsoleOutput('warn', result.stderr);
    if (result.error) {
      get().addConsoleOutput('error', result.error);
      get().setStatus(`${langLabel} run failed`, 'error');
    } else {
      get().addConsoleOutput('info', `✓ Completed in ${result.executionTime}ms`);
      get().setStatus(`${langLabel} run complete`, 'success');
    }
    if (result.plotDataUrl) {
      // Plot generated → open preview to show it
      set({ pythonPlotUrl: result.plotDataUrl, isPreviewOpen: true });
    } else {
      // No plot → close preview, keep output in bottom panel
      set({ pythonPlotUrl: null, isPreviewOpen: false });
    }
    set({ isRunning: false, pythonWaitingForInput: false, pythonStatus: 'idle' });
  },
}));