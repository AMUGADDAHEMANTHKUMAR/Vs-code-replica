/**
 * Main-thread Python API – spawns a Web Worker running Pyodide.
 *
 * Exposes:
 *   initPython()        – pre-load Pyodide in the worker
 *   runPython(code, …)  – execute code, stream output via callbacks
 *   isPythonReady / isPythonLoading
 *   onPyodideStatus     – subscribe to status changes
 */

export type PyodideStatus = 'idle' | 'loading' | 'ready' | 'running' | 'error';

export interface PythonRunResult {
  stdout: string;
  stderr: string;
  error: string | null;
  executionTime: number;
  plotDataUrl: string | null;
}

type StatusCallback = (status: PyodideStatus, message?: string) => void;
type StdinRequestCallback = () => void;

let statusCb: StatusCallback | null = null;
let stdinRequestCb: StdinRequestCallback | null = null;

let worker: Worker | null = null;
let currentStatus: PyodideStatus = 'idle';
let stdinSAB: SharedArrayBuffer | null = null;
let stdinInt32: Int32Array | null = null;

export function onPyodideStatus(cb: StatusCallback) {
  statusCb = cb;
}

export function onStdinRequest(cb: StdinRequestCallback) {
  stdinRequestCb = cb;
}

function setStatus(s: PyodideStatus, msg?: string) {
  currentStatus = s;
  statusCb?.(s, msg);
}

export function isPythonReady(): boolean {
  return currentStatus === 'ready';
}

export function isPythonLoading(): boolean {
  return currentStatus === 'loading';
}

function getWorker(): Worker {
  if (worker) return worker;

  worker = new Worker(
    new URL('./pythonWorker.ts', import.meta.url),
    { type: 'module' }
  );

  // Set up SharedArrayBuffer for interactive stdin if supported
  if (typeof SharedArrayBuffer !== 'undefined') {
    // 8 bytes for two int32 (flag + length) + 4096 bytes for data
    stdinSAB = new SharedArrayBuffer(8 + 4096);
    stdinInt32 = new Int32Array(stdinSAB, 0, 2);
    worker.postMessage({ type: 'set-sab', sab: stdinSAB });
  }

  return worker;
}

/**
 * Pre-initialize Pyodide in the worker.
 */
export function initPython(): Promise<void> {
  return new Promise((resolve, reject) => {
    const w = getWorker();

    const handler = (e: MessageEvent) => {
      const { type, status, message } = e.data;
      if (type === 'status') {
        setStatus(status, message);
        if (status === 'ready') {
          w.removeEventListener('message', handler);
          resolve();
        } else if (status === 'error') {
          w.removeEventListener('message', handler);
          reject(new Error(message || 'Failed to initialize Python'));
        }
      }
    };

    w.addEventListener('message', handler);
    w.postMessage({ type: 'init' });
  });
}

/**
 * Provide a line of stdin to the worker (for interactive input()).
 */
export function provideStdinLine(line: string) {
  if (!stdinSAB || !stdinInt32) return;

  const encoded = new TextEncoder().encode(line);
  const maxLen = stdinSAB.byteLength - 8;
  const len = Math.min(encoded.length, maxLen);

  // Write data at offset 8
  const uint8View = new Uint8Array(stdinSAB, 8, len);
  uint8View.set(encoded.subarray(0, len));

  // Write length
  Atomics.store(stdinInt32, 1, len);
  // Set flag = 1 and wake worker
  Atomics.store(stdinInt32, 0, 1);
  Atomics.notify(stdinInt32, 0);
}

/**
 * Run Python code in the worker.
 */
export function runPython(
  code: string,
  stdinInput: string = '',
  timeoutMs: number = 10000
): Promise<PythonRunResult> {
  return new Promise((resolve) => {
    const w = getWorker();

    const stdoutParts: string[] = [];
    const stderrParts: string[] = [];

    const stdinLines = stdinInput ? stdinInput.split('\n') : [];

    const handler = (e: MessageEvent) => {
      const msg = e.data;

      switch (msg.type) {
        case 'status':
          setStatus(msg.status, msg.message);
          break;
        case 'stdout':
          stdoutParts.push(msg.text);
          break;
        case 'stderr':
          stderrParts.push(msg.text);
          break;
        case 'stdin-request':
          // Notify UI that input() was called
          stdinRequestCb?.();
          break;
        case 'result':
          w.removeEventListener('message', handler);
          resolve({
            stdout: stdoutParts.join('\n'),
            stderr: stderrParts.join('\n'),
            error: msg.error,
            executionTime: msg.executionTime,
            plotDataUrl: msg.plotDataUrl,
          });
          break;
      }
    };

    w.addEventListener('message', handler);
    w.postMessage({ type: 'run', code, stdinLines, timeoutMs });
  });
}
