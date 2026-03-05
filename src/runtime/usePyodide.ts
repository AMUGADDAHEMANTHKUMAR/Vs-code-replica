import { useEffect, useRef, useState, useCallback } from "react";

declare global {
  interface Window {
    loadPyodide: (config?: { indexURL?: string }) => Promise<PyodideInterface>;
  }
}

interface PyodideInterface {
  runPythonAsync: (code: string) => Promise<unknown>;
  loadPackagesFromImports: (code: string) => Promise<void>;
  globals: { get: (key: string) => unknown };
  setStdout: (opts: { batched: (s: string) => void }) => void;
  setStderr: (opts: { batched: (s: string) => void }) => void;
}

export interface RunResult {
  stdout: string;
  stderr: string;
  error: string | null;
  figures: string[]; // base64 PNG images from matplotlib
}

export function usePyodide() {
  const pyodideRef = useRef<PyodideInterface | null>(null);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Load Pyodide script once
  useEffect(() => {
    if (document.getElementById("pyodide-script")) return;
    const script = document.createElement("script");
    script.id = "pyodide-script";
    script.src = "https://cdn.jsdelivr.net/pyodide/v0.26.2/full/pyodide.js";
    script.async = true;
    document.head.appendChild(script);
  }, []);

  const ensureReady = useCallback(async (): Promise<PyodideInterface> => {
    if (pyodideRef.current) return pyodideRef.current;

    setLoading(true);
    setLoadError(null);

    // Wait for window.loadPyodide to be available
    await new Promise<void>((resolve, reject) => {
      const check = () => {
        if (typeof window.loadPyodide === "function") return resolve();
        setTimeout(check, 200);
      };
      check();
      setTimeout(() => reject(new Error("Pyodide script load timeout")), 30000);
    });

    const py = await window.loadPyodide({
      indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.2/full/",
    });

    // Setup matplotlib to use Agg (non-interactive backend) so we can capture figures
    await py.runPythonAsync(`
import sys
import io

# Patch matplotlib backend before any import
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

_captured_figures = []

_original_show = plt.show
def _patched_show(*args, **kwargs):
    import base64
    buf = io.BytesIO()
    plt.savefig(buf, format='png', bbox_inches='tight', dpi=150)
    buf.seek(0)
    encoded = base64.b64encode(buf.read()).decode('utf-8')
    _captured_figures.append(encoded)
    plt.close('all')
plt.show = _patched_show
`);

    pyodideRef.current = py;
    setReady(true);
    setLoading(false);
    return py;
  }, []);

  const runCode = useCallback(
    async (code: string): Promise<RunResult> => {
      const stdout: string[] = [];
      const stderr: string[] = [];
      let error: string | null = null;
      let figures: string[] = [];

      try {
        const py = await ensureReady();

        py.setStdout({ batched: (s) => stdout.push(s) });
        py.setStderr({ batched: (s) => stderr.push(s) });

        // Reset captured figures
        await py.runPythonAsync("_captured_figures.clear()");

        // Auto-install packages from imports
        await py.loadPackagesFromImports(code);

        // Run user code
        await py.runPythonAsync(code);

        // Retrieve captured matplotlib figures
        const figs = py.globals.get("_captured_figures");
        if (figs) {
          // Pyodide proxy — convert to JS array
          const arr = (figs as { toJs: () => string[] }).toJs?.() ?? [];
          figures = arr;
        }
      } catch (err: unknown) {
        error = err instanceof Error ? err.message : String(err);
      }

      return {
        stdout: stdout.join("\n"),
        stderr: stderr.join("\n"),
        error,
        figures,
      };
    },
    [ensureReady]
  );

  return { ready, loading, loadError, runCode, ensureReady };
}