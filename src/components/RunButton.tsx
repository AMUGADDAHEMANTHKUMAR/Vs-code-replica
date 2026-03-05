import { useState, useCallback } from "react";
import { Play, Loader2, AlertCircle } from "lucide-react";
import { usePyodide, type RunResult } from "@/runtime/usePyodide";

interface RunButtonProps {
  getCode: () => string;
  language: string;
  onResult: (result: RunResult) => void;
  onRunningChange: (running: boolean) => void;
}

export function RunButton({ getCode, language, onResult, onRunningChange }: RunButtonProps) {
  const { ready, loading, loadError, runCode, ensureReady } = usePyodide();
  const [isRunning, setIsRunning] = useState(false);

  const handleRun = useCallback(async () => {
    if (isRunning) return;

    const code = getCode();
    if (!code.trim()) return;

    setIsRunning(true);
    onRunningChange(true);

    try {
      // Pre-warm Pyodide if not ready
      if (!ready) await ensureReady();
      const result = await runCode(code);
      onResult(result);
    } catch (err) {
      onResult({
        stdout: "",
        stderr: "",
        error: err instanceof Error ? err.message : String(err),
        figures: [],
      });
    } finally {
      setIsRunning(false);
      onRunningChange(false);
    }
  }, [isRunning, getCode, ready, ensureReady, runCode, onResult, onRunningChange]);

  const isPython = language === "python";

  if (!isPython) {
    return (
      <button
        disabled
        className="flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium opacity-40 cursor-not-allowed"
        style={{ background: "#238636", color: "white" }}
        title="Run is only available for Python files"
      >
        <Play size={12} />
        Run
      </button>
    );
  }

  if (loadError) {
    return (
      <button
        onClick={handleRun}
        className="flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium"
        style={{ background: "#da3633", color: "white" }}
        title={loadError}
      >
        <AlertCircle size={12} />
        Retry
      </button>
    );
  }

  return (
    <button
      onClick={handleRun}
      disabled={isRunning || loading}
      className="flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition-opacity disabled:opacity-60"
      style={{ background: "#238636", color: "white" }}
      title={loading ? "Loading Pyodide..." : "Run Python (Pyodide)"}
    >
      {isRunning || loading ? (
        <Loader2 size={12} className="animate-spin" />
      ) : (
        <Play size={12} />
      )}
      {loading ? "Loading..." : isRunning ? "Running..." : "Run Python"}
    </button>
  );
}
