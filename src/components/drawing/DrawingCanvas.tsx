import { useEffect, useRef, useState, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import {
  Pencil, Highlighter, Minus, ArrowRight, Square, Circle,
  Eraser, Undo2, Redo2, Trash2, Download, X, Pen
} from 'lucide-react';

interface Point { x: number; y: number; }
interface Stroke {
  tool: string; color: string; size: number; opacity: number;
  points: Point[];    // pencil/highlighter/eraser = all points; shapes = [start, end]
}

// ─── Paint a single committed stroke onto a ctx ──────────────────────────────
function paintStroke(ctx: CanvasRenderingContext2D, s: Stroke) {
  if (s.points.length < 2) return;
  ctx.save();
  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = s.opacity / 100;
  ctx.globalCompositeOperation = 'source-over';

  if (s.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
    ctx.lineWidth = s.size * 4;
    ctx.beginPath();
    ctx.moveTo(s.points[0].x, s.points[0].y);
    for (const p of s.points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();

  } else if (s.tool === 'pencil') {
    ctx.beginPath();
    ctx.moveTo(s.points[0].x, s.points[0].y);
    for (const p of s.points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();

  } else if (s.tool === 'highlighter') {
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = s.size * 4;
    ctx.beginPath();
    ctx.moveTo(s.points[0].x, s.points[0].y);
    for (const p of s.points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.stroke();

  } else if (s.tool === 'line') {
    const [a, b] = [s.points[0], s.points[s.points.length - 1]];
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

  } else if (s.tool === 'arrow') {
    const [a, b] = [s.points[0], s.points[s.points.length - 1]];
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const headLen = Math.max(15, s.size * 4);
    // Shaft
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    // Arrowhead
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - headLen * Math.cos(angle - Math.PI / 6), b.y - headLen * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - headLen * Math.cos(angle + Math.PI / 6), b.y - headLen * Math.sin(angle + Math.PI / 6));
    ctx.stroke();

  } else if (s.tool === 'rectangle') {
    const [a, b] = [s.points[0], s.points[s.points.length - 1]];
    ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);

  } else if (s.tool === 'circle') {
    const [a, b] = [s.points[0], s.points[s.points.length - 1]];
    const rx = Math.abs(b.x - a.x) / 2;
    const ry = Math.abs(b.y - a.y) / 2;
    const cx = a.x + (b.x - a.x) / 2;
    const cy = a.y + (b.y - a.y) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

// ─── DrawingCanvas ────────────────────────────────────────────────────────────
export const DrawingCanvas = () => {
  const { isDrawingMode, drawingTool } = useEditorStore();
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  // Two layers: committed strokes + live preview canvas
  const liveRef     = useRef<HTMLCanvasElement>(null);
  const strokesRef  = useRef<Stroke[]>([]);
  const redoRef     = useRef<Stroke[]>([]);
  const currentRef  = useRef<Stroke | null>(null);
  const isDownRef   = useRef(false);
  const [, forceUpdate] = useState(0);

  // Resize both canvases
  useEffect(() => {
    const resize = () => {
      [canvasRef, liveRef].forEach(ref => {
        const c = ref.current; if (!c) return;
        const tmp = document.createElement('canvas');
        tmp.width = c.width; tmp.height = c.height;
        tmp.getContext('2d')?.drawImage(c, 0, 0);
        c.width  = window.innerWidth;
        c.height = window.innerHeight;
        c.getContext('2d')?.drawImage(tmp, 0, 0);
      });
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  // Redraw all committed strokes on the base canvas
  const redrawBase = useCallback((strokes: Stroke[]) => {
    const c = canvasRef.current; const ctx = c?.getContext('2d');
    if (!ctx || !c) return;
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of strokes) paintStroke(ctx, s);
  }, []);

  // Draw live preview (shapes only) on the top canvas
  const drawLive = useCallback((stroke: Stroke | null) => {
    const c = liveRef.current; const ctx = c?.getContext('2d');
    if (!ctx || !c) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (stroke) paintStroke(ctx, stroke);
  }, []);

  const getPos = (e: MouseEvent | TouchEvent): Point => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    if ('touches' in e) return { x: e.touches[0].clientX - r.left, y: e.touches[0].clientY - r.top };
    return { x: (e as MouseEvent).clientX - r.left, y: (e as MouseEvent).clientY - r.top };
  };

  const isFreehand = (tool: string) => ['pencil','highlighter','eraser'].includes(tool);

  useEffect(() => {
    const live = liveRef.current;
    if (!live) return;

    const onDown = (e: MouseEvent | TouchEvent) => {
      if (!isDrawingMode) return;
      e.preventDefault();
      isDownRef.current = true;
      const tool = useEditorStore.getState().drawingTool;
      currentRef.current = {
        tool: tool.type, color: tool.color,
        size: tool.size, opacity: tool.opacity,
        points: [getPos(e)],
      };
      redoRef.current = [];
    };

    const onMove = (e: MouseEvent | TouchEvent) => {
      if (!isDownRef.current || !currentRef.current) return;
      e.preventDefault();
      const pos = getPos(e);
      if (isFreehand(currentRef.current.tool)) {
        // Freehand: accumulate ALL points, paint on base canvas directly
        currentRef.current = { ...currentRef.current, points: [...currentRef.current.points, pos] };
        const ctx = canvasRef.current?.getContext('2d');
        if (ctx) {
          redrawBase(strokesRef.current);
          paintStroke(ctx, currentRef.current);
        }
      } else {
        // Shape tools: only track [start, current] and paint on live canvas
        currentRef.current = { ...currentRef.current, points: [currentRef.current.points[0], pos] };
        redrawBase(strokesRef.current);   // keep committed strokes visible
        drawLive(currentRef.current);     // preview on top layer
      }
    };

    const onUp = () => {
      if (!isDownRef.current || !currentRef.current) return;
      isDownRef.current = false;
      // Commit stroke
      if (currentRef.current.points.length > 1) {
        strokesRef.current = [...strokesRef.current, currentRef.current];
        redrawBase(strokesRef.current);
      }
      drawLive(null);   // clear live preview
      currentRef.current = null;
      forceUpdate(n => n + 1);
    };

    live.addEventListener('mousedown', onDown);
    live.addEventListener('mousemove', onMove);
    live.addEventListener('mouseup',   onUp);
    live.addEventListener('mouseleave',onUp);
    live.addEventListener('touchstart', onDown, { passive: false });
    live.addEventListener('touchmove',  onMove, { passive: false });
    live.addEventListener('touchend',   onUp);
    return () => {
      live.removeEventListener('mousedown', onDown);
      live.removeEventListener('mousemove', onMove);
      live.removeEventListener('mouseup',   onUp);
      live.removeEventListener('mouseleave',onUp);
      live.removeEventListener('touchstart', onDown);
      live.removeEventListener('touchmove',  onMove);
      live.removeEventListener('touchend',   onUp);
    };
  }, [isDrawingMode, redrawBase, drawLive]);

  // Expose global helpers
  useEffect(() => {
    (window as any).__drawingClearAll = () => {
      strokesRef.current = []; redoRef.current = [];
      const c = canvasRef.current;
      if (c) c.getContext('2d')?.clearRect(0, 0, c.width, c.height);
      const l = liveRef.current;
      if (l) l.getContext('2d')?.clearRect(0, 0, l.width, l.height);
      forceUpdate(n => n + 1);
    };
    (window as any).__drawingUndo = () => {
      if (!strokesRef.current.length) return;
      redoRef.current = [...redoRef.current, strokesRef.current[strokesRef.current.length - 1]];
      strokesRef.current = strokesRef.current.slice(0, -1);
      redrawBase(strokesRef.current);
      forceUpdate(n => n + 1);
    };
    (window as any).__drawingRedo = () => {
      if (!redoRef.current.length) return;
      strokesRef.current = [...strokesRef.current, redoRef.current[redoRef.current.length - 1]];
      redoRef.current = redoRef.current.slice(0, -1);
      redrawBase(strokesRef.current);
      forceUpdate(n => n + 1);
    };
    (window as any).__drawingDownload = () => {
      // Merge both canvases for download
      const base = canvasRef.current; const top = liveRef.current;
      if (!base) return;
      const merged = document.createElement('canvas');
      merged.width = base.width; merged.height = base.height;
      const ctx = merged.getContext('2d')!;
      ctx.drawImage(base, 0, 0);
      if (top) ctx.drawImage(top, 0, 0);
      const a = document.createElement('a');
      a.download = 'drawing.png'; a.href = merged.toDataURL(); a.click();
    };
  });

  const cursor = !isDrawingMode ? 'default'
    : drawingTool.type === 'eraser' ? 'cell' : 'crosshair';

  return (
    <>
      {/* Bottom layer: committed strokes */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-40"
        style={{ pointerEvents: 'none', touchAction: 'none' }}
      />
      {/* Top layer: live shape preview + event capture */}
      <canvas
        ref={liveRef}
        className="fixed inset-0 z-41"
        style={{
          cursor,
          pointerEvents: isDrawingMode ? 'all' : 'none',
          touchAction: 'none',
          // z-index as inline style since Tailwind z-41 may not exist
          zIndex: 41,
          position: 'fixed', inset: 0,
        }}
      />
    </>
  );
};

// ─── DrawingButton ────────────────────────────────────────────────────────────
export const DrawingButton = () => {
  const { isDrawingMode, toggleDrawingMode, drawingTool, setDrawingTool } = useEditorStore();
  const [showPanel, setShowPanel] = useState(false);

  const COLORS = ['#3b82f6','#ef4444','#22c55e','#eab308','#ec4899','#06b6d4','#ffffff','#f97316'];
  const tools = [
    { id: 'pencil',      Icon: Pencil,      label: 'Pencil' },
    { id: 'highlighter', Icon: Highlighter, label: 'Highlight' },
    { id: 'line',        Icon: Minus,       label: 'Line' },
    { id: 'arrow',       Icon: ArrowRight,  label: 'Arrow' },
    { id: 'rectangle',   Icon: Square,      label: 'Rectangle' },
    { id: 'circle',      Icon: Circle,      label: 'Circle' },
    { id: 'eraser',      Icon: Eraser,      label: 'Eraser' },
  ];

  const handleFAB = () => {
    if (isDrawingMode) { toggleDrawingMode(); setShowPanel(false); }
    else               { toggleDrawingMode(); setShowPanel(true); }
  };

  return (
    <>
      {/* Floating panel */}
      {isDrawingMode && showPanel && (
        <div
          className="fixed bottom-16 right-4 rounded-xl shadow-2xl border border-border overflow-hidden"
          style={{ background: 'hsl(var(--sidebar-bg, 220 15% 12%))', minWidth: 230, zIndex: 60 }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-border">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Pen size={12} /> Draw Mode ON
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => (window as any).__drawingClearAll?.()}
                className="flex items-center gap-1 px-2 py-0.5 rounded text-xs text-red-400 hover:bg-red-500/20 transition-colors"
              >
                <Trash2 size={11} /> Clear All
              </button>
              <button onClick={() => setShowPanel(false)}
                className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
                <X size={12} />
              </button>
            </div>
          </div>

          {/* Tools */}
          <div className="flex gap-1 p-2 border-b border-border">
            {tools.map(({ id, Icon, label }) => (
              <button key={id} onClick={() => setDrawingTool({ type: id as any })} title={label}
                className={`w-7 h-7 flex items-center justify-center rounded transition-colors
                  ${drawingTool.type === id
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`}>
                <Icon size={14} />
              </button>
            ))}
          </div>

          {/* Colors */}
          <div className="flex gap-1.5 p-2 border-b border-border flex-wrap">
            {COLORS.map(color => (
              <button key={color} onClick={() => setDrawingTool({ color })} title={color}
                className={`w-5 h-5 rounded-full transition-transform hover:scale-110
                  ${drawingTool.color === color ? 'ring-2 ring-primary ring-offset-1 ring-offset-background scale-110' : ''}`}
                style={{ background: color, border: color === '#ffffff' ? '1px solid #555' : 'none' }} />
            ))}
          </div>

          {/* Sliders */}
          <div className="px-3 py-2 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground w-12">Size</span>
              <input type="range" min={1} max={20} value={drawingTool.size}
                onChange={e => setDrawingTool({ size: Number(e.target.value) })}
                className="flex-1 h-1 accent-primary" />
              <span className="text-xs text-muted-foreground w-6 text-right">{drawingTool.size}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground w-12">Opacity</span>
              <input type="range" min={10} max={100} value={drawingTool.opacity}
                onChange={e => setDrawingTool({ opacity: Number(e.target.value) })}
                className="flex-1 h-1 accent-primary" />
              <span className="text-xs text-muted-foreground w-6 text-right">{drawingTool.opacity}%</span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-1 px-3 pb-2">
            <button onClick={() => (window as any).__drawingUndo?.()}
              className="flex-1 flex items-center justify-center gap-1 py-1 rounded text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
              <Undo2 size={12} /> Undo
            </button>
            <button onClick={() => (window as any).__drawingRedo?.()}
              className="flex-1 flex items-center justify-center gap-1 py-1 rounded text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
              <Redo2 size={12} /> Redo
            </button>
            <button onClick={() => (window as any).__drawingDownload?.()}
              className="flex-1 flex items-center justify-center gap-1 py-1 rounded text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
              <Download size={12} /> Save
            </button>
          </div>
        </div>
      )}

      {/* Show tools when panel hidden */}
      {isDrawingMode && !showPanel && (
        <button onClick={() => setShowPanel(true)}
          className="fixed bottom-16 right-4 px-3 py-1 rounded text-xs bg-secondary text-muted-foreground hover:text-foreground border border-border shadow transition-colors"
          style={{ zIndex: 60 }}>
          Tools
        </button>
      )}

      {/* FAB */}
      <button onClick={handleFAB}
        title={isDrawingMode ? 'Exit drawing mode' : 'Enter drawing mode'}
        className={`fixed bottom-4 right-4 w-11 h-11 rounded-full shadow-lg flex items-center justify-center transition-all
          ${isDrawingMode
            ? 'bg-red-500 hover:bg-red-600 text-white ring-4 ring-red-400/30'
            : 'bg-primary hover:bg-primary/90 text-primary-foreground'}`}
        style={{ zIndex: 60 }}>
        {isDrawingMode ? <X size={18} /> : <Pen size={18} />}
      </button>
    </>
  );
};
