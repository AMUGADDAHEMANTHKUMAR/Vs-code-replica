/**
 * JavaScript code execution engine.
 * Runs JS in a sandboxed environment and captures console output.
 */

export interface ConsoleEntry {
  type: 'log' | 'error' | 'warn' | 'info' | 'clear';
  args: string[];
  timestamp: number;
}

export interface RunResult {
  output: ConsoleEntry[];
  error: string | null;
  executionTime: number;
}

/**
 * Execute JavaScript code and capture console output
 */
export const runJavaScript = (code: string): RunResult => {
  const output: ConsoleEntry[] = [];
  const startTime = performance.now();

  // Create sandboxed console
  const sandboxConsole = {
    log: (...args: unknown[]) => {
      output.push({
        type: 'log',
        args: args.map(a => formatValue(a)),
        timestamp: Date.now(),
      });
    },
    error: (...args: unknown[]) => {
      output.push({
        type: 'error',
        args: args.map(a => formatValue(a)),
        timestamp: Date.now(),
      });
    },
    warn: (...args: unknown[]) => {
      output.push({
        type: 'warn',
        args: args.map(a => formatValue(a)),
        timestamp: Date.now(),
      });
    },
    info: (...args: unknown[]) => {
      output.push({
        type: 'info',
        args: args.map(a => formatValue(a)),
        timestamp: Date.now(),
      });
    },
    clear: () => {
      output.push({ type: 'clear', args: [], timestamp: Date.now() });
    },
  };

  try {
    // Wrap in function to provide sandboxed console
    const wrappedCode = `
      (function(console) {
        'use strict';
        ${code}
      })
    `;
    const fn = eval(wrappedCode);
    const result = fn(sandboxConsole);
    
    // If the code returns a value, log it
    if (result !== undefined) {
      output.push({
        type: 'log',
        args: [formatValue(result)],
        timestamp: Date.now(),
      });
    }

    return {
      output,
      error: null,
      executionTime: Math.round(performance.now() - startTime),
    };
  } catch (err) {
    const errorMsg = err instanceof Error
      ? `${err.name}: ${err.message}`
      : String(err);

    return {
      output,
      error: errorMsg,
      executionTime: Math.round(performance.now() - startTime),
    };
  }
};

const formatValue = (value: unknown): string => {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (typeof value === 'string') return value;
  if (typeof value === 'function') return `[Function: ${value.name || 'anonymous'}]`;

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

/**
 * Build HTML preview document from project files
 */
export const buildHtmlPreview = (
  htmlContent: string,
  cssContent?: string,
  jsContent?: string
): string => {
  let doc = htmlContent;

  // Inject CSS if not already linked
  if (cssContent && !doc.includes('<style>')) {
    doc = doc.replace('</head>', `<style>\n${cssContent}\n</style>\n</head>`);
  }

  // Inject JS if not already linked
  if (jsContent && !doc.includes('<script>')) {
    doc = doc.replace('</body>', `<script>\n${jsContent}\n</script>\n</body>`);
  }

  return doc;
};
