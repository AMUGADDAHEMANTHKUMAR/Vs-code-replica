import localforage from 'localforage';
import { mountAllFiles, wcWriteFile, wcMkdir, wcRm, wcRename } from '@/runtime/wcSync';

/**
 * Virtual File System using IndexedDB via localforage + WebContainer FS sync.
 * IndexedDB is the persistent source of truth.
 * Every mutation is mirrored to the in-memory WebContainer FS.
 */

// Configure storage instances
const fileStore = localforage.createInstance({
  name: 'CodeCanvasIDE',
  storeName: 'files',
  description: 'Virtual file system storage',
});

const metaStore = localforage.createInstance({
  name: 'CodeCanvasIDE',
  storeName: 'metadata',
  description: 'File metadata and settings',
});

export interface VirtualFile {
  path: string;
  content: string;
  language: string;
  createdAt: number;
  updatedAt: number;
}

export interface FileTreeNode {
  id: string;
  name: string;
  path: string;
  type: 'file' | 'folder';
  language?: string;
  children?: FileTreeNode[];
}

const getLanguageFromPath = (path: string): string => {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  const langMap: Record<string, string> = {
    'js': 'javascript',
    'jsx': 'javascript',
    'ts': 'typescript',
    'tsx': 'typescript',
    'py': 'python',
    'java': 'java',
    'cpp': 'cpp',
    'c': 'c',
    'html': 'html',
    'css': 'css',
    'scss': 'scss',
    'json': 'json',
    'md': 'markdown',
    'sql': 'sql',
    'php': 'php',
    'rb': 'ruby',
    'go': 'go',
    'rs': 'rust',
    'xml': 'xml',
    'yaml': 'yaml',
    'yml': 'yaml',
    'sh': 'shell',
    'bash': 'shell',
    'txt': 'plaintext',
  };
  return langMap[ext] || 'plaintext';
};

const normalizePath = (path: string): string => {
  // Remove trailing slashes, ensure leading slash
  let p = path.replace(/\/+/g, '/').replace(/\/$/, '');
  if (!p.startsWith('/')) p = '/' + p;
  return p;
};

/**
 * Initialize the file system with default starter files if empty
 */
export const initFileSystem = async (): Promise<void> => {
  const keys = await fileStore.keys();
  if (keys.length === 0) {
    // Create default starter project
    const defaultFiles: Record<string, string> = {
      '/index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Project</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div id="app">
    <h1>Hello, CodeCanvas!</h1>
    <p>Start editing to see your changes live.</p>
    <button id="btn">Click Me</button>
    <div id="output"></div>
  </div>
  <script src="main.js"></script>
</body>
</html>`,
      '/style.css': `* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background: #1a1a2e;
  color: #eee;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
}

#app {
  text-align: center;
  padding: 2rem;
}

h1 {
  font-size: 2.5rem;
  margin-bottom: 1rem;
  background: linear-gradient(135deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

p {
  color: #aaa;
  margin-bottom: 2rem;
}

button {
  padding: 0.75rem 2rem;
  font-size: 1rem;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  color: white;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
}

#output {
  margin-top: 1.5rem;
  font-size: 1.2rem;
  color: #667eea;
}`,
      '/main.js': `// Main JavaScript file
let count = 0;

const btn = document.getElementById('btn');
const output = document.getElementById('output');

btn.addEventListener('click', () => {
  count++;
  output.textContent = \`Button clicked \${count} time\${count === 1 ? '' : 's'}!\`;
  console.log('Button clicked!', { count });
});

console.log('App initialized successfully!');
console.log('Welcome to CodeCanvas IDE');`,
      '/README.md': `# My Project

Welcome to CodeCanvas IDE! This is your workspace.

## Getting Started

- Edit files in the editor
- Use the **Run** button to execute JavaScript
- Use **Live Preview** for HTML/CSS/JS projects
- Press **Ctrl+S** to save manually (auto-save is enabled)

## Features

- Full Monaco Editor with IntelliSense
- File management with create, rename, delete
- Multiple tabs with unsaved indicators
- Import/export projects as ZIP
- JavaScript console execution
- HTML/CSS/JS live preview
- Multiple themes
- Drawing canvas overlay
`,
      '/src/utils.js': `// Utility functions

export function formatDate(date) {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

export function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

export function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

console.log('Utils module loaded');`,
      '/src/app.js': `// Application logic
import { formatDate, generateId } from './utils.js';

class App {
  constructor() {
    this.items = [];
    this.init();
  }

  init() {
    console.log('App started at:', formatDate(new Date()));
  }

  addItem(name) {
    const item = { id: generateId(), name, created: new Date() };
    this.items.push(item);
    console.log('Added item:', item);
    return item;
  }

  getItems() {
    return this.items;
  }
}

const app = new App();
app.addItem('First Item');
app.addItem('Second Item');
console.log('All items:', app.getItems());`,
      '/data.json': `{
  "name": "my-project",
  "version": "1.0.0",
  "description": "A project created in CodeCanvas IDE",
  "author": "Developer",
  "settings": {
    "theme": "dark",
    "fontSize": 14,
    "tabSize": 2
  }
}`,
    };

    for (const [path, content] of Object.entries(defaultFiles)) {
      const file: VirtualFile = {
        path: normalizePath(path),
        content,
        language: getLanguageFromPath(path),
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await fileStore.setItem(file.path, file);
    }
  }

  // Mount all IndexedDB files into WebContainer FS
  await syncAllToWebContainer();
};

/**
 * Collect all files from IndexedDB and mount them into WebContainer.
 */
const syncAllToWebContainer = async (): Promise<void> => {
  const flatMap: Record<string, string> = {};
  await fileStore.iterate<VirtualFile, void>((value) => {
    flatMap[value.path] = value.content;
  });
  await mountAllFiles(flatMap);
};

/**
 * Get all files and build tree structure
 */
export const getFileTree = async (): Promise<FileTreeNode[]> => {
  const root: FileTreeNode[] = [];
  const folderMap = new Map<string, FileTreeNode>();

  const keys = await fileStore.keys();
  const paths = keys.sort();

  // First pass: create folder nodes
  for (const filePath of paths) {
    const parts = filePath.split('/').filter(Boolean);
    let currentPath = '';

    for (let i = 0; i < parts.length - 1; i++) {
      const parentPath = currentPath;
      currentPath = currentPath + '/' + parts[i];

      if (!folderMap.has(currentPath)) {
        const folderNode: FileTreeNode = {
          id: currentPath,
          name: parts[i],
          path: currentPath,
          type: 'folder',
          children: [],
        };
        folderMap.set(currentPath, folderNode);

        if (parentPath && folderMap.has(parentPath)) {
          folderMap.get(parentPath)!.children!.push(folderNode);
        } else if (!parentPath) {
          root.push(folderNode);
        }
      }
    }
  }

  // Second pass: add file nodes
  for (const filePath of paths) {
    const file = await fileStore.getItem<VirtualFile>(filePath);
    if (!file) continue;

    const parts = filePath.split('/').filter(Boolean);
    const fileName = parts[parts.length - 1];
    const parentPath = '/' + parts.slice(0, -1).join('/');

    const fileNode: FileTreeNode = {
      id: filePath,
      name: fileName,
      path: filePath,
      type: 'file',
      language: file.language,
    };

    if (parts.length > 1 && folderMap.has(parentPath)) {
      folderMap.get(parentPath)!.children!.push(fileNode);
    } else {
      root.push(fileNode);
    }
  }

  // Sort: folders first, then alphabetically
  const sortNodes = (nodes: FileTreeNode[]) => {
    nodes.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    nodes.forEach(n => {
      if (n.children) sortNodes(n.children);
    });
  };
  sortNodes(root);

  return root;
};

/**
 * Read file content
 */
export const readFile = async (path: string): Promise<VirtualFile | null> => {
  const normalized = normalizePath(path);
  return await fileStore.getItem<VirtualFile>(normalized);
};

/**
 * Write / update file content
 */
export const writeFile = async (path: string, content: string): Promise<VirtualFile> => {
  const normalized = normalizePath(path);
  const existing = await fileStore.getItem<VirtualFile>(normalized);

  const file: VirtualFile = {
    path: normalized,
    content,
    language: getLanguageFromPath(normalized),
    createdAt: existing?.createdAt || Date.now(),
    updatedAt: Date.now(),
  };

  await fileStore.setItem(normalized, file);

  // Sync to WebContainer FS
  wcWriteFile(normalized, content).catch((err) =>
    console.warn('[wcSync] writeFile failed:', err)
  );

  return file;
};

/**
 * Create a new file or folder
 */
export const createFile = async (
  parentPath: string,
  name: string,
  type: 'file' | 'folder'
): Promise<void> => {
  const parent = normalizePath(parentPath);
  const fullPath = normalizePath(`${parent}/${name}`);

  if (type === 'file') {
    const file: VirtualFile = {
      path: fullPath,
      content: '',
      language: getLanguageFromPath(fullPath),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await fileStore.setItem(fullPath, file);

    // Sync to WebContainer FS
    wcWriteFile(fullPath, '').catch((err) =>
      console.warn('[wcSync] createFile failed:', err)
    );
  } else {
    // For folders, create a placeholder .keep file so the folder appears
    const keepPath = `${fullPath}/.keep`;
    const file: VirtualFile = {
      path: keepPath,
      content: '',
      language: 'plaintext',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await fileStore.setItem(keepPath, file);

    // Sync folder to WebContainer FS
    wcMkdir(fullPath).catch((err) =>
      console.warn('[wcSync] mkdir failed:', err)
    );
  }
};

/**
 * Delete a file or folder (and all children)
 */
export const deleteFile = async (path: string): Promise<void> => {
  const normalized = normalizePath(path);
  const keys = await fileStore.keys();

  for (const key of keys) {
    if (key === normalized || key.startsWith(normalized + '/')) {
      await fileStore.removeItem(key);
    }
  }

  // Sync to WebContainer FS
  wcRm(normalized).catch((err) =>
    console.warn('[wcSync] deleteFile failed:', err)
  );
};

/**
 * Rename a file or folder
 */
export const renameFile = async (oldPath: string, newName: string): Promise<void> => {
  const normalized = normalizePath(oldPath);
  const parts = normalized.split('/');
  parts[parts.length - 1] = newName;
  const newPath = parts.join('/');

  const keys = await fileStore.keys();

  for (const key of keys) {
    if (key === normalized || key.startsWith(normalized + '/')) {
      const file = await fileStore.getItem<VirtualFile>(key);
      if (file) {
        const updatedPath = key.replace(normalized, newPath);
        const updatedFile: VirtualFile = {
          ...file,
          path: updatedPath,
          language: getLanguageFromPath(updatedPath),
          updatedAt: Date.now(),
        };
        await fileStore.removeItem(key);
        await fileStore.setItem(updatedPath, updatedFile);

        // Sync to WebContainer FS
        wcRename(key, updatedPath, updatedFile.content).catch((err) =>
          console.warn('[wcSync] rename failed:', err)
        );
      }
    }
  }
};

/**
 * Get all files as flat list (for export)
 */
export const getAllFiles = async (): Promise<VirtualFile[]> => {
  const files: VirtualFile[] = [];
  await fileStore.iterate<VirtualFile, void>((value) => {
    if (value.path && !value.path.endsWith('/.keep')) {
      files.push(value);
    }
  });
  return files;
};

/**
 * Import files from a map of path -> content
 */
export const importFiles = async (fileMap: Record<string, string>): Promise<void> => {
  for (const [path, content] of Object.entries(fileMap)) {
    await writeFile(path, content);
  }
};

/**
 * Clear all files (for project switching)
 */
export const clearAllFiles = async (): Promise<void> => {
  await fileStore.clear();
};

/**
 * Save/load editor settings
 */
export const saveSettings = async (key: string, value: unknown): Promise<void> => {
  await metaStore.setItem(key, value);
};

export const loadSettings = async <T>(key: string, defaultValue: T): Promise<T> => {
  const val = await metaStore.getItem<T>(key);
  return val !== null ? val : defaultValue;
};

/**
 * Save/load open tabs state for session restore
 */
export const saveOpenTabs = async (tabs: { path: string; active: boolean }[]): Promise<void> => {
  await metaStore.setItem('openTabs', tabs);
};

export const loadOpenTabs = async (): Promise<{ path: string; active: boolean }[] | null> => {
  return await metaStore.getItem('openTabs');
};

/**
 * Project management
 */
export interface ProjectMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
}

const projectStore = localforage.createInstance({
  name: 'CodeCanvasIDE',
  storeName: 'projects',
});

export const listProjects = async (): Promise<ProjectMeta[]> => {
  const projects: ProjectMeta[] = [];
  await projectStore.iterate<ProjectMeta, void>((value) => {
    projects.push(value);
  });
  return projects.sort((a, b) => b.updatedAt - a.updatedAt);
};

export const saveProject = async (name: string): Promise<ProjectMeta> => {
  const files = await getAllFiles();
  const id = name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const meta: ProjectMeta = {
    id,
    name,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  // Store project files in a dedicated instance
  const projFiles = localforage.createInstance({
    name: 'CodeCanvasIDE',
    storeName: `project_${id}`,
  });

  await projFiles.clear();
  for (const file of files) {
    await projFiles.setItem(file.path, file);
  }

  await projectStore.setItem(id, meta);
  return meta;
};

export const loadProject = async (id: string): Promise<void> => {
  const projFiles = localforage.createInstance({
    name: 'CodeCanvasIDE',
    storeName: `project_${id}`,
  });

  await clearAllFiles();

  await projFiles.iterate<VirtualFile, void>((value) => {
    fileStore.setItem(value.path, value);
  });
};

export const deleteProject = async (id: string): Promise<void> => {
  await projectStore.removeItem(id);
  const projFiles = localforage.createInstance({
    name: 'CodeCanvasIDE',
    storeName: `project_${id}`,
  });
  await projFiles.clear();
};
