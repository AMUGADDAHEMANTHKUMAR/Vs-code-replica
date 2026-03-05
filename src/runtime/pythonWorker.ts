/**
 * Python Web Worker — runs Pyodide off the main thread.
 */

interface PyodideInterface {
  runPythonAsync: (code: string) => Promise<unknown>;
  loadPackage: (names: string | string[]) => Promise<void>;
  loadPackagesFromImports: (code: string) => Promise<void>;
  setStdin: (opts: { stdin: () => string }) => void;
  setStdout: (opts: { batched: (t: string) => void }) => void;
  setStderr: (opts: { batched: (t: string) => void }) => void;
  globals: { get: (n: string) => unknown; set: (n: string, v: unknown) => void };
  runPython: (code: string) => unknown;
}

// ✅ Cast self to any — avoids ALL TypeScript errors for worker globals
const ctx = self as any;

let pyodide: PyodideInterface | null = null;
let stdinSAB: SharedArrayBuffer | null = null;
let stdinInt32: Int32Array | null = null;
let stdinUint8: Uint8Array | null = null;
let stdinLines: string[] = [];
let stdinIndex = 0;

function post(msg: Record<string, unknown>) {
  ctx.postMessage(msg);
}

function stdinHandler(): string {
  if (stdinIndex < stdinLines.length) return stdinLines[stdinIndex++];
  if (stdinInt32 && stdinUint8 && stdinSAB) {
    post({ type: 'stdin-request' });
    Atomics.wait(stdinInt32, 0, 0);
    const len = Atomics.load(stdinInt32, 1);
    const bytes = new Uint8Array(stdinSAB, 8, len);
    const line = new TextDecoder().decode(bytes);
    Atomics.store(stdinInt32, 0, 0);
    return line;
  }
  return '';
}

async function initialize() {
  if (pyodide) {
    post({ type: 'status', status: 'ready', message: 'Python runtime already loaded' });
    return;
  }

  post({ type: 'status', status: 'loading', message: 'Loading Pyodide runtime...' });

  // Fetch and evaluate pyodide.js — sets ctx.loadPyodide on worker scope
  const PYODIDE_CDN = 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/';
  const response = await fetch(PYODIDE_CDN + 'pyodide.js');
  const scriptText = await response.text();
  // eslint-disable-next-line no-new-func
  new Function(scriptText).call(ctx);

  post({ type: 'status', status: 'loading', message: 'Initializing Python interpreter...' });

  // ✅ ctx is typed as any — no TypeScript error
  pyodide = await ctx.loadPyodide({ indexURL: PYODIDE_CDN }) as PyodideInterface;

  post({ type: 'status', status: 'loading', message: 'Loading matplotlib...' });
  await pyodide.loadPackage(['matplotlib']);

  await pyodide.runPythonAsync(`
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import io, base64

_figures = []

def _patched_show(*args, **kwargs):
    buf = io.BytesIO()
    plt.savefig(buf, format='png', dpi=100, bbox_inches='tight')
    buf.seek(0)
    _figures.append('data:image/png;base64,' + base64.b64encode(buf.read()).decode())
    plt.close('all')

plt.show = _patched_show
`);

  post({ type: 'status', status: 'ready', message: 'Python runtime ready!' });
}

async function runCode(code: string, inputLines: string[], timeoutMs: number) {
  if (!pyodide) await initialize();
  const py = pyodide!;

  post({ type: 'status', status: 'running' });
  stdinLines = inputLines;
  stdinIndex = 0;

  py.setStdin({ stdin: stdinHandler });
  py.setStdout({ batched: (text: string) => post({ type: 'stdout', text }) });
  py.setStderr({ batched: (text: string) => post({ type: 'stderr', text }) });

  const start = performance.now();

  try {
    await py.loadPackagesFromImports(code);
    await py.runPythonAsync('_figures.clear()');

    await Promise.race([
      py.runPythonAsync(code),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error(`Timed out after ${timeoutMs / 1000}s`)), timeoutMs)
      ),
    ]);

    let plotDataUrl: string | null = null;
    try {
      const figs = py.globals.get('_figures') as { toJs?: () => string[] } | null;
      const arr = figs?.toJs?.() ?? [];
      if (arr.length > 0) plotDataUrl = arr[0];
    } catch { /* no figures */ }

    post({
      type: 'result',
      error: null,
      executionTime: Math.round(performance.now() - start),
      plotDataUrl,
    });

  } catch (err) {
    post({
      type: 'result',
      error: err instanceof Error ? err.message : String(err),
      executionTime: Math.round(performance.now() - start),
      plotDataUrl: null,
    });
  }

  post({ type: 'status', status: 'ready' });
}

ctx.onmessage = async (e: MessageEvent) => {
  const { type } = e.data;
  if (type === 'init') {
    try { await initialize(); }
    catch (err) {
      post({ type: 'status', status: 'error', message: err instanceof Error ? err.message : String(err) });
    }
  } else if (type === 'run') {
    await runCode(e.data.code, e.data.stdinLines || [], e.data.timeoutMs || 30000);
  } else if (type === 'set-sab') {
    stdinSAB = e.data.sab;
    stdinInt32 = new Int32Array(stdinSAB);
    stdinUint8 = new Uint8Array(stdinSAB);
  }
};