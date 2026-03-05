// import { useEffect, useRef, useState, useCallback } from 'react';
// import { useEditorStore } from '@/store/editorStore';
// import { X, RefreshCw, ExternalLink, Loader2 } from 'lucide-react';

// export const LivePreview = () => {
//   const { togglePreview, serverUrl, runnerStatus, pythonPlotUrl, tabs, activeTabId } = useEditorStore();
//   const iframeRef = useRef<HTMLIFrameElement>(null);
//   const [blobUrl, setBlobUrl] = useState<string | null>(null);

//   const isLoading = runnerStatus === 'installing' || runnerStatus === 'starting' || runnerStatus === 'booting';
//   const hasServer = runnerStatus === 'running' && !!serverUrl;
//   const hasPlot = !!pythonPlotUrl;

//   const activeTab = tabs.find(t => t.id === activeTabId);
//   const lang = activeTab?.language;
//   const isPreviewable = lang === 'html' || lang === 'javascript' || lang === 'typescript' || lang === 'css' || lang === 'markdown' || lang === 'json' || lang === 'xml' || lang === 'yaml';

//   // ── Build blob URL from current file content ──────────────────────────────
//   const buildAndLoadPreview = useCallback(() => {
//     if (!iframeRef.current || !activeTab || hasServer) return;

//     let doc = '';

//     if (lang === 'html') {
//       doc = activeTab.content;

//       // Fix 1: Replace Tailwind play CDN with proper CDN that works in blob/iframe context
//       doc = doc.replace(
//         'https://cdn.tailwindcss.com',
//         'https://cdnjs.cloudflare.com/ajax/libs/tailwindcss/2.2.19/tailwind.min.css'
//       );
//       // If it was a <script> tag for tailwind, convert to <link>
//       doc = doc.replace(
//         /<script src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/tailwindcss\/2\.2\.19\/tailwind\.min\.css"><\/script>/g,
//         '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/tailwindcss/2.2.19/tailwind.min.css">'
//       );

//       // Fix 2: Ensure viewport meta
//       if (!doc.includes('name="viewport"')) {
//         doc = doc.replace('<head>', '<head>\n<meta name="viewport" content="width=device-width, initial-scale=1.0">');
//       }
//     } else if (lang === 'javascript' || lang === 'typescript') {
//       doc = `<!DOCTYPE html>
// <html>
// <head>
//   <meta charset="UTF-8"/>
//   <meta name="viewport" content="width=device-width, initial-scale=1.0">
//   <style>
//     body{background:#0d1117;color:#e6edf3;font-family:monospace;font-size:13px;padding:16px;margin:0}
//     .line{padding:3px 0;border-bottom:1px solid #21262d}
//     .log{color:#e6edf3} .error{color:#f85149} .warn{color:#d29922} .info{color:#58a6ff}
//     h4{color:#8b949e;font-size:11px;margin:0 0 8px;text-transform:uppercase;letter-spacing:1px}
//   </style>
// </head>
// <body>
//   <h4>▶ Console Output</h4>
//   <div id="out"></div>
//   <script>
//     const out = document.getElementById('out');
//     const _log = (type, ...args) => {
//       const d = document.createElement('div');
//       d.className = 'line ' + type;
//       d.textContent = args.map(a => typeof a === 'object' ? JSON.stringify(a,null,2) : String(a)).join(' ');
//       out.appendChild(d);
//     };
//     window.console = {
//       log: (...a) => _log('log', ...a),
//       error: (...a) => _log('error', ...a),
//       warn: (...a) => _log('warn', ...a),
//       info: (...a) => _log('info', ...a),
//     };
//     window.onerror = (msg, src, line) => { _log('error', 'Error: ' + msg + ' (line ' + line + ')'); return true; };
//     try { ${activeTab.content} } catch(e) { _log('error', e.message); }
//   </script>
// </body>
// </html>`;
//     } else if (lang === 'css') {
//       doc = `<!DOCTYPE html>
// <html>
// <head>
//   <meta charset="UTF-8"/>
//   <style>${activeTab.content}</style>
// </head>
// <body>
//   <h1>Heading 1</h1><h2>Heading 2</h2>
//   <p>A <strong>paragraph</strong> with <em>italic</em> and <a href="#">link</a>.</p>
//   <ul><li>Item one</li><li>Item two</li></ul>
//   <button>Button</button>
//   <input type="text" placeholder="Input" />
// </body>
// </html>`;
//     }

//     if (lang === 'markdown') {
//       let md = activeTab.content
//         .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
//       md = md.replace(/^### (.+)$/gm,'<h3>$1</h3>');
//       md = md.replace(/^## (.+)$/gm,'<h2>$1</h2>');
//       md = md.replace(/^# (.+)$/gm,'<h1>$1</h1>');
//       md = md.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
//       md = md.replace(/\*(.+?)\*/g,'<em>$1</em>');
//       md = md.replace(/`([^`]+)`/g,'<code>$1</code>');
//       md = md.replace(/```[\w]*\n([\s\S]*?)```/gm,'<pre><code>$1</code></pre>');
//       md = md.replace(/^- (.+)$/gm,'<li>$1</li>');
//       md = md.replace(/^\d+\. (.+)$/gm,'<li>$1</li>');
//       md = md.replace(/^&gt; (.+)$/gm,'<blockquote>$1</blockquote>');
//       md = md.replace(/^---$/gm,'<hr>');
//       md = md.replace(/\[(.+?)\]\((.+?)\)/g,'<a href="$2" target="_blank">$1</a>');
//       md = md.replace(/^\| (.+)$/gm,(m:string) => {
//         if(m.match(/^\|[\s-|]+$/)) return '';
//         const cells = m.split('|').filter((_:string,i:number,a:string[])=>i>0&&i<a.length-1);
//         return '<tr>'+cells.map((c:string)=>`<td>${c.trim()}</td>`).join('')+'</tr>';
//       });
//       md = md.replace(/(<tr>.*<\/tr>\n?)+/gs,(t:string)=>`<table>${t}</table>`);
//       md = md.replace(/\n\n/g,'</p><p>');
//       doc = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
// <style>body{font-family:sans-serif;background:#0d1117;color:#e6edf3;padding:2rem;line-height:1.7;max-width:800px;margin:0 auto}
// h1{color:#58a6ff;border-bottom:1px solid #30363d;padding-bottom:.5rem}h2{color:#3fb950}h3{color:#d29922}
// a{color:#58a6ff}blockquote{border-left:4px solid #58a6ff;padding:.5rem 1rem;background:#161b22;border-radius:0 6px 6px 0;color:#8b949e}
// code{background:#161b22;color:#f0883e;padding:2px 6px;border-radius:4px;font-family:monospace}
// pre{background:#161b22;border:1px solid #30363d;border-radius:6px;padding:1rem;overflow-x:auto}
// pre code{background:none;color:#3fb950;padding:0}table{border-collapse:collapse;width:100%}
// td,th{border:1px solid #30363d;padding:.5rem 1rem}tr:nth-child(even){background:#161b22}
// li{padding:2px 0}hr{border-color:#30363d}</style></head>
// <body><p>${md}</p></body></html>`;
//     }

//     else if (lang === 'json') {
//       let formatted = '', isValid = true, errMsg = '';
//       try { formatted = JSON.stringify(JSON.parse(activeTab.content), null, 2); }
//       catch(e:any) { isValid = false; errMsg = e.message; }
//       const highlighted = isValid ? formatted
//         .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
//         .replace(/"(\w+)":/g,'<span style="color:#79c0ff">"$1"</span>:')
//         .replace(/: "([^"]*)"/g,': <span style="color:#a5d6ff">"$1"</span>')
//         .replace(/: (\d+\.?\d*)/g,': <span style="color:#f0883e">$1</span>')
//         .replace(/: (true|false)/g,': <span style="color:#ff7b72">$1</span>')
//         .replace(/: (null)/g,': <span style="color:#8b949e">$1</span>') : errMsg;
//       doc = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
// <style>body{font-family:monospace;background:#0d1117;color:#e6edf3;padding:1rem;margin:0}
// .status{padding:.5rem 1rem;border-radius:6px;margin-bottom:1rem;font-family:sans-serif}
// .ok{background:#1a4731;color:#3fb950;border:1px solid #238636}.err{background:#3d1a1a;color:#f85149;border:1px solid #da3633}
// pre{background:#161b22;border:1px solid #30363d;border-radius:6px;padding:1rem;white-space:pre-wrap}</style></head>
// <body><div class="status ${isValid?'ok':'err'}">${isValid?'✅ Valid JSON':'❌ Invalid JSON: '+errMsg}</div>
// <pre>${highlighted}</pre></body></html>`;
//     }

//     else if (lang === 'xml') {
//       let isValid = true, errMsg = '';
//       try {
//         const p = new DOMParser();
//         const d = p.parseFromString(activeTab.content, 'text/xml');
//         const e = d.querySelector('parsererror');
//         if (e) { isValid = false; errMsg = e.textContent || 'Parse error'; }
//       } catch(e: any) { isValid = false; errMsg = String(e); }

//       // Escape HTML chars first
//       const esc = activeTab.content
//         .replace(/&/g, '&amp;')
//         .replace(/</g, '&lt;')
//         .replace(/>/g, '&gt;')
//         .replace(/"/g, '&quot;');

//       // Highlight using a safe approach: build spans without conflicting quotes
//       const TAG = 'color:#7ee787';
//       const ATTR = 'color:#79c0ff';
//       const VAL = 'color:#a5d6ff';
//       const CMNT = 'color:#8b949e';

//       const highlighted = esc
//         // XML comments
//         .replace(/(&lt;!--[\s\S]*?--&gt;)/g, `<span style="${CMNT}">$1</span>`)
//         // closing tags: &lt;/tagname&gt;
//         .replace(/(&lt;\/)(\w[\w:-]*)/g, `$1<span style="${TAG}">$2</span>`)
//         // opening tags: &lt;tagname
//         .replace(/(&lt;\??)(\w[\w:-]*)/g, `$1<span style="${TAG}">$2</span>`)
//         // attribute names: name=
//         .replace(/\s(\w[\w:-]*)=/g, ` <span style="${ATTR}">$1</span>=`)
//         // attribute values: &quot;value&quot;
//         .replace(/&quot;([^&]*)&quot;/g, `&quot;<span style="${VAL}">$1</span>&quot;`);

//       const statusClass = isValid ? 'ok' : 'err';
//       const statusText = isValid ? '✅ Valid XML' : '❌ Invalid XML: ' + errMsg;
//       doc = '<!DOCTYPE html><html><head><meta charset="UTF-8"/>'
//         + '<style>'
//         + 'body{font-family:monospace;background:#0d1117;color:#e6edf3;padding:1rem;margin:0;}'
//         + '.status{padding:.5rem 1rem;border-radius:6px;margin-bottom:1rem;font-family:sans-serif;}'
//         + '.ok{background:#1a4731;color:#3fb950;border:1px solid #238636;}'
//         + '.err{background:#3d1a1a;color:#f85149;border:1px solid #da3633;}'
//         + 'pre{background:#161b22;border:1px solid #30363d;border-radius:6px;padding:1rem;white-space:pre-wrap;overflow-x:auto;}'
//         + '</style></head><body>'
//         + '<div class="status ' + statusClass + '">' + statusText + '</div>'
//         + '<pre>' + highlighted + '</pre>'
//         + '</body></html>';
//     }

//     else if (lang === 'yaml') {
//       const lines = activeTab.content.split('\n').map((line:string) => {
//         const e = line.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
//         if(e.trim().startsWith('#')) return `<span style="color:#8b949e">${e}</span>`;
//         if(e.match(/^[\w-]+:/)) return e.replace(/^([\w-]+:)/,'<span style="color:#79c0ff">$1</span>');
//         if(e.match(/^\s+- /)) return e.replace(/- (.+)/,'- <span style="color:#a5d6ff">$1</span>');
//         return e;
//       });
//       doc = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
// <style>body{font-family:monospace;background:#0d1117;color:#e6edf3;padding:1rem;margin:0}
// .status{padding:.5rem 1rem;border-radius:6px;margin-bottom:1rem;font-family:sans-serif;background:#1a4731;color:#3fb950;border:1px solid #238636}
// pre{background:#161b22;border:1px solid #30363d;border-radius:6px;padding:1rem;white-space:pre-wrap}</style></head>
// <body><div class="status">✅ YAML</div><pre>${lines.join('\n')}</pre></body></html>`;
//     }

//     if (!doc) return;

//     // Revoke previous blob
//     if (blobUrl) URL.revokeObjectURL(blobUrl);

//     const blob = new Blob([doc], { type: 'text/html' });
//     const url = URL.createObjectURL(blob);
//     setBlobUrl(url);

//     // ✅ Directly set src — this always works regardless of when iframe mounts
//     iframeRef.current.src = url;

//   }, [activeTab?.content, activeTab?.id, lang, hasServer]);

//   // ── Re-run whenever content changes OR iframe mounts ─────────────────────
//   useEffect(() => {
//     buildAndLoadPreview();
//   }, [buildAndLoadPreview]);

//   // ── WebContainer server ───────────────────────────────────────────────────
//   useEffect(() => {
//     if (iframeRef.current && serverUrl) {
//       iframeRef.current.src = serverUrl;
//     }
//   }, [serverUrl]);

//   const handleRefresh = () => {
//     if (!iframeRef.current) return;
//     if (serverUrl) { iframeRef.current.src = serverUrl; return; }
//     buildAndLoadPreview();
//   };

//   const handleOpenInBrowser = () => {
//     if (serverUrl) { window.open(serverUrl, '_blank'); return; }
//     if (blobUrl) { window.open(blobUrl, '_blank'); return; }
//   };

//   const showEmpty = !hasServer && !isLoading && !hasPlot && !isPreviewable;

//   const previewTitle =
//     hasPlot ? '📊 Plot Output' :
//     lang === 'html' ? '🌐 HTML Preview' :
//     lang === 'javascript' || lang === 'typescript' ? '▶ JS Output' :
//     lang === 'css' ? '🎨 CSS Preview' :
//     lang === 'markdown' ? '📝 Markdown Preview' :
//     lang === 'json' ? '🔵 JSON Viewer' :
//     lang === 'xml' ? '🟠 XML Viewer' :
//     lang === 'yaml' ? '🟡 YAML Viewer' :
//     'Live Preview';

//   return (
//     <div className="h-full flex flex-col bg-editor-bg border-l border-border">
//       {/* Header */}
//       <div className="flex items-center justify-between px-3 py-1.5 bg-editor-titlebar border-b border-border">
//         <span className="text-sm font-medium">{previewTitle}</span>
//         <div className="flex items-center gap-1">
//           <button className="p-1 hover:bg-secondary rounded" onClick={handleRefresh} title="Refresh">
//             <RefreshCw className="w-4 h-4" />
//           </button>
//           <button
//             className="p-1 hover:bg-secondary rounded disabled:opacity-40"
//             onClick={handleOpenInBrowser}
//             disabled={!hasServer && !blobUrl}
//             title="Open in New Tab"
//           >
//             <ExternalLink className="w-4 h-4" />
//           </button>
//           <button className="p-1 hover:bg-secondary rounded" onClick={togglePreview} title="Close Preview">
//             <X className="w-4 h-4" />
//           </button>
//         </div>
//       </div>

//       {/* Body */}
//       <div className="flex-1 bg-background relative overflow-hidden">

//         {/* Python plot */}
//         {hasPlot && (
//           <div className="absolute inset-0 flex items-center justify-center p-4 z-10 bg-background">
//             <img src={pythonPlotUrl!} alt="Matplotlib Plot"
//               className="max-w-full max-h-full object-contain rounded border border-border" />
//           </div>
//         )}

//         {/* Loading */}
//         {isLoading && !hasPlot && (
//           <div className="absolute inset-0 flex flex-col items-center justify-center bg-background z-10 gap-3">
//             <Loader2 className="w-8 h-8 animate-spin text-primary" />
//             <span className="text-sm text-muted-foreground">
//               {runnerStatus === 'installing' ? 'Installing dependencies...' :
//                runnerStatus === 'starting' ? 'Starting dev server...' : 'Booting runtime...'}
//             </span>
//           </div>
//         )}

//         {/* Empty */}
//         {showEmpty && (
//           <div className="absolute inset-0 flex flex-col items-center justify-center bg-background z-10 gap-2 text-center px-6">
//             <span className="text-2xl">👁️</span>
//             <span className="text-sm text-muted-foreground">
//               Open an <strong>.html</strong>, <strong>.js</strong>, or <strong>.css</strong> file<br/>
//               to see a live preview here
//             </span>
//           </div>
//         )}

//         {/*
//           ✅ KEY FIX: No sandbox at all for inline previews.
//           sandbox blocks: camera, ES modules, WebGL workers, SharedArrayBuffer.
//           We only use sandbox for WebContainer server iframes.
//         */}
//         <iframe
//           ref={iframeRef}
//           className="w-full h-full border-0"
//           title="Live Preview"
//           allow="camera; microphone; accelerometer; gyroscope; fullscreen"
//           style={{ display: hasPlot ? 'none' : 'block' }}
//         />
//       </div>
//     </div>
//   );
// };

import { useEffect, useRef, useState, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { X, RefreshCw, ExternalLink, Loader2 } from 'lucide-react';

export const LivePreview = () => {
  const { togglePreview, serverUrl, runnerStatus, pythonPlotUrl, tabs, activeTabId } = useEditorStore();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  const isLoading = runnerStatus === 'installing' || runnerStatus === 'starting' || runnerStatus === 'booting';
  const hasServer = runnerStatus === 'running' && !!serverUrl;

  const activeTab = tabs.find(t => t.id === activeTabId);
  const lang = activeTab?.language;

  // ✅ FIX: Only show Python plot when the ACTIVE file is Python
  // When user switches to HTML/CSS/JS, clear the plot view and show file preview instead
  const hasPlot = !!pythonPlotUrl && lang === 'python';

  const isPreviewable = lang === 'html' || lang === 'javascript' || lang === 'typescript' || lang === 'css' || lang === 'markdown' || lang === 'json' || lang === 'xml' || lang === 'yaml';

  // ── Build blob URL from current file content ──────────────────────────────
  const buildAndLoadPreview = useCallback(() => {
    if (!iframeRef.current || !activeTab || hasServer) return;

    let doc = '';

    if (lang === 'html') {
      doc = activeTab.content;

      // Fix 1: Replace Tailwind play CDN with proper CDN that works in blob/iframe context
      doc = doc.replace(
        'https://cdn.tailwindcss.com',
        'https://cdnjs.cloudflare.com/ajax/libs/tailwindcss/2.2.19/tailwind.min.css'
      );
      // If it was a <script> tag for tailwind, convert to <link>
      doc = doc.replace(
        /<script src="https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/tailwindcss\/2\.2\.19\/tailwind\.min\.css"><\/script>/g,
        '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/tailwindcss/2.2.19/tailwind.min.css">'
      );

      // Fix 2: Ensure viewport meta
      if (!doc.includes('name="viewport"')) {
        doc = doc.replace('<head>', '<head>\n<meta name="viewport" content="width=device-width, initial-scale=1.0">');
      }
    } else if (lang === 'javascript' || lang === 'typescript') {
      doc = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body{background:#0d1117;color:#e6edf3;font-family:monospace;font-size:13px;padding:16px;margin:0}
    .line{padding:3px 0;border-bottom:1px solid #21262d}
    .log{color:#e6edf3} .error{color:#f85149} .warn{color:#d29922} .info{color:#58a6ff}
    h4{color:#8b949e;font-size:11px;margin:0 0 8px;text-transform:uppercase;letter-spacing:1px}
  </style>
</head>
<body>
  <h4>▶ Console Output</h4>
  <div id="out"></div>
  <script>
    const out = document.getElementById('out');
    const _log = (type, ...args) => {
      const d = document.createElement('div');
      d.className = 'line ' + type;
      d.textContent = args.map(a => typeof a === 'object' ? JSON.stringify(a,null,2) : String(a)).join(' ');
      out.appendChild(d);
    };
    window.console = {
      log: (...a) => _log('log', ...a),
      error: (...a) => _log('error', ...a),
      warn: (...a) => _log('warn', ...a),
      info: (...a) => _log('info', ...a),
    };
    window.onerror = (msg, src, line) => { _log('error', 'Error: ' + msg + ' (line ' + line + ')'); return true; };
    try { ${activeTab.content} } catch(e) { _log('error', e.message); }
  </script>
</body>
</html>`;
    } else if (lang === 'css') {
      doc = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <style>${activeTab.content}</style>
</head>
<body>
  <h1>Heading 1</h1><h2>Heading 2</h2>
  <p>A <strong>paragraph</strong> with <em>italic</em> and <a href="#">link</a>.</p>
  <ul><li>Item one</li><li>Item two</li></ul>
  <button>Button</button>
  <input type="text" placeholder="Input" />
</body>
</html>`;
    }

    if (lang === 'markdown') {
      let md = activeTab.content
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      md = md.replace(/^### (.+)$/gm,'<h3>$1</h3>');
      md = md.replace(/^## (.+)$/gm,'<h2>$1</h2>');
      md = md.replace(/^# (.+)$/gm,'<h1>$1</h1>');
      md = md.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
      md = md.replace(/\*(.+?)\*/g,'<em>$1</em>');
      md = md.replace(/`([^`]+)`/g,'<code>$1</code>');
      md = md.replace(/```[\w]*\n([\s\S]*?)```/gm,'<pre><code>$1</code></pre>');
      md = md.replace(/^- (.+)$/gm,'<li>$1</li>');
      md = md.replace(/^\d+\. (.+)$/gm,'<li>$1</li>');
      md = md.replace(/^&gt; (.+)$/gm,'<blockquote>$1</blockquote>');
      md = md.replace(/^---$/gm,'<hr>');
      md = md.replace(/\[(.+?)\]\((.+?)\)/g,'<a href="$2" target="_blank">$1</a>');
      md = md.replace(/^\| (.+)$/gm,(m:string) => {
        if(m.match(/^\|[\s-|]+$/)) return '';
        const cells = m.split('|').filter((_:string,i:number,a:string[])=>i>0&&i<a.length-1);
        return '<tr>'+cells.map((c:string)=>`<td>${c.trim()}</td>`).join('')+'</tr>';
      });
      md = md.replace(/(<tr>.*<\/tr>\n?)+/gs,(t:string)=>`<table>${t}</table>`);
      md = md.replace(/\n\n/g,'</p><p>');
      doc = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>body{font-family:sans-serif;background:#0d1117;color:#e6edf3;padding:2rem;line-height:1.7;max-width:800px;margin:0 auto}
h1{color:#58a6ff;border-bottom:1px solid #30363d;padding-bottom:.5rem}h2{color:#3fb950}h3{color:#d29922}
a{color:#58a6ff}blockquote{border-left:4px solid #58a6ff;padding:.5rem 1rem;background:#161b22;border-radius:0 6px 6px 0;color:#8b949e}
code{background:#161b22;color:#f0883e;padding:2px 6px;border-radius:4px;font-family:monospace}
pre{background:#161b22;border:1px solid #30363d;border-radius:6px;padding:1rem;overflow-x:auto}
pre code{background:none;color:#3fb950;padding:0}table{border-collapse:collapse;width:100%}
td,th{border:1px solid #30363d;padding:.5rem 1rem}tr:nth-child(even){background:#161b22}
li{padding:2px 0}hr{border-color:#30363d}</style></head>
<body><p>${md}</p></body></html>`;
    }

    else if (lang === 'json') {
      let formatted = '', isValid = true, errMsg = '';
      try { formatted = JSON.stringify(JSON.parse(activeTab.content), null, 2); }
      catch(e:any) { isValid = false; errMsg = e.message; }
      const highlighted = isValid ? formatted
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
        .replace(/"(\w+)":/g,'<span style="color:#79c0ff">"$1"</span>:')
        .replace(/: "([^"]*)"/g,': <span style="color:#a5d6ff">"$1"</span>')
        .replace(/: (\d+\.?\d*)/g,': <span style="color:#f0883e">$1</span>')
        .replace(/: (true|false)/g,': <span style="color:#ff7b72">$1</span>')
        .replace(/: (null)/g,': <span style="color:#8b949e">$1</span>') : errMsg;
      doc = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>body{font-family:monospace;background:#0d1117;color:#e6edf3;padding:1rem;margin:0}
.status{padding:.5rem 1rem;border-radius:6px;margin-bottom:1rem;font-family:sans-serif}
.ok{background:#1a4731;color:#3fb950;border:1px solid #238636}.err{background:#3d1a1a;color:#f85149;border:1px solid #da3633}
pre{background:#161b22;border:1px solid #30363d;border-radius:6px;padding:1rem;white-space:pre-wrap}</style></head>
<body><div class="status ${isValid?'ok':'err'}">${isValid?'✅ Valid JSON':'❌ Invalid JSON: '+errMsg}</div>
<pre>${highlighted}</pre></body></html>`;
    }

    else if (lang === 'xml') {
      let isValid = true, errMsg = '';
      try {
        const p = new DOMParser();
        const d = p.parseFromString(activeTab.content, 'text/xml');
        const e = d.querySelector('parsererror');
        if (e) { isValid = false; errMsg = e.textContent || 'Parse error'; }
      } catch(e: any) { isValid = false; errMsg = String(e); }

      // Escape HTML chars first
      const esc = activeTab.content
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

      // Highlight using a safe approach: build spans without conflicting quotes
      const TAG = 'color:#7ee787';
      const ATTR = 'color:#79c0ff';
      const VAL = 'color:#a5d6ff';
      const CMNT = 'color:#8b949e';

      const highlighted = esc
        // XML comments
        .replace(/(&lt;!--[\s\S]*?--&gt;)/g, `<span style="${CMNT}">$1</span>`)
        // closing tags: &lt;/tagname&gt;
        .replace(/(&lt;\/)(\w[\w:-]*)/g, `$1<span style="${TAG}">$2</span>`)
        // opening tags: &lt;tagname
        .replace(/(&lt;\??)(\w[\w:-]*)/g, `$1<span style="${TAG}">$2</span>`)
        // attribute names: name=
        .replace(/\s(\w[\w:-]*)=/g, ` <span style="${ATTR}">$1</span>=`)
        // attribute values: &quot;value&quot;
        .replace(/&quot;([^&]*)&quot;/g, `&quot;<span style="${VAL}">$1</span>&quot;`);

      const statusClass = isValid ? 'ok' : 'err';
      const statusText = isValid ? '✅ Valid XML' : '❌ Invalid XML: ' + errMsg;
      doc = '<!DOCTYPE html><html><head><meta charset="UTF-8"/>'
        + '<style>'
        + 'body{font-family:monospace;background:#0d1117;color:#e6edf3;padding:1rem;margin:0;}'
        + '.status{padding:.5rem 1rem;border-radius:6px;margin-bottom:1rem;font-family:sans-serif;}'
        + '.ok{background:#1a4731;color:#3fb950;border:1px solid #238636;}'
        + '.err{background:#3d1a1a;color:#f85149;border:1px solid #da3633;}'
        + 'pre{background:#161b22;border:1px solid #30363d;border-radius:6px;padding:1rem;white-space:pre-wrap;overflow-x:auto;}'
        + '</style></head><body>'
        + '<div class="status ' + statusClass + '">' + statusText + '</div>'
        + '<pre>' + highlighted + '</pre>'
        + '</body></html>';
    }

    else if (lang === 'yaml') {
      const lines = activeTab.content.split('\n').map((line:string) => {
        const e = line.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        if(e.trim().startsWith('#')) return `<span style="color:#8b949e">${e}</span>`;
        if(e.match(/^[\w-]+:/)) return e.replace(/^([\w-]+:)/,'<span style="color:#79c0ff">$1</span>');
        if(e.match(/^\s+- /)) return e.replace(/- (.+)/,'- <span style="color:#a5d6ff">$1</span>');
        return e;
      });
      doc = `<!DOCTYPE html><html><head><meta charset="UTF-8"/>
<style>body{font-family:monospace;background:#0d1117;color:#e6edf3;padding:1rem;margin:0}
.status{padding:.5rem 1rem;border-radius:6px;margin-bottom:1rem;font-family:sans-serif;background:#1a4731;color:#3fb950;border:1px solid #238636}
pre{background:#161b22;border:1px solid #30363d;border-radius:6px;padding:1rem;white-space:pre-wrap}</style></head>
<body><div class="status">✅ YAML</div><pre>${lines.join('\n')}</pre></body></html>`;
    }

    if (!doc) return;

    // Revoke previous blob
    if (blobUrl) URL.revokeObjectURL(blobUrl);

    const blob = new Blob([doc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);

    // ✅ Directly set src — this always works regardless of when iframe mounts
    iframeRef.current.src = url;

  }, [activeTab?.content, activeTab?.id, lang, hasServer]);

  // ── Re-run whenever content changes OR iframe mounts ─────────────────────
  useEffect(() => {
    buildAndLoadPreview();
  }, [buildAndLoadPreview]);

  // ── When switching FROM python TO html/js/css, force a fresh preview load ──
  // Without this, the iframe keeps showing a blank/stale state because
  // buildAndLoadPreview's deps haven't changed if content was already loaded
  useEffect(() => {
    if (isPreviewable && !hasPlot && iframeRef.current) {
      // Small delay to let React finish re-rendering before loading new content
      const timer = setTimeout(() => { buildAndLoadPreview(); }, 50);
      return () => clearTimeout(timer);
    }
  }, [lang, hasPlot]);  // re-run whenever active language changes

  // ── WebContainer server ───────────────────────────────────────────────────
  useEffect(() => {
    if (iframeRef.current && serverUrl) {
      iframeRef.current.src = serverUrl;
    }
  }, [serverUrl]);

  const handleRefresh = () => {
    if (!iframeRef.current) return;
    if (serverUrl) { iframeRef.current.src = serverUrl; return; }
    buildAndLoadPreview();
  };

  const handleOpenInBrowser = () => {
    if (serverUrl) { window.open(serverUrl, '_blank'); return; }
    if (blobUrl) { window.open(blobUrl, '_blank'); return; }
  };

  const showEmpty = !hasServer && !isLoading && !hasPlot && !isPreviewable;

  const previewTitle =
    hasPlot ? '📊 Plot Output' :
    lang === 'html' ? '🌐 HTML Preview' :
    lang === 'javascript' || lang === 'typescript' ? '▶ JS Output' :
    lang === 'css' ? '🎨 CSS Preview' :
    lang === 'markdown' ? '📝 Markdown Preview' :
    lang === 'json' ? '🔵 JSON Viewer' :
    lang === 'xml' ? '🟠 XML Viewer' :
    lang === 'yaml' ? '🟡 YAML Viewer' :
    'Live Preview';

  return (
    <div className="h-full flex flex-col bg-editor-bg border-l border-border">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-editor-titlebar border-b border-border">
        <span className="text-sm font-medium">{previewTitle}</span>
        <div className="flex items-center gap-1">
          <button className="p-1 hover:bg-secondary rounded" onClick={handleRefresh} title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            className="p-1 hover:bg-secondary rounded disabled:opacity-40"
            onClick={handleOpenInBrowser}
            disabled={!hasServer && !blobUrl}
            title="Open in New Tab"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
          <button className="p-1 hover:bg-secondary rounded" onClick={togglePreview} title="Close Preview">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 bg-background relative overflow-hidden">

        {/* Python plot */}
        {hasPlot && (
          <div className="absolute inset-0 flex items-center justify-center p-4 z-10 bg-background">
            <img src={pythonPlotUrl!} alt="Matplotlib Plot"
              className="max-w-full max-h-full object-contain rounded border border-border" />
          </div>
        )}

        {/* Loading */}
        {isLoading && !hasPlot && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background z-10 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">
              {runnerStatus === 'installing' ? 'Installing dependencies...' :
               runnerStatus === 'starting' ? 'Starting dev server...' : 'Booting runtime...'}
            </span>
          </div>
        )}

        {/* Empty */}
        {showEmpty && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background z-10 gap-2 text-center px-6">
            <span className="text-2xl">👁️</span>
            <span className="text-sm text-muted-foreground">
              Open an <strong>.html</strong>, <strong>.js</strong>, or <strong>.css</strong> file<br/>
              to see a live preview here
            </span>
          </div>
        )}

        {/*
          ✅ KEY FIX: No sandbox at all for inline previews.
          sandbox blocks: camera, ES modules, WebGL workers, SharedArrayBuffer.
          We only use sandbox for WebContainer server iframes.
        */}
        <iframe
          ref={iframeRef}
          className="w-full h-full border-0"
          title="Live Preview"
          allow="camera; microphone; accelerometer; gyroscope; fullscreen"
          style={{ display: hasPlot ? 'none' : 'block' }}
        />
      </div>
    </div>
  );
};

