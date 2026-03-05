// // ── C/C++ Runner — transpiles C/C++ to JS and executes in browser ─────────
// // No external dependencies. Handles the most common C/C++ patterns.

// function transpile(code: string): string {
//   let js = code;

//   // Remove preprocessor directives
//   js = js.replace(/#[^\n]*/g, '');

//   // Remove 'using namespace std;'
//   js = js.replace(/using\s+namespace\s+\w+\s*;/g, '');

//   // std:: prefix removal
//   js = js.replace(/std::/g, '');

//   // Fix sort(arr.begin(), arr.end()) → arr.sort((a,b)=>a-b)  BEFORE removing .begin/.end
//   js = js.replace(/sort\s*\(\s*(\w+)\.begin\s*\(\s*\)\s*,\s*\1\.end\s*\(\s*\)\s*\)/g, '$1.sort((a,b)=>a-b)');
//   js = js.replace(/sort\s*\(\s*(\w+)\.rbegin\s*\(\s*\)\s*,\s*\1\.rend\s*\(\s*\)\s*\)/g, '$1.sort((a,b)=>b-a)');

//   // C++ container methods → JS equivalents
//   js = js.replace(/\.begin\s*\(\s*\)/g, '');
//   js = js.replace(/\.end\s*\(\s*\)/g, '');
//   js = js.replace(/\.size\s*\(\s*\)/g, '.length');
//   js = js.replace(/\.push_back\s*\(/g, '.push(');
//   js = js.replace(/\.pop_back\s*\(\s*\)/g, '.pop()');
//   js = js.replace(/\.empty\s*\(\s*\)/g, '.length === 0');

//   // string.length() → string.length (JS property, not function)
//   js = js.replace(/\.length\s*\(\s*\)/g, '.length');
//   // string.size() → string.length
//   js = js.replace(/\.size\s*\(\s*\)/g, '.length');
//   // string.substr(pos, len) stays as is (JS has it too)
//   // string.find(x) stays as is
//   // string.at(i) stays as is

//   // Type declarations → let  (must come before function conversion)
//   const types = '(?:int|long|short|char|float|double|bool|unsigned|void|auto|string|size_t)';
  
//   // Function definitions: int foo(int x, int y) → function foo(x, y)
//   js = js.replace(
//     new RegExp(`${types}(?:\\s*\\*)?\\s+(\\w+)\\s*\\(([^)]*)\\)\\s*\\{`, 'g'),
//     (_m: string, name: string, params: string) => {
//       const cleanParams = params.split(',').map((p: string) => {
//         const parts = p.trim().split(/\s+/);
//         return parts[parts.length - 1].replace(/\*/g, '') || '';
//       }).filter(Boolean).join(', ');
//       return `function ${name}(${cleanParams}) {`;
//     }
//   );

//   // Variable declarations with initialization: int x = 5;
//   js = js.replace(new RegExp(`\\b${types}(?:\\s*\\*)?\\s+(\\w+)\\s*=`, 'g'), 'let $1 =');

//   // Variable declarations without initialization: int x;
//   js = js.replace(new RegExp(`\\b${types}(?:\\s*\\*)?\\s+(\\w+)\\s*;`, 'g'), 'let $1;');

//   // Array declarations: int arr[] = {1,2,3}  or  vector<int> v = {1,2,3}
//   js = js.replace(/vector\s*<[^>]+>\s*(\w+)\s*=/g, 'let $1 =');
//   js = js.replace(new RegExp(`\\b${types}\\s+(\\w+)\\s*\\[[^\\]]*\\]\\s*=`,'g'), 'let $1 =');
//   // Array init: int arr[] = {1,2,3} handled by specific regex below

//   // for (int i : arr) → for (let i of arr)
//   js = js.replace(/for\s*\(\s*(?:\w+\s+)?(\w+)\s*:\s*(\w+)\s*\)/g, 'for (let $1 of $2)');

//   // cout chains: cout << a << b << endl;
//   js = js.replace(/cout\s*((?:<<\s*(?:[^;{}\n])+)+)\s*;/g, (_m: string, chain: string) => {
//     const parts = chain.split('<<').map((s: string) => s.trim()).filter(Boolean);
//     const cleaned = parts.map((p: string) => p === 'endl' ? '"\\n"' : p);
//     return `__write(${cleaned.join(', ')});`;
//   });

//   // printf
//   js = js.replace(/printf\s*\(([^;]+)\)\s*;/g, '__printf($1);');

//   // cin >> x  →  (not supported, skip)
//   js = js.replace(/cin\s*>>[^;]+;/g, '/* cin not supported */');

//   // Remove leftover type keywords
//   js = js.replace(new RegExp(`\\b${types}\\s+`, 'g'), 'let ');
//   js = js.replace(/\blet\s+let\s+/g, 'let ');

//   // Wrap in runner
//   return `
//     const __lines = [];
//     function __write(...args) {
//       __lines.push(args.map(a => a === '\\n' ? '\\n' : String(a)).join(''));
//     }
//     function __printf(fmt, ...args) {
//       let i = 0, out = '';
//       for (let ci = 0; ci < fmt.length; ci++) {
//         if (fmt[ci] === '%' && ci+1 < fmt.length) {
//           ci++;
//           const v = args[i++];
//           if (fmt[ci] === 'd' || fmt[ci] === 'i') out += Math.trunc(Number(v));
//           else if (fmt[ci] === 'f') out += Number(v).toFixed(6);
//           else if (fmt[ci] === 's') out += String(v);
//           else if (fmt[ci] === 'c') out += String.fromCharCode(Number(v));
//           else if (fmt[ci] === '%') out += '%';
//           else out += '%' + fmt[ci];
//         } else out += fmt[ci];
//       }
//       __lines.push(out);
//     }
//     function sqrt(x){return Math.sqrt(x);}
//     function pow(x,y){return Math.pow(x,y);}
//     function abs(x){return Math.abs(x);}
//     function floor(x){return Math.floor(x);}
//     function ceil(x){return Math.ceil(x);}
//     function round(x){return Math.round(x);}
//     function sort(arr){return arr.sort((a,b)=>a-b);}
//     const INT_MAX=2147483647, INT_MIN=-2147483648;
//     ${js}
//     if(typeof main==='function') main();
//     return __lines.join('');
//   `;
// }

// export function runCpp(code: string): { stdout: string; error?: string } {
//   try {
//     const js = transpile(code);
//     // eslint-disable-next-line no-new-func
//     const result = new Function(js)();
//     return { stdout: result || '(no output)' };
//   } catch (e: any) {
//     return { stdout: '', error: `Error: ${e.message}` };
//   }
// }

// export function initCppRunner() {
//   (window as any).__runCpp = (code: string) => runCpp(code);
// }

// ── C/C++ → JS Transpiler — zero dependencies ────────────────────────────

function transpile(code: string): string {
  let js = code;

  // 1. Strip preprocessor lines and namespace
  js = js.replace(/#[^\n]*/g, '');
  js = js.replace(/using\s+namespace\s+\w+\s*;/g, '');
  js = js.replace(/std::/g, '');

  // 2. Container methods BEFORE type removal
  js = js.replace(/sort\s*\(\s*(\w+)\.begin\s*\(\s*\)\s*,\s*\1\.end\s*\(\s*\)\s*\)/g, '$1.sort((a,b)=>a-b)');
  js = js.replace(/sort\s*\(\s*(\w+)\.rbegin\s*\(\s*\)\s*,\s*\1\.rend\s*\(\s*\)\s*\)/g, '$1.sort((a,b)=>b-a)');
  js = js.replace(/\.push_back\s*\(/g, '.push(');
  js = js.replace(/\.pop_back\s*\(\s*\)/g, '.pop()');
  js = js.replace(/\.begin\s*\(\s*\)/g, '');
  js = js.replace(/\.end\s*\(\s*\)/g, '');
  js = js.replace(/\.size\s*\(\s*\)/g, '.length');
  js = js.replace(/\.length\s*\(\s*\)/g, '.length');
  js = js.replace(/\.empty\s*\(\s*\)/g, '.length===0');

  // 3. Convert printf BEFORE type stripping (preserves string contents)
  // Collect printf calls, replace with __printf(...)
  js = js.replace(/printf\s*\(/g, '__printf(');

  // 4. cout << a << b << endl;
  js = js.replace(/cout\s*((?:<<\s*(?:[^;\n])+)+?)\s*;/g, (_m: string, chain: string) => {
    const parts = chain.split('<<').map((s: string) => s.trim()).filter(Boolean);
    const cleaned = parts.map((p: string) => (p === 'endl' || p === '"\\n"') ? '"\\n"' : p);
    return `__write(${cleaned.join(', ')});`;
  });

  // 5. cin
  js = js.replace(/cin\s*>>[^;]+;/g, '');

  // 6. vector<T> var = {...}  and  int arr[] = {...}
  js = js.replace(/vector\s*<[^>]+>\s*(\w+)\s*=/g, 'let $1 =');
  js = js.replace(/(?:int|float|double|char)\s+(\w+)\s*\[[^\]]*\]\s*=/g, 'let $1 =');

  // 7. Only convert initializer-list braces that follow '=' (not function bodies)
  js = js.replace(/=\s*\{([^{}]*)\}/g, '= [$1]');

  // 8. for range-based loop
  js = js.replace(/for\s*\(\s*(?:const\s+)?(?:auto|int|float|double|char|string)\s*&?\s+(\w+)\s*:\s*(\w+)\s*\)/g, 'for (let $1 of $2)');

  // 9. Function definitions:  int foo(int x, float y) {
  const typeRx = '(?:int|long|short|char|float|double|bool|unsigned|void|auto|string|size_t)';
  js = js.replace(
    new RegExp(`${typeRx}(?:\\s*[*&])?\\s+(\\w+)\\s*\\(([^)]*)\\)\\s*\\{`, 'g'),
    (_m: string, name: string, params: string) => {
      const clean = params.split(',').map((p: string) => {
        const tok = p.trim().split(/\s+/);
        return tok[tok.length - 1].replace(/[*&]/g, '') || '';
      }).filter(Boolean).join(', ');
      return `function ${name}(${clean}) {`;
    }
  );

  // 10. Variable declarations
  js = js.replace(new RegExp(`\\b${typeRx}(?:\\s*[*&])?\\s+(\\w+)\\s*=`, 'g'), 'let $1 =');
  js = js.replace(new RegExp(`\\b${typeRx}(?:\\s*[*&])?\\s+(\\w+)\\s*;`, 'g'), 'let $1;');

  // 11. Remove stray type keywords left over
  js = js.replace(new RegExp(`\\b${typeRx}\\s+`, 'g'), '');
  js = js.replace(/\blet\s+let\s+/g, 'let ');

  // 12. Wrap and return
  return `
    const __out = [];
    function __write(...args) {
      __out.push(args.map(a => (a === undefined ? '' : String(a))).join(''));
    }
    function __printf(fmt, ...args) {
      let i = 0, out = '', f = String(fmt);
      for (let ci = 0; ci < f.length; ci++) {
        if (f[ci] === '%' && ci + 1 < f.length) {
          ci++;
          const v = args[i++];
          if (f[ci] === 'd' || f[ci] === 'i') out += Math.trunc(Number(v));
          else if (f[ci] === 'f') {
            // check for %.Xf precision
            out += Number(v).toFixed(6);
          }
          else if (f[ci] === 's') out += String(v);
          else if (f[ci] === 'c') out += String.fromCharCode(Number(v));
          else if (f[ci] === '%') out += '%';
          else out += '%' + f[ci];
        } else {
          out += f[ci];
        }
      }
      __out.push(out);
    }
    function sqrt(x){return Math.sqrt(x);}
    function pow(x,y){return Math.pow(x,y);}
    function abs(x){return Math.abs(x);}
    function floor(x){return Math.floor(x);}
    function ceil(x){return Math.ceil(x);}
    function round(x){return Math.round(x);}
    function fabs(x){return Math.abs(x);}
    function log(x){return Math.log(x);}
    function log2(x){return Math.log2(x);}
    function log10(x){return Math.log10(x);}
    function sin(x){return Math.sin(x);}
    function cos(x){return Math.cos(x);}
    function tan(x){return Math.tan(x);}
    function min(a,b){return Math.min(a,b);}
    function max(a,b){return Math.max(a,b);}
    const INT_MAX=2147483647, INT_MIN=-2147483648;
    ${js}
    if (typeof main === 'function') main();
    return __out.join('');
  `;
}

export function runCpp(code: string): { stdout: string; error?: string } {
  try {
    const js = transpile(code);
    // eslint-disable-next-line no-new-func
    const result = new Function(js)();
    return { stdout: String(result ?? '(no output)') };
  } catch (e: any) {
    return { stdout: '', error: `Error: ${e.message}` };
  }
}

export function initCppRunner() {
  (window as any).__runCpp = (code: string) => runCpp(code);
}