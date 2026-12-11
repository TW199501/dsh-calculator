/**
 * Browser half of the calculator bundle: one left-sidebar entry that opens a
 * root-scoped main-area page for evaluating arithmetic expressions.
 *
 * The Host module has no behaviour; everything here is a Client artifact
 * loaded through the browser module table. The evaluator is a small recursive
 * descent parser, so the page never runs user input as code. History lives in
 * the plugin, not in the page: switching panels and returning keeps it, while
 * DSH restarts clear it (this bundle persists nothing).
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-calculator',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'calculator';
    const PANEL_ID = 'calculator';
    const HISTORY_LIMIT = 20;

    const en = {
      panel: 'Calculator',
      title: 'Calculator',
      subtitle: 'Type an expression or use the keypad: + − × ÷, remainder %, power ^ and parentheses. Press Enter, = or Record to keep the result.',
      inputLabel: 'Expression',
      placeholder: 'e.g. (12 + 8) × 3.5',
      resultLabel: 'Result',
      record: 'Record',
      copyResult: 'Copy result',
      keypadLabel: 'Calculator keypad',
      keyClear: 'AC (clear expression)',
      keyOpen: 'Left parenthesis',
      keyClose: 'Right parenthesis',
      keyBackspace: 'Backspace',
      keyPercent: 'Remainder',
      keyPower: 'Power',
      keyMultiply: 'Multiply',
      keyDivide: 'Divide',
      keyMinus: 'Minus',
      keyPlus: 'Plus',
      keyDecimal: 'Decimal point',
      keyEquals: 'Equals',
      copied: 'Copied',
      copyFailed: 'Copy failed',
      historyTitle: 'History',
      clearHistory: 'Clear history',
      historyEmpty: 'Nothing recorded yet. Press Enter to keep a result.',
      historyNote: 'History lasts until DSH restarts. It is not saved with your sessions.',
      statusEmpty: 'Type an expression first.',
      statusRecorded: 'Recorded.',
      statusDuplicate: 'Already the newest entry.',
      errorSyntax: 'That expression is incomplete or uses an unsupported symbol.',
      errorDivideByZero: 'Cannot divide by zero.',
      errorOverflow: 'The result is too large to show.',
      reuse: 'Reuse {expression} (result {value})',
    };

    const zh = {
      panel: '计算器',
      title: '计算器',
      subtitle: '输入算式或使用下方按键：支持 + − × ÷、取余 %、乘方 ^ 与括号，按 Enter、= 或记录保存结果。',
      inputLabel: '算式',
      placeholder: '例如 (12 + 8) × 3.5',
      resultLabel: '结果',
      record: '记录',
      copyResult: '复制结果',
      keypadLabel: '计算器键盘',
      keyClear: 'AC（清除算式）',
      keyOpen: '左括号',
      keyClose: '右括号',
      keyBackspace: '退格',
      keyPercent: '取余',
      keyPower: '乘方',
      keyMultiply: '乘',
      keyDivide: '除',
      keyMinus: '减',
      keyPlus: '加',
      keyDecimal: '小数点',
      keyEquals: '等于',
      copied: '已复制',
      copyFailed: '复制失败',
      historyTitle: '历史',
      clearHistory: '清除历史',
      historyEmpty: '还没有记录，按 Enter 保存一条。',
      historyNote: '历史保留到重新启动 DSH 为止，不会写入会话。',
      statusEmpty: '请先输入算式。',
      statusRecorded: '已记录。',
      statusDuplicate: '与最新一条记录相同。',
      errorSyntax: '算式不完整，或包含不支持的符号。',
      errorDivideByZero: '不能除以零。',
      errorOverflow: '结果太大，无法显示。',
      reuse: '使用算式 {expression}（结果 {value}）',
    };

    const zhTW = {
      panel: '計算機',
      title: '計算機',
      subtitle: '輸入算式或使用下方按鍵：支援 + − × ÷、取餘數 %、次方 ^ 與括號，按 Enter、= 或記錄儲存結果。',
      inputLabel: '算式',
      placeholder: '例如 (12 + 8) × 3.5',
      resultLabel: '結果',
      record: '記錄',
      copyResult: '複製結果',
      keypadLabel: '計算機鍵盤',
      keyClear: 'AC（清除算式）',
      keyOpen: '左括號',
      keyClose: '右括號',
      keyBackspace: '退格',
      keyPercent: '取餘數',
      keyPower: '次方',
      keyMultiply: '乘',
      keyDivide: '除',
      keyMinus: '減',
      keyPlus: '加',
      keyDecimal: '小數點',
      keyEquals: '等於',
      copied: '已複製',
      copyFailed: '複製失敗',
      historyTitle: '紀錄',
      clearHistory: '清除紀錄',
      historyEmpty: '還沒有紀錄，按 Enter 儲存一筆。',
      historyNote: '紀錄保留到重新啟動 DSH 為止，不會寫入工作階段。',
      statusEmpty: '請先輸入算式。',
      statusRecorded: '已記錄。',
      statusDuplicate: '與最新一筆紀錄相同。',
      errorSyntax: '算式不完整，或包含不支援的符號。',
      errorDivideByZero: '不能除以零。',
      errorOverflow: '結果太大，無法顯示。',
      reuse: '使用算式 {expression}（結果 {value}）',
    };

    /* calc-evaluator:start */
    /** Map the operator and digit forms an IME produces onto the ASCII the parser reads. */
    function normalizeExpression(source) {
      return String(source)
        .replace(/[×✕]/g, '*')
        .replace(/÷/g, '/')
        .replace(/[−–—]/g, '-')
        .replace(/[（]/g, '(')
        .replace(/[）]/g, ')')
        .replace(/[＋]/g, '+')
        .replace(/[－]/g, '-')
        .replace(/[＊]/g, '*')
        .replace(/[／]/g, '/')
        .replace(/[０-９]/g, digit => String.fromCharCode(digit.charCodeAt(0) - 0xFEE0));
    }

    /** One operator, parenthesised or decimal number; anything else is a syntax error. */
    function tokenizeExpression(source) {
      const tokens = [];
      let index = 0;
      while (index < source.length) {
        const char = source[index];
        if (/\s/.test(char)) { index += 1; continue; }
        if (/[0-9.]/.test(char)) {
          let end = index;
          while (end < source.length && /[0-9.]/.test(source[end])) end += 1;
          const raw = source.slice(index, end);
          if (raw === '.' || raw.split('.').length > 2) throw new Error('syntax');
          tokens.push({ type: 'number', value: Number(raw) });
          index = end;
          continue;
        }
        if ('+-*/%^()'.indexOf(char) !== -1) {
          tokens.push({ type: char });
          index += 1;
          continue;
        }
        throw new Error('syntax');
      }
      return tokens;
    }

    /**
     * Evaluate an arithmetic expression. Supports + - * / % ^, decimal numbers,
     * unary signs and parentheses; `^` is right-associative and binds tighter
     * than a unary sign on its left, so -2^2 is -4.
     */
    function evaluateExpression(source) {
      const tokens = tokenizeExpression(normalizeExpression(source));
      let position = 0;
      const peek = () => tokens[position];
      const expect = (type) => {
        const token = tokens[position];
        if (token === undefined || token.type !== type) throw new Error('syntax');
        position += 1;
        return token;
      };
      const parseExpression = () => {
        let value = parseTerm();
        for (;;) {
          const token = peek();
          if (token === undefined || (token.type !== '+' && token.type !== '-')) return value;
          position += 1;
          const right = parseTerm();
          value = token.type === '+' ? value + right : value - right;
        }
      };
      const parseTerm = () => {
        let value = parseUnary();
        for (;;) {
          const token = peek();
          if (token === undefined || (token.type !== '*' && token.type !== '/' && token.type !== '%')) return value;
          position += 1;
          const right = parseUnary();
          if (token.type === '*') { value = value * right; continue; }
          if (right === 0) throw new Error('divide-by-zero');
          value = token.type === '/' ? value / right : value % right;
        }
      };
      const parseUnary = () => {
        const token = peek();
        if (token !== undefined && (token.type === '+' || token.type === '-')) {
          position += 1;
          const value = parseUnary();
          return token.type === '-' ? -value : value;
        }
        return parsePower();
      };
      const parsePower = () => {
        const base = parsePrimary();
        const token = peek();
        if (token === undefined || token.type !== '^') return base;
        position += 1;
        return Math.pow(base, parseUnary());
      };
      const parsePrimary = () => {
        const token = peek();
        if (token === undefined) throw new Error('syntax');
        if (token.type === 'number') { position += 1; return token.value; }
        if (token.type === '(') {
          position += 1;
          const value = parseExpression();
          expect(')');
          return value;
        }
        throw new Error('syntax');
      };
      const result = parseExpression();
      if (position !== tokens.length) throw new Error('syntax');
      if (!Number.isFinite(result)) throw new Error('overflow');
      return result;
    }

    /** Render a value without binary floating-point noise and without exponent noise. */
    function formatResult(value) {
      if (!Number.isFinite(value)) throw new Error('overflow');
      const finite = Object.is(value, -0) ? 0 : value;
      const rounded = Number.parseFloat(finite.toPrecision(12));
      const magnitude = Math.abs(rounded);
      if (magnitude !== 0 && (magnitude >= 1e15 || magnitude < 1e-9)) {
        return rounded.toExponential(6).replace(/\.?0+e/, 'e');
      }
      return String(rounded);
    }

    /** Translate an evaluator failure into a dictionary key rendered by the page. */
    function evaluatorErrorKey(error) {
      const reason = error instanceof Error ? error.message : 'syntax';
      if (reason === 'divide-by-zero') return 'errorDivideByZero';
      if (reason === 'overflow') return 'errorOverflow';
      return 'errorSyntax';
    }
    /* calc-evaluator:end */

    /**
     * Plugin-scoped history source: plain getSnapshot/subscribe so the renderer
     * binds it as a component hook, plus narrow record/clear actions. Keeping
     * it here rather than in the page preserves the list across panel switches.
     */
    function createHistory() {
      let entries = [];
      const listeners = new Set();
      const publish = (next) => {
        entries = next;
        for (const listener of [...listeners]) listener();
      };
      return {
        getSnapshot: () => entries,
        subscribe: (listener) => {
          listeners.add(listener);
          return () => { listeners.delete(listener); };
        },
        record: (expression, value) => {
          if (entries.length > 0 && entries[0].expression === expression && entries[0].value === value) return false;
          publish([{ expression, value }, ...entries].slice(0, HISTORY_LIMIT));
          return true;
        },
        clear: () => {
          if (entries.length === 0) return;
          publish([]);
        },
      };
    }

    const CSS = `
.dsh-calc-page{--dsh-calc-accent:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));--dsh-scrollbar-width:9px;--dsh-scrollbar-thumb-border:2px;height:100%;min-height:0;overflow:auto;scrollbar-gutter:stable;box-sizing:border-box;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:14px;line-height:1.6;}
.dsh-calc-content{box-sizing:border-box;width:100%;max-width:720px;margin:0 auto;padding:0 clamp(24px,4vw,48px) 48px;}
.dsh-calc-head{padding-top:28px;margin-bottom:24px;}
html[data-platform='darwin'] .dsh-calc-head{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px));}
.dsh-calc-head h1{margin:0;font-size:20px;line-height:28px;font-weight:500;}
.dsh-calc-sub{margin:8px 0 0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-card{display:grid;gap:16px;padding:20px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-1);}
.dsh-calc-field{display:grid;gap:6px;}
.dsh-calc-label{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-input{box-sizing:border-box;width:100%;height:52px;padding:0 14px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:22px;}
.dsh-calc-input::placeholder{color:var(--dsw-alias-label-secondary);opacity:.85;}
.dsh-calc-input:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px;}
.dsh-calc-resultRow{display:flex;align-items:baseline;justify-content:space-between;gap:16px;min-height:44px;padding:0 2px;}
.dsh-calc-result{min-width:0;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:30px;line-height:40px;font-weight:500;text-align:right;overflow-wrap:anywhere;font-variant-numeric:tabular-nums;}
.dsh-calc-resultEmpty{color:var(--dsw-alias-label-secondary);font-size:22px;font-weight:400;}
.dsh-calc-feedback{min-height:20px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-feedbackSuccess{color:var(--dsw-alias-state-success-primary);}
.dsh-calc-feedbackError{color:var(--dsw-alias-state-error-primary);}
.dsh-calc-actions{display:flex;flex-wrap:wrap;gap:8px;}
.dsh-calc-button{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 14px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:16px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;cursor:pointer;}
.dsh-calc-button:disabled{opacity:.45;cursor:default;}
.dsh-calc-buttonPrimary{border-color:var(--dsh-calc-accent);color:var(--dsh-calc-accent);font-weight:500;}
.dsh-calc-button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px;}
@media (hover: hover){.dsh-calc-button:hover:enabled{background:var(--dsw-alias-interactive-bg-hover);}}
.dsh-calc-button:active:enabled{background:var(--dsw-alias-interactive-bg-active);}
.dsh-calc-keypad{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));grid-template-rows:repeat(5,44px);grid-template-areas:"ac open close back pct" "seven eight nine divide power" "four five six multiply equals" "one two three minus equals" "zero zero dot plus equals";gap:8px;}
.dsh-calc-key{display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:100%;height:100%;padding:0;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:18px;line-height:1;cursor:pointer;user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent;}
.dsh-calc-key:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px;}
@media (hover: hover){.dsh-calc-key:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsh-calc-key:active{background:var(--dsw-alias-interactive-bg-active);}
.dsh-calc-keyFunction{background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent);color:var(--dsw-alias-label-secondary);font-size:15px;}
.dsh-calc-keyOperator{color:var(--dsh-calc-accent);font-size:20px;}
.dsh-calc-keyEquals{border-color:var(--dsh-calc-accent);background:color-mix(in srgb,var(--dsh-calc-accent) 12%,transparent);color:var(--dsh-calc-accent);font-size:22px;font-weight:500;}
@media (hover: hover){.dsh-calc-keyEquals:hover{background:color-mix(in srgb,var(--dsh-calc-accent) 20%,transparent);}}
.dsh-calc-keyEquals:active{background:color-mix(in srgb,var(--dsh-calc-accent) 26%,transparent);}
.dsh-calc-history{margin-top:28px;}
.dsh-calc-historyHead{display:flex;align-items:center;justify-content:space-between;gap:12px;}
.dsh-calc-historyHead h2{margin:0;font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-secondary);}
.dsh-calc-clearHistory{flex:none;height:28px;padding:0 10px;border:0;border-radius:14px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;cursor:pointer;}
.dsh-calc-clearHistory:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px;}
@media (hover: hover){.dsh-calc-clearHistory:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);}}
.dsh-calc-note{margin:2px 0 12px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-list{display:grid;gap:2px;list-style:none;margin:0;padding:0;}
.dsh-calc-item{box-sizing:border-box;width:100%;display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:10px 12px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;}
.dsh-calc-item:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px;}
@media (hover: hover){.dsh-calc-item:hover{background:var(--dsw-alias-interactive-bg-hover);}}
.dsh-calc-expression{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);}
.dsh-calc-value{flex:none;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:16px;line-height:24px;font-variant-numeric:tabular-nums;}
.dsh-calc-empty{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);}
@media (max-width:767px){.dsh-calc-content{padding-inline:20px;}}
`;

    /* calc-keypad:start */
    /**
     * On-screen keypad. Every grid area name here must appear in the CSS
     * `grid-template-areas`; spans (the double-width 0 and the tall equals)
     * live in that CSS, not in this list.
     */
    const KEYPAD = [
      { area: 'ac', label: 'AC', kind: 'function', action: 'clear', aria: 'keyClear' },
      { area: 'open', label: '(', kind: 'function', insert: '(', aria: 'keyOpen' },
      { area: 'close', label: ')', kind: 'function', insert: ')', aria: 'keyClose' },
      { area: 'back', icon: 'backspace', kind: 'function', action: 'backspace', aria: 'keyBackspace' },
      { area: 'pct', label: '%', kind: 'operator', insert: '%', aria: 'keyPercent' },
      { area: 'seven', label: '7', insert: '7' },
      { area: 'eight', label: '8', insert: '8' },
      { area: 'nine', label: '9', insert: '9' },
      { area: 'divide', label: '÷', kind: 'operator', insert: '÷', aria: 'keyDivide' },
      { area: 'power', label: '^', kind: 'operator', insert: '^', aria: 'keyPower' },
      { area: 'four', label: '4', insert: '4' },
      { area: 'five', label: '5', insert: '5' },
      { area: 'six', label: '6', insert: '6' },
      { area: 'multiply', label: '×', kind: 'operator', insert: '×', aria: 'keyMultiply' },
      { area: 'equals', label: '=', kind: 'equals', action: 'equals', aria: 'keyEquals' },
      { area: 'one', label: '1', insert: '1' },
      { area: 'two', label: '2', insert: '2' },
      { area: 'three', label: '3', insert: '3' },
      { area: 'minus', label: '−', kind: 'operator', insert: '−', aria: 'keyMinus' },
      { area: 'zero', label: '0', insert: '0' },
      { area: 'dot', label: '.', insert: '.', aria: 'keyDecimal' },
      { area: 'plus', label: '+', kind: 'operator', insert: '+', aria: 'keyPlus' },
    ];

    /** Append one key; a second decimal point in the same number is ignored. */
    function appendKey(previous, text) {
      if (text === '.') {
        const tail = previous.split(/[^0-9.]/).pop() ?? '';
        if (tail.includes('.')) return previous;
      }
      return previous + text;
    }
    /* calc-keypad:end */

    /** Decorative calculator glyph on the sidebar's 16/18px grid; the row owns the label. */
    function CalculatorIcon({ size }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        'aria-hidden': true, focusable: 'false',
      },
        h('rect', { x: 3.2, y: 2.4, width: 17.6, height: 19.2, rx: 3, stroke: 'currentColor', strokeWidth: 2.2 }),
        h('rect', { x: 6.4, y: 6, width: 11.2, height: 3, rx: 0.9, fill: 'currentColor' }),
        h('circle', { cx: 8, cy: 13.6, r: 1.55, fill: 'currentColor' }),
        h('circle', { cx: 12, cy: 13.6, r: 1.55, fill: 'currentColor' }),
        h('circle', { cx: 16, cy: 13.6, r: 1.55, fill: 'currentColor' }),
        h('circle', { cx: 8, cy: 18, r: 1.55, fill: 'currentColor' }),
        h('circle', { cx: 12, cy: 18, r: 1.55, fill: 'currentColor' }),
        h('circle', { cx: 16, cy: 18, r: 1.55, fill: 'currentColor' }),
      );
    }

    /** Backspace glyph for the keypad; the key's aria-label names the action. */
    function BackspaceIcon() {
      return h('svg', {
        width: 18, height: 18, viewBox: '0 0 20 20', fill: 'none',
        'aria-hidden': true, focusable: 'false',
      },
        h('path', {
          d: 'M7.4 4.5h8.1a1.6 1.6 0 0 1 1.6 1.6v7.8a1.6 1.6 0 0 1-1.6 1.6H7.4L2.9 10z',
          stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M9.4 8.2l4.2 3.6M13.6 8.2l-4.2 3.6',
          stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round',
        }),
      );
    }

    /**
     * Main-area calculator page: live result preview, explicit recording into
     * the plugin-scoped history, copy, and one polite feedback line.
     *
     * The page has no return control of its own: like the shipped global pages,
     * any Session row in the left sidebar returns to the conversation, and that
     * keeps keyboard focus on the control the user just used.
     */
    function CalculatorPage(props) {
      const { t, useHistory, pushEntry, clearHistory } = props;
      const [expression, setExpression] = React.useState('');
      const [errorKey, setErrorKey] = React.useState(null);
      const [notice, setNotice] = React.useState(null);
      const inputRef = React.useRef(null);
      const entries = useHistory(value => value);

      const preview = React.useMemo(() => {
        if (expression.trim() === '') return null;
        try {
          return formatResult(evaluateExpression(expression));
        } catch (_error) {
          return null;
        }
      }, [expression]);

      const resetFeedback = () => {
        setErrorKey(null);
        setNotice(null);
      };

      const focusInput = () => {
        if (inputRef.current !== null) inputRef.current.focus();
      };

      const record = (refocus) => {
        const trimmed = expression.trim();
        if (trimmed === '') {
          setErrorKey(null);
          setNotice({ key: 'statusEmpty', tone: 'info' });
          if (refocus) focusInput();
          return;
        }
        try {
          const value = formatResult(evaluateExpression(trimmed));
          setErrorKey(null);
          const added = pushEntry(trimmed, value);
          setNotice({ key: added ? 'statusRecorded' : 'statusDuplicate', tone: added ? 'success' : 'info' });
        } catch (error) {
          setErrorKey(evaluatorErrorKey(error));
          setNotice(null);
        }
        if (refocus) focusInput();
      };

      const copyResult = async () => {
        if (preview === null) return;
        try {
          await navigator.clipboard.writeText(preview);
          setErrorKey(null);
          setNotice({ key: 'copied', tone: 'success' });
        } catch (_error) {
          setErrorKey(null);
          setNotice({ key: 'copyFailed', tone: 'error' });
        }
      };

      const reuse = (entry) => {
        setExpression(entry.expression);
        resetFeedback();
        focusInput();
      };

      const pressKey = (key, event) => {
        if (key.action === 'equals') {
          record(event.detail > 0);
          return;
        }
        if (key.action === 'clear') {
          setExpression('');
          resetFeedback();
        } else if (key.action === 'backspace') {
          setExpression(previous => previous.slice(0, -1));
          resetFeedback();
        } else if (key.insert !== undefined) {
          setExpression(previous => appendKey(previous, key.insert));
          resetFeedback();
        }
        // A pointer press continues on the physical keyboard from the display;
        // a keyboard or assistive-technology activation keeps focus on the
        // keypad so Tab and Enter stay usable without a pointer.
        if (event.detail > 0) focusInput();
      };

      const feedback = errorKey !== null ? { key: errorKey, tone: 'error' } : notice;
      const feedbackClass = feedback === null ? 'dsh-calc-feedback'
        : feedback.tone === 'error' ? 'dsh-calc-feedback dsh-calc-feedbackError'
          : feedback.tone === 'success' ? 'dsh-calc-feedback dsh-calc-feedbackSuccess'
            : 'dsh-calc-feedback';

      return h('section', { className: 'dsh-calc-page', 'aria-label': t('title') },
        h('style', null, CSS),
        h('div', { className: 'dsh-calc-content' },
          h('header', { className: 'dsh-calc-head' },
            h('h1', null, t('title')),
            h('p', { className: 'dsh-calc-sub' }, t('subtitle')),
          ),
          h('form', {
            className: 'dsh-calc-card',
            onSubmit: (event) => { event.preventDefault(); record(true); },
          },
            h('div', { className: 'dsh-calc-field' },
              h('label', { className: 'dsh-calc-label', htmlFor: 'dsh-calc-input' }, t('inputLabel')),
              h('input', {
                id: 'dsh-calc-input',
                ref: inputRef,
                className: 'dsh-calc-input',
                type: 'text',
                inputMode: 'text',
                autoComplete: 'off',
                spellCheck: false,
                autoFocus: true,
                placeholder: t('placeholder'),
                value: expression,
                onChange: (event) => {
                  setExpression(event.target.value);
                  resetFeedback();
                },
                'aria-invalid': errorKey !== null ? true : undefined,
                'aria-describedby': 'dsh-calc-feedback',
              }),
            ),
            h('div', { className: 'dsh-calc-resultRow' },
              h('span', { className: 'dsh-calc-label', id: 'dsh-calc-result-label' }, t('resultLabel')),
              h('span', {
                className: preview === null ? 'dsh-calc-result dsh-calc-resultEmpty' : 'dsh-calc-result',
                'aria-labelledby': 'dsh-calc-result-label',
              }, preview === null ? '—' : preview),
            ),
            h('div', {
              id: 'dsh-calc-feedback',
              className: feedbackClass,
              role: 'status',
              'aria-live': 'polite',
            }, feedback === null ? '' : t(feedback.key)),
            h('div', {
              className: 'dsh-calc-keypad',
              role: 'group',
              'aria-label': t('keypadLabel'),
            },
              KEYPAD.map(key => h('button', {
                key: key.area,
                type: 'button',
                className: key.kind === undefined ? 'dsh-calc-key'
                  : key.kind === 'function' ? 'dsh-calc-key dsh-calc-keyFunction'
                    : key.kind === 'operator' ? 'dsh-calc-key dsh-calc-keyOperator'
                      : 'dsh-calc-key dsh-calc-keyEquals',
                style: { gridArea: key.area },
                'aria-label': key.aria === undefined ? undefined : t(key.aria),
                onClick: (event) => { pressKey(key, event); },
              }, key.icon === 'backspace' ? h(BackspaceIcon) : key.label)),
            ),
            h('div', { className: 'dsh-calc-actions' },
              h('button', { type: 'submit', className: 'dsh-calc-button dsh-calc-buttonPrimary' }, t('record')),
              h('button', {
                type: 'button',
                className: 'dsh-calc-button',
                onClick: copyResult,
                disabled: preview === null,
              }, t('copyResult')),
            ),
          ),
          h('section', { className: 'dsh-calc-history' },
            h('div', { className: 'dsh-calc-historyHead' },
              h('h2', null, t('historyTitle')),
              entries.length === 0 ? null : h('button', {
                type: 'button',
                className: 'dsh-calc-clearHistory',
                onClick: () => { clearHistory(); setNotice(null); },
              }, t('clearHistory')),
            ),
            h('p', { className: 'dsh-calc-note' }, t('historyNote')),
            entries.length === 0
              ? h('p', { className: 'dsh-calc-empty' }, t('historyEmpty'))
              : h('ul', { className: 'dsh-calc-list' },
                entries.map((entry, index) => h('li', { key: index },
                  h('button', {
                    type: 'button',
                    className: 'dsh-calc-item',
                    'aria-label': t('reuse', { expression: entry.expression, value: entry.value }),
                    onClick: () => { reuse(entry); },
                  },
                    h('span', { className: 'dsh-calc-expression' }, entry.expression),
                    h('span', { className: 'dsh-calc-value' }, entry.value),
                  ),
                )),
              ),
          ),
        ),
      );
    }

    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { en, zh, 'zh-TW': zhTW }), 'calculator: dictionaries');
      const t = ctx.locale.bind(NS);
      const history = createHistory();
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
        inject: () => ({ hooks: { history }, pushEntry: history.record, clearHistory: history.clear }),
      }, CalculatorPage));
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 20,
        locale: NS,
        label: () => t('panel'),
      }, CalculatorIcon));
    }

    return {
      inject: ['slots', 'locale'],
      apply,
    };
  },
});
