import { getWebContainer, bootWebContainer } from './webcontainer';
import type { WebContainer, FileSystemTree } from '@webcontainer/api';

/**
 * Get a booted WebContainer instance, waiting for boot if needed.
 */
async function getWC(): Promise<WebContainer> {
  const wc = getWebContainer();
  if (wc) return wc;
  return bootWebContainer();
}

/**
 * Mount an entire file tree into WebContainer at once.
 * Accepts a flat map of path → content (paths like "/src/app.js").
 */
export async function mountAllFiles(
  files: Record<string, string>
): Promise<void> {
  const wc = await getWC();

  // Build a FileSystemTree from flat paths
  const tree: FileSystemTree = {};

  for (const [filePath, content] of Object.entries(files)) {
    const parts = filePath.replace(/^\//, '').split('/');
    let current: FileSystemTree = tree;

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (i === parts.length - 1) {
        // leaf file
        current[part] = { file: { contents: content } };
      } else {
        // directory
        if (!current[part]) {
          current[part] = { directory: {} };
        }
        const node = current[part];
        if ('directory' in node) {
          current = node.directory;
        }
      }
    }
  }

  await wc.mount(tree);
  console.log('[wcSync] Mounted', Object.keys(files).length, 'files');
}

/**
 * Write a single file to WebContainer FS.
 * Creates parent directories as needed.
 */
export async function wcWriteFile(
  path: string,
  content: string
): Promise<void> {
  const wc = await getWC();
  const cleanPath = path.replace(/^\//, '');

  // Ensure parent dirs exist
  const parts = cleanPath.split('/');
  if (parts.length > 1) {
    const dirPath = parts.slice(0, -1).join('/');
    await wcMkdirp(wc, dirPath);
  }

  await wc.fs.writeFile(cleanPath, content);
}

/**
 * Create a directory (recursively) in WebContainer FS.
 */
export async function wcMkdir(path: string): Promise<void> {
  const wc = await getWC();
  const cleanPath = path.replace(/^\//, '');
  await wcMkdirp(wc, cleanPath);
}

/**
 * Delete a file or directory from WebContainer FS.
 */
export async function wcRm(path: string): Promise<void> {
  const wc = await getWC();
  const cleanPath = path.replace(/^\//, '');
  try {
    await wc.fs.rm(cleanPath, { recursive: true });
  } catch {
    // Ignore errors if the path doesn't exist
  }
}

/**
 * Rename: copy content to new path, remove old path.
 */
export async function wcRename(
  oldPath: string,
  newPath: string,
  content: string
): Promise<void> {
  await wcWriteFile(newPath, content);
  await wcRm(oldPath);
}

// ── helpers ──────────────────────────────────────────────

async function wcMkdirp(wc: WebContainer, dirPath: string): Promise<void> {
  const parts = dirPath.split('/');
  let current = '';
  for (const part of parts) {
    current = current ? `${current}/${part}` : part;
    try {
      await wc.fs.mkdir(current);
    } catch {
      // directory may already exist
    }
  }
}
