import { useRef, useEffect, useCallback } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { bootWebContainer } from '@/runtime/webcontainer';
import type { WebContainerProcess } from '@webcontainer/api';

export const TerminalPanel = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const terminalRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const processRef = useRef<WebContainerProcess | null>(null);
  const writerRef = useRef<WritableStreamDefaultWriter<string> | null>(null);
  const initializedRef = useRef(false);

  const initTerminal = useCallback(async () => {
    if (initializedRef.current || !containerRef.current) return;
    initializedRef.current = true;

    // Create xterm instance
    const term = new Terminal({
      cursorBlink: true,
      fontFamily: "'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
      fontSize: 14,
      lineHeight: 1.4,
      scrollback: 5000,
      theme: {
        background: '#1e1e1e',
        foreground: '#e5e5e5',
        cursor: '#aeafad',
        selectionBackground: '#264f78',
        black: '#1e1e1e',
        red: '#f44747',
        green: '#6a9955',
        yellow: '#dcdcaa',
        blue: '#569cd6',
        magenta: '#c586c0',
        cyan: '#4ec9b0',
        white: '#e5e5e5',
        brightBlack: '#808080',
        brightRed: '#f44747',
        brightGreen: '#6a9955',
        brightYellow: '#dcdcaa',
        brightBlue: '#569cd6',
        brightMagenta: '#c586c0',
        brightCyan: '#4ec9b0',
        brightWhite: '#ffffff',
      },
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(containerRef.current);

    // Small delay for DOM layout to settle before fitting
    requestAnimationFrame(() => {
      try {
        fitAddon.fit();
      } catch {
        // ignore fit errors during initial mount
      }
    });

    terminalRef.current = term;
    fitAddonRef.current = fitAddon;

    term.writeln('\x1b[1;34m⏳ Booting WebContainer shell...\x1b[0m');

    try {
      const wc = await bootWebContainer();

      // Spawn jsh (the built-in shell)
      const process = await wc.spawn('jsh', {
        terminal: {
          cols: term.cols,
          rows: term.rows,
        },
      });

      processRef.current = process;

      // Pipe PTY output → xterm
      process.output.pipeTo(
        new WritableStream({
          write(data) {
            term.write(data);
          },
        })
      );

      // Pipe xterm keystrokes → PTY input
      const writer = process.input.getWriter();
      writerRef.current = writer;

      term.onData((data) => {
        writer.write(data);
      });

      // Handle shell exit
      process.exit.then((code) => {
        term.writeln(`\r\n\x1b[1;33m⚠ Shell exited with code ${code}\x1b[0m`);
      });

    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      term.writeln(`\x1b[1;31m✗ Failed to start shell: ${msg}\x1b[0m`);
      term.writeln('\x1b[90mWebContainer may not be supported in this environment.\x1b[0m');
    }
  }, []);

  // Mount terminal
  useEffect(() => {
    initTerminal();

    return () => {
      // Cleanup on unmount
      writerRef.current?.close().catch(() => {});
      processRef.current?.kill();
      terminalRef.current?.dispose();
      terminalRef.current = null;
      fitAddonRef.current = null;
      processRef.current = null;
      writerRef.current = null;
      initializedRef.current = false;
    };
  }, [initTerminal]);

  // Handle resize when panel changes size
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      try {
        fitAddonRef.current?.fit();

        // Notify WebContainer process of new dimensions
        const term = terminalRef.current;
        const process = processRef.current;
        if (term && process) {
          process.resize({
            cols: term.cols,
            rows: term.rows,
          });
        }
      } catch {
        // ignore resize errors
      }
    });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div className="h-full flex flex-col bg-editor-bg border-t border-border">
      <div
        ref={containerRef}
        className="flex-1 overflow-hidden"
        style={{ padding: '4px 0 0 4px' }}
      />
    </div>
  );
};
