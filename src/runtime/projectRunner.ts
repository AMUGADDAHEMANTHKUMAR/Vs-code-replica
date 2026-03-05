import { bootWebContainer, getWebContainer } from './webcontainer';
import type { WebContainer, WebContainerProcess } from '@webcontainer/api';

export type RunnerStatus =
  | 'idle'
  | 'booting'
  | 'installing'
  | 'starting'
  | 'running'
  | 'error';

export interface RunnerState {
  status: RunnerStatus;
  serverUrl: string | null;
  error: string | null;
}

type Listener = (state: RunnerState) => void;

let currentState: RunnerState = {
  status: 'idle',
  serverUrl: null,
  error: null,
};

const listeners = new Set<Listener>();
let installProcess: WebContainerProcess | null = null;
let devProcess: WebContainerProcess | null = null;

function setState(patch: Partial<RunnerState>) {
  currentState = { ...currentState, ...patch };
  listeners.forEach((fn) => fn(currentState));
}

export function getRunnerState(): RunnerState {
  return currentState;
}

export function subscribeRunner(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/**
 * Check if a file exists in the WebContainer FS.
 */
async function fileExists(wc: WebContainer, path: string): Promise<boolean> {
  try {
    await wc.fs.readFile(path);
    return true;
  } catch {
    return false;
  }
}

/**
 * List root directory contents for diagnostics.
 */
async function listRoot(wc: WebContainer): Promise<string[]> {
  try {
    return await wc.fs.readdir('/');
  } catch {
    return [];
  }
}

/**
 * Scaffold a minimal Vite project if package.json is missing.
 * This wraps the user's raw HTML/CSS/JS files into a runnable project.
 */
async function ensureProjectScaffold(
  wc: WebContainer,
  onOutput?: (data: string) => void
): Promise<void> {
  const hasPackageJson = await fileExists(wc, 'package.json');

  if (hasPackageJson) {
    onOutput?.('[runner] Found existing package.json\r\n');
    return;
  }

  onOutput?.('[runner] No package.json found – scaffolding a Vite project...\r\n');

  // Create a minimal package.json with vite
  const packageJson = {
    name: 'codecanvas-project',
    private: true,
    version: '0.0.0',
    type: 'module',
    scripts: {
      dev: 'vite',
      build: 'vite build',
      preview: 'vite preview',
    },
    devDependencies: {
      vite: '^5.4.0',
    },
  };

  await wc.fs.writeFile('package.json', JSON.stringify(packageJson, null, 2));
  onOutput?.('[runner] Created package.json\r\n');

  // Create vite.config.js only if missing
  const hasViteConfig =
    (await fileExists(wc, 'vite.config.js')) ||
    (await fileExists(wc, 'vite.config.ts'));

  if (!hasViteConfig) {
    const viteConfig = `import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: true,
    port: 3000,
  },
});
`;
    await wc.fs.writeFile('vite.config.js', viteConfig);
    onOutput?.('[runner] Created vite.config.js\r\n');
  }
}

/**
 * Run project: ensure scaffold → npm install → npm run dev, detect server-ready URL.
 */
export async function runProject(
  onOutput?: (data: string) => void
): Promise<void> {
  // If already running, stop first
  if (devProcess) {
    await stopProject();
  }

  setState({ status: 'booting', error: null, serverUrl: null });

  let wc: WebContainer;
  try {
    wc = await bootWebContainer();
  } catch (err) {
    const msg = `WebContainer boot failed: ${err instanceof Error ? err.message : err}`;
    setState({ status: 'error', error: msg });
    onOutput?.(`\r\n❌ ${msg}\r\n`);
    return;
  }

  // ── Diagnostics ──
  const rootFiles = await listRoot(wc);
  onOutput?.(`\r\n📂 WebContainer root: [${rootFiles.join(', ')}]\r\n`);
  console.log('[runner] WebContainer root contents:', rootFiles);

  // ── Scaffold if needed ──
  await ensureProjectScaffold(wc, onOutput);

  // Verify package.json is now present
  const hasPkg = await fileExists(wc, 'package.json');
  if (!hasPkg) {
    const msg = 'package.json still not found after scaffolding';
    setState({ status: 'error', error: msg });
    onOutput?.(`\r\n❌ ${msg}\r\n`);
    return;
  }

  // Log package.json content for debugging
  try {
    const pkgContent = await wc.fs.readFile('package.json', 'utf-8');
    console.log('[runner] package.json:', pkgContent);
    onOutput?.(`[runner] package.json loaded (${pkgContent.length} bytes)\r\n`);
  } catch {
    // non-critical
  }

  // ── npm install ──
  setState({ status: 'installing' });
  onOutput?.('\r\n📦 Running npm install...\r\n');

  try {
    installProcess = await wc.spawn('npm', ['install']);

    installProcess.output.pipeTo(
      new WritableStream({
        write(chunk) {
          onOutput?.(chunk);
        },
      })
    );

    const installExit = await installProcess.exit;
    installProcess = null;

    if (installExit !== 0) {
      setState({
        status: 'error',
        error: `npm install exited with code ${installExit}`,
      });
      onOutput?.(`\r\n❌ npm install failed (exit ${installExit})\r\n`);
      return;
    }

    onOutput?.('\r\n✅ npm install completed\r\n');
  } catch (err) {
    installProcess = null;
    const msg = `npm install error: ${err instanceof Error ? err.message : err}`;
    setState({ status: 'error', error: msg });
    onOutput?.(`\r\n❌ ${msg}\r\n`);
    return;
  }

  // ── npm run dev ──
  setState({ status: 'starting' });
  onOutput?.('\r\n🚀 Starting dev server...\r\n');

  try {
    devProcess = await wc.spawn('npm', ['run', 'dev']);

    devProcess.output.pipeTo(
      new WritableStream({
        write(chunk) {
          onOutput?.(chunk);
        },
      })
    );

    // Listen for server-ready event
    wc.on('server-ready', (_port: number, url: string) => {
      onOutput?.(`\r\n✅ Server ready at ${url}\r\n`);
      setState({ status: 'running', serverUrl: url });
    });

    // Handle process exit
    devProcess.exit.then((code) => {
      if (currentState.status === 'running' || currentState.status === 'starting') {
        setState({ status: 'idle', serverUrl: null });
        onOutput?.(`\r\nDev server exited (code ${code})\r\n`);
      }
      devProcess = null;
    });
  } catch (err) {
    devProcess = null;
    const msg = `Dev server error: ${err instanceof Error ? err.message : err}`;
    setState({ status: 'error', error: msg });
    onOutput?.(`\r\n❌ ${msg}\r\n`);
  }
}

/**
 * Stop the running dev server.
 */
export async function stopProject(): Promise<void> {
  if (installProcess) {
    installProcess.kill();
    installProcess = null;
  }
  if (devProcess) {
    devProcess.kill();
    devProcess = null;
  }
  setState({ status: 'idle', serverUrl: null, error: null });
}

/**
 * Restart: stop then run again.
 */
export async function restartProject(
  onOutput?: (data: string) => void
): Promise<void> {
  await stopProject();
  await runProject(onOutput);
}
