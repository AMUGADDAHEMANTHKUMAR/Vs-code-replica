# How to Wire Pyodide into Your CodeCanvas IDE

## Files Added (drop these into your project)

```
src/
├── runtime/
│   └── usePyodide.ts          ← Pyodide hook (handles loading + execution)
├── components/
│   ├── PythonOutputPanel.tsx  ← Terminal + matplotlib figure display
│   └── RunButton.tsx          ← Smart run button (Python-aware)
```

---

## Step 1 — Find your main IDE page (likely `src/pages/Index.tsx` or similar)

Look for where the **"Run Python"** button is rendered. It probably looks like:

```tsx
<button onClick={handleRun}>Run Python</button>
```

---

## Step 2 — Add state to your IDE page

At the top of your IDE component, add:

```tsx
import { useState, useRef } from "react";
import { usePyodide, type RunResult } from "@/runtime/usePyodide";
import { PythonOutputPanel } from "@/components/PythonOutputPanel";
import { RunButton } from "@/components/RunButton";

// Inside your component:
const [pyResult, setPyResult] = useState<RunResult | null>(null);
const [isRunning, setIsRunning] = useState(false);
const editorRef = useRef(null);  // attach to Monaco editor

const { ready: pyodideReady, loading: pyodideLoading } = usePyodide();
```

---

## Step 3 — Attach ref to Monaco Editor

Find your `<Editor>` component and add `onMount`:

```tsx
<Editor
  onMount={(editor) => { editorRef.current = editor; }}
  // ... your existing props
/>
```

---

## Step 4 — Replace your Run button

Find your existing Run button and replace it with:

```tsx
<RunButton
  language={activeLanguage}   // e.g. "python" — whatever you detect from filename
  getCode={() => editorRef.current?.getValue() ?? ""}
  onResult={setPyResult}
  onRunningChange={setIsRunning}
/>
```

---

## Step 5 — Add the output panel

Find where your terminal panel is rendered. **Replace** the terminal div or add below it:

```tsx
{/* Python output panel — shows terminal output + matplotlib figures */}
<PythonOutputPanel
  result={pyResult}
  isRunning={isRunning}
  pyodideLoading={pyodideLoading}
  pyodideReady={pyodideReady}
/>
```

---

## Step 6 — Test it

1. Run `npm run dev`
2. Open `localhost:8080`
3. Click **Run Python**
4. First run: wait ~10 seconds for Pyodide to download (~20MB, cached after)
5. Subsequent runs: instant

---

## What Works After This Fix

| Feature | Status |
|---|---|
| `print("hello")` | ✅ Output in terminal |
| `import numpy, pandas, scipy` | ✅ Auto-installed |
| `matplotlib.pyplot` + `plt.show()` | ✅ Renders PNG inline below terminal |
| Download plot as PNG | ✅ Hover figure → click ↓ |
| Error messages with traceback | ✅ Shown in red in terminal |
| Multiple `plt.show()` calls | ✅ Each renders as separate figure |

---

## If You Share Your IDE Source Files

If you paste or upload your actual `src/pages/Index.tsx` (or wherever the IDE is), 
I can write the **exact diff** — no guessing needed.
